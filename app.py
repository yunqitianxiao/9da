import base64
from contextlib import closing
from datetime import datetime, timezone
from functools import wraps
import hmac
import json
import os
from pathlib import Path
from ipaddress import ip_address
import re
import secrets
import sqlite3
from tempfile import TemporaryDirectory
from threading import Lock, Thread
import time
from urllib.request import Request, urlopen
from urllib.parse import urlsplit

from flask import Flask, Response, abort, jsonify, render_template, request, send_file, session
from werkzeug.security import check_password_hash, generate_password_hash

from catalog import DRINKS, EVENTS, PEOPLE, VENUES
from recommendation import recommend
from research import (
    DATASET_ROOT, PULSE_ENABLED, assets_ready, classify, overview,
    predict_fusion_source, push_stream_frames, start_stream, stop_stream,
)

ROOT = Path(__file__).resolve().parent
DATA = Path(os.environ.get("JIUDA_DATA", ROOT / "data"))
DATA.mkdir(mode=0o700, parents=True, exist_ok=True)


def secret(name):
    path = DATA / name
    try:
        with path.open("x") as stream:
            os.chmod(path, 0o600)
            stream.write(secrets.token_urlsafe(32))
    except FileExistsError:
        pass
    return path.read_text().strip()


# Keep browser and admin credentials separate.
app = Flask(__name__)
app.secret_key = secret("session.key")
ADMIN_TOKEN = os.environ.get("JIUDA_ADMIN_TOKEN") or secret("admin.key")
WEBHOOK = os.environ.get("JIUDA_CONTACT_WEBHOOK", "")
PUBLIC_URL = os.environ.get("JIUDA_PUBLIC_URL", "").rstrip("/")
PREDICT_LOCK = Lock()
app.config.update(MAX_CONTENT_LENGTH=256 * 1024 * 1024, SESSION_COOKIE_SAMESITE="Lax",
                  SESSION_COOKIE_SECURE=PUBLIC_URL.startswith("https://"))


def db():
    con = sqlite3.connect(DATA / "jiuda.db", timeout=10)
    con.row_factory = sqlite3.Row
    return con


with db() as con:
    con.executescript("""
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS items (
        id TEXT PRIMARY KEY, owner TEXT NOT NULL, kind TEXT NOT NULL,
        title TEXT NOT NULL, body TEXT NOT NULL, status TEXT NOT NULL, created REAL NOT NULL);
    CREATE INDEX IF NOT EXISTS items_feed ON items(kind, status, created);
    CREATE INDEX IF NOT EXISTS items_owner ON items(owner, kind);
    CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL, created REAL NOT NULL,
        disabled INTEGER NOT NULL DEFAULT 0);
    CREATE UNIQUE INDEX IF NOT EXISTS users_username_nocase ON users(lower(username));
    """)
    for ddl in (
        "ALTER TABLE users ADD COLUMN disabled INTEGER NOT NULL DEFAULT 0",
        "ALTER TABLE users ADD COLUMN email TEXT NOT NULL DEFAULT ''",
        "ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0",
    ):
        try:
            con.execute(ddl)
        except sqlite3.OperationalError:
            pass
    con.executescript("""
    CREATE TABLE IF NOT EXISTS email_codes (
        id TEXT PRIMARY KEY, user_id TEXT NOT NULL, email TEXT NOT NULL,
        code TEXT NOT NULL, purpose TEXT NOT NULL DEFAULT 'bind',
        expires_at REAL NOT NULL, used INTEGER NOT NULL DEFAULT 0, created REAL NOT NULL);
    CREATE INDEX IF NOT EXISTS email_codes_user ON email_codes(user_id, email, created);
    CREATE TABLE IF NOT EXISTS venue_nominations (
        id TEXT PRIMARY KEY, owner TEXT NOT NULL, name TEXT NOT NULL, city TEXT NOT NULL,
        area TEXT NOT NULL, venue TEXT NOT NULL, style TEXT NOT NULL, guide TEXT NOT NULL,
        stage TEXT NOT NULL DEFAULT 'candidate', created REAL NOT NULL,
        promoted_at REAL NOT NULL DEFAULT 0, demoted_at REAL NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS venue_votes (
        venue_id TEXT NOT NULL, user_id TEXT NOT NULL, vote INTEGER NOT NULL, created REAL NOT NULL,
        PRIMARY KEY (venue_id, user_id));
    """)
    for idx, v in enumerate(VENUES):
        con.execute(
            "INSERT OR IGNORE INTO venue_nominations "
            "(id, owner, name, city, area, venue, style, guide, stage, created, promoted_at, demoted_at) "
            "VALUES (?, 'system', ?, ?, ?, ?, ?, ?, 'recommended', 0, 0, 0)",
            (f"seed_{idx}", v["name"], v["city"], v["area"], v["venue"], v["style"], ""),
        )


def pulse_available():
    return PULSE_ENABLED and assets_ready()


def uid():
    if "uid" not in session:
        session["uid"] = secrets.token_urlsafe(16)
    return session["uid"]


def item(row):
    return dict(row) | {"body": json.loads(row["body"])}


def write(con, kind, title, body, status="active", owner=None):
    record = dict(id=secrets.token_hex(10), owner=owner or uid(), kind=kind, title=title,
                  body=body, status=status, created=time.time())
    con.execute("INSERT INTO items VALUES (:id,:owner,:kind,:title,:body,:status,:created)",
                record | {"body": json.dumps(body, ensure_ascii=False)})
    return record


def entries(con, owner=None, kind=None, status=None):
    conditions = {"owner": owner, "kind": kind, "status": status}
    active = {name: value for name, value in conditions.items() if value is not None}
    where = " AND ".join(f"{name} = ?" for name in active) or "1"
    return [item(r) for r in con.execute(
        f"SELECT * FROM items WHERE {where} ORDER BY created DESC LIMIT 250", tuple(active.values()))]


def public(record):
    return {key: value for key, value in record.items() if key != "owner"}


def profile_for_owner(con, owner):
    return con.execute(
        "SELECT * FROM items WHERE owner=? AND kind='profile' AND status='active' ORDER BY created DESC LIMIT 1",
        (owner,),
    ).fetchone()


def profile_owner(con, profile_id):
    row = con.execute(
        "SELECT owner FROM items WHERE id=? AND kind='profile' AND status='active'", (profile_id,)
    ).fetchone()
    return row["owner"] if row else None


def friend_state(con, owner):
    own = profile_for_owner(con, owner)
    own_id = own["id"] if own else None
    if not own_id:
        return [], [], []
    accepted = con.execute(
        "SELECT * FROM items WHERE kind='friend' AND status='active' "
        "AND (json_extract(body,'$.from_profile')=? OR json_extract(body,'$.to_profile')=?) "
        "ORDER BY created DESC",
        (own_id, own_id),
    ).fetchall()
    friend_ids = []
    for row in accepted:
        body = json.loads(row["body"])
        other = body.get("to_profile") if body.get("from_profile") == own_id else body.get("from_profile")
        if other and other not in friend_ids:
            friend_ids.append(other)
    incoming = con.execute(
        "SELECT * FROM items WHERE kind='friend_request' AND status='pending' "
        "AND json_extract(body,'$.target')=? ORDER BY created DESC",
        (own_id,),
    ).fetchall()
    outgoing = con.execute(
        "SELECT * FROM items WHERE owner=? AND kind='friend_request' AND status='pending' "
        "ORDER BY created DESC", (owner,),
    ).fetchall()
    return friend_ids, [item(row) for row in incoming], [item(row) for row in outgoing]


def require_admin(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if not session.get("admin"):
            abort(401)
        return view(*args, **kwargs)
    return wrapped


@app.errorhandler(413)
def too_big(_):
    return jsonify(error="视频最大支持 32 MB。"), 413


@app.before_request
def protect_writes():
    if request.method in {"POST", "PUT", "DELETE"}:
        origin = request.headers.get("Origin")
        allowed = {urlsplit(url).netloc for url in [request.host_url, PUBLIC_URL] if url}
        if origin and urlsplit(origin).netloc not in allowed:
            abort(403)


@app.get("/api/health")
def health():
    try:
        with closing(db()) as con:
            con.execute("SELECT 1 FROM items LIMIT 1").fetchone()
    except sqlite3.Error:
        app.logger.exception("Health check could not read the database")
        return jsonify(status="unavailable"), 503
    return jsonify(status="ok")


@app.get("/")
def home():
    uid()
    return send_file(ROOT / "static" / "lite" / "index.html")


@app.get("/classic")
def classic_home():
    uid()
    return render_template("index.html")


@app.get("/admin")
def admin():
    return render_template("admin.html")


@app.get("/download/jiuda.apk")
def download_apk():
    apks = sorted(ROOT.glob("jiuda-v*.apk"), reverse=True)
    if not apks:
        abort(404)
    return send_file(apks[0], mimetype="application/vnd.android.package-archive",
                     as_attachment=True, download_name="jiuda.apk")


@app.get("/download/jiuda.ipa")
def download_ipa():
    package = ROOT / "jiuda.ipa"
    if not package.is_file():
        abort(404)
    return send_file(package, mimetype="application/octet-stream", as_attachment=True)


@app.get("/download/jiuda-ios.mobileconfig")
def download_ios_webclip():
    base = (PUBLIC_URL or request.host_url.rstrip("/")).rstrip("/") + "/"
    icon_path = ROOT / "static" / "jiuda-192.png"
    icon_b64 = base64.b64encode(icon_path.read_bytes()).decode("ascii") if icon_path.is_file() else ""
    icon_xml = f"\n            <key>Icon</key>\n            <data>{icon_b64}</data>" if icon_b64 else ""
    plist = f"""<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>PayloadContent</key>
    <array>
        <dict>
            <key>FullScreen</key>
            <true/>{icon_xml}
            <key>IgnoreManifestScope</key>
            <true/>
            <key>IsRemovable</key>
            <true/>
            <key>Label</key>
            <string>酒搭</string>
            <key>PayloadDescription</key>
            <string>将酒搭 · Deepdrink 添加到 iPhone 主屏幕，全屏启动</string>
            <key>PayloadDisplayName</key>
            <string>酒搭主屏幕应用</string>
            <key>PayloadIdentifier</key>
            <string>cn.ylf.jiuda.webclip</string>
            <key>PayloadType</key>
            <string>com.apple.webClip.managed</string>
            <key>PayloadUUID</key>
            <string>7B6E6C1D-3B89-4E3A-9C9C-1F2A8D6B4E11</string>
            <key>PayloadVersion</key>
            <integer>1</integer>
            <key>Precomposed</key>
            <true/>
            <key>URL</key>
            <string>{base}</string>
        </dict>
    </array>
    <key>PayloadDescription</key>
    <string>安装后将在 iPhone 主屏幕生成「酒搭」全屏应用图标（可随时在设置中移除）</string>
    <key>PayloadDisplayName</key>
    <string>酒搭 · Deepdrink (iOS)</string>
    <key>PayloadIdentifier</key>
    <string>cn.ylf.jiuda.profile</string>
    <key>PayloadOrganization</key>
    <string>酒搭 Deepdrink</string>
    <key>PayloadRemovalDisallowed</key>
    <false/>
    <key>PayloadType</key>
    <string>Configuration</string>
    <key>PayloadUUID</key>
    <string>3F9C2B4E-7D12-4A88-A5E1-8C4B2D9E6F22</string>
    <key>PayloadVersion</key>
    <integer>1</integer>
</dict>
</plist>
"""
    return Response(
        plist,
        mimetype="application/x-apple-aspen-config",
        headers={"Content-Disposition": 'attachment; filename="jiuda-ios.mobileconfig"'},
    )


@app.get("/qr.png")
def qr_code():
    base = PUBLIC_URL or request.host_url.rstrip("/")
    value = base + "/"
    invite = request.args.get("invite", "")
    if re.fullmatch(r"[A-Za-z0-9_-]{1,50}", invite):
        value += "?invite=" + invite
    friend = request.args.get("friend", "")
    if re.fullmatch(r"[A-Za-z0-9_-]{1,50}", friend):
        value += "?friend=" + friend
    try:
        import qrcode
        from io import BytesIO
        image = qrcode.make(value)
        output = BytesIO()
        image.save(output, format="PNG")
        return Response(output.getvalue(), mimetype="image/png")
    except ImportError:
        return jsonify(error="二维码依赖未安装。"), 503


@app.before_request
def require_auth_for_api():
    if not request.path.startswith("/api/"):
        return None
    if request.path.startswith("/api/admin") or request.path in (
        "/api/state", "/api/auth/login", "/api/auth/register", "/api/auth/register/send", "/api/auth/logout", "/api/health"
    ):
        return None
    if not session.get("user_id"):
        return jsonify(error="请先登录。"), 401
    with db() as con:
        row = con.execute("SELECT COALESCE(disabled, 0) AS disabled FROM users WHERE id=?",
                          (session["user_id"],)).fetchone()
    if row is None or row["disabled"]:
        session.pop("user_id", None)
        session.pop("username", None)
        return jsonify(error="账号已停用或不存在，请重新登录。"), 401


@app.get("/api/state")
def state():
    user_id = session.get("user_id")
    if user_id:
        with db() as con:
            u = con.execute("SELECT username, COALESCE(disabled, 0) AS disabled, COALESCE(email, '') AS email, COALESCE(email_verified, 0) AS email_verified FROM users WHERE id=?",
                            (user_id,)).fetchone()
        if u is None or u["disabled"]:
            session.pop("user_id", None)
            session.pop("username", None)
            session["uid"] = secrets.token_urlsafe(16)
            user_id = None
    if not user_id:
        return jsonify(
            user=None,
            ios_package=(ROOT / "jiuda.ipa").is_file(),
            share=PUBLIC_URL or request.host_url.rstrip("/"),
        )
    owner = uid()
    with db() as con:
        _ensure_user_profile(con, owner, session.get("username") or "搭友")
        events = entries(con, kind="event", status="active")
        posts = entries(con, kind="post", status="active")
        sober = entries(con, kind="support", status="active")
        merchants = entries(con, kind="merchant", status="approved")
        mine = entries(con, owner=owner)
        profiles = entries(con, kind="profile", status="active")
        reviews = entries(con, kind="review", status="approved")
        own_profile_ids = {p["id"] for p in profiles if p["owner"] == owner}
        incoming = [public(r) for r in entries(con, kind="match", status="active")
                    if r["body"].get("target") in own_profile_ids]
        friend_ids, friend_requests, outgoing_requests = friend_state(con, owner)
        notifications = entries(con, owner=owner, kind="notification", status="active")
        totals = dict(con.execute("SELECT json_extract(body, '$.target'), count(*) FROM items "
                                  "WHERE kind='join' AND status='active' GROUP BY 1"))
        rec_venues, cand_venues = list_co_created_venues(con, owner)
    def profile_stats(profile):
        rows = [r["body"] for r in reviews if r["body"]["target"] == profile["id"]]
        count = len(rows)
        return dict(score=round(sum(r["reliability"] for r in rows) / count * 20) if count else None,
                    manners=round(sum(r["manners"] for r in rows) / count * 20) if count else None,
                    positive=sum(r["manners"] >= 4 and r["reliability"] >= 4 for r in rows),
                    improve=next((r["detail"] for r in rows if r["manners"] < 4 or r["reliability"] < 4),
                                 "暂无待改善建议" if count else "暂无评价"))
    joined_event_ids = {r["body"].get("target") for r in mine if r["kind"] == "join" and r["status"] == "active"}
    outgoing_event_apps = [public(r) for r in mine if r["kind"] == "event_application"]
    applied_event_ids = {r["body"].get("target") for r in outgoing_event_apps if r["status"] == "pending"}
    own_event_map = {row["id"]: row for row in events if row["owner"] == owner}
    profile_by_id = {p["id"]: p for p in profiles}
    profile_by_owner = {p["owner"]: p for p in profiles}
    with db() as con:
        pending_app_rows = entries(con, kind="event_application", status="pending")
        all_join_rows = entries(con, kind="join", status="active")
    incoming_event_apps = []
    for app_row in pending_app_rows:
        ev_id = app_row["body"].get("target")
        ev_row = own_event_map.get(ev_id)
        if not ev_row:
            continue
        prof = profile_by_id.get(app_row["body"].get("from_profile"))
        card = (dict(id=prof["id"], name=prof["title"], initial=prof["title"][0], **prof["body"], **profile_stats(prof))
                if prof else {"id": "", "name": app_row["body"].get("sender", "搭友"), "initial": "友", "area": "未知", "vibe": "—", "flavor": "—", "score": None, "manners": None, "positive": 0, "improve": "暂无名片"})
        incoming_event_apps.append({
            "id": app_row["id"],
            "event_id": ev_id,
            "event_title": ev_row["title"],
            "note": app_row["body"].get("note", ""),
            "profile": card,
        })
    joins_by_event = {}
    for jr in all_join_rows:
        joins_by_event.setdefault(jr["body"].get("target"), []).append(jr)
    visible_events = []
    event_members = {}
    for row in events:
        vis = row["body"].get("visibility", "public")
        if vis != "private" or row["owner"] == owner or row["id"] in joined_event_ids or row["id"] in applied_event_ids:
            visible_events.append(_serialize_event(row, owner))
            event_members[row["id"]] = _build_event_members(row["owner"], joins_by_event.get(row["id"], []), profile_by_owner, owner)
    return jsonify(drinks=DRINKS, people=[dict(id=p["id"], name=p["title"], initial=p["title"][0],
                     **p["body"], **profile_stats(p))
                for p in profiles if p["owner"] != owner] + PEOPLE,
        self_stats=profile_stats(next((p for p in profiles if p["owner"] == owner), {"id": ""})), incoming=incoming, venues=rec_venues, candidate_venues=cand_venues,
        events=[dict(ev, visibility=ev.get("visibility", "public"), approval=ev.get("approval", "open"), is_host=False) for ev in EVENTS] + visible_events,
        event_members=event_members, incoming_event_apps=incoming_event_apps, outgoing_event_apps=outgoing_event_apps,
        posts=list(map(public, posts)), sober=list(map(public, sober)),
        merchants=[{"name": row["title"], "venue": row["body"]["venue"],
                    "style": row["body"]["detail"]} for row in merchants],
        mine=list(map(public, mine)), totals=totals, invite=owner[:10],
        friend_ids=friend_ids, friend_requests=friend_requests,
        outgoing_friend_requests=outgoing_requests,
        notifications=list(map(public, notifications)),
        user={"id": session["user_id"], "username": session["username"],
              "email": u["email"] if user_id and u else "",
              "email_verified": bool(u["email_verified"]) if user_id and u else False} if session.get("user_id") else None,
        pulse=pulse_available(), delivery=bool(WEBHOOK), ios_package=(ROOT / "jiuda.ipa").is_file(), share=PUBLIC_URL or request.host_url.rstrip("/"))


def _ensure_user_profile(con, owner, username, city=""):
    if profile_for_owner(con, owner) is not None:
        return
    clean_name = str(username or "搭友").strip()[:22] or "搭友"
    clean_city = str(city or "").strip().replace("·", "").strip()[:14]
    area = f"{clean_city} · 同城" if clean_city else "同城"
    write(
        con, "profile", clean_name,
        {"area": area, "vibe": "轻松微醺", "flavor": "都可以"},
        "active", owner=owner,
    )


def _auth_payload():
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()
    password = data.get("password") or ""
    if not 2 <= len(username) <= 24:
        raise ValueError("账号长度需在 2 到 24 个字符之间。")
    if not isinstance(password, str) or not 6 <= len(password) <= 64:
        raise ValueError("密码长度需在 6 到 64 个字符之间。")
    return username, password, data


@app.post("/api/auth/register/send")
def send_register_email_code():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email") or "").strip().lower()
    if not re.fullmatch(r"[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}", email) or len(email) > 100:
        return jsonify(error="请输入正确的邮箱地址。"), 400
    now = time.time()
    code_id = secrets.token_hex(10)
    code = f"{secrets.randbelow(900000) + 100000}"
    with db() as con:
        taken = con.execute(
            "SELECT id FROM users WHERE lower(email)=lower(?) AND COALESCE(email_verified, 0)=1",
            (email,),
        ).fetchone()
        if taken:
            return jsonify(error="该邮箱已注册，请直接登录。"), 400
        recent = con.execute(
            "SELECT created FROM email_codes WHERE purpose='register' AND lower(email)=lower(?) AND created>? ORDER BY created DESC LIMIT 1",
            (email, now - 60),
        ).fetchone()
        if recent:
            wait = max(1, int(60 - (now - recent["created"])))
            return jsonify(error=f"发送过于频繁，请 {wait} 秒后再试。"), 429
        con.execute(
            "INSERT INTO email_codes (id, user_id, email, code, purpose, expires_at, used, created) "
            "VALUES (?, 'register', ?, ?, 'register', ?, 0, ?)",
            (code_id, email, code, now + 600, now),
        )
    try:
        sent = _send_verification_email(email, code)
    except Exception as err:
        app.logger.exception("SMTP register send failed")
        with db() as con:
            con.execute("DELETE FROM email_codes WHERE id=?", (code_id,))
        return jsonify(error=f"邮件发送失败：{err}"), 502
    if not sent:
        with db() as con:
            con.execute("DELETE FROM email_codes WHERE id=?", (code_id,))
        return jsonify(error="邮件发信服务未配置，无法发送真实验证码。"), 503
    return jsonify(ok=True, message=f"注册验证码已发送至 {email}，10 分钟内有效。")


@app.post("/api/auth/register")
def auth_register():
    try:
        username, password, data = _auth_payload()
    except ValueError as err:
        return jsonify(error=str(err)), 400
    confirm = data.get("confirm")
    if confirm is not None and confirm != password:
        return jsonify(error="两次输入的密码不一致。"), 400
    email = str(data.get("email") or "").strip().lower()
    code = str(data.get("code") or "").strip()
    if not re.fullmatch(r"[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}", email) or len(email) > 100:
        return jsonify(error="请输入正确的邮箱地址。"), 400
    if not re.fullmatch(r"\d{6}", code):
        return jsonify(error="请输入 6 位邮箱验证码。"), 400
    now = time.time()
    with db() as con:
        exists = con.execute("SELECT id FROM users WHERE lower(username)=lower(?)", (username,)).fetchone()
        if exists is not None:
            return jsonify(error="该账号已注册，请直接登录。"), 400
        email_taken = con.execute(
            "SELECT id FROM users WHERE lower(email)=lower(?) AND COALESCE(email_verified, 0)=1",
            (email,),
        ).fetchone()
        if email_taken is not None:
            return jsonify(error="该邮箱已注册，请直接登录。"), 400
        code_row = con.execute(
            "SELECT id, code, expires_at FROM email_codes "
            "WHERE purpose='register' AND lower(email)=lower(?) AND used=0 ORDER BY created DESC LIMIT 1",
            (email,),
        ).fetchone()
        if code_row is None or code_row["code"] != code:
            return jsonify(error="邮箱验证码不正确。"), 400
        if code_row["expires_at"] < now:
            return jsonify(error="邮箱验证码已过期，请重新发送。"), 400
        con.execute("UPDATE email_codes SET used=1 WHERE id=?", (code_row["id"],))
        user_id = "u_" + secrets.token_hex(10)
        con.execute(
            "INSERT INTO users (id, username, password_hash, created, disabled, email, email_verified) "
            "VALUES (?, ?, ?, ?, 0, ?, 1)",
            (user_id, username, generate_password_hash(password), now, email),
        )
        _ensure_user_profile(con, user_id, username, data.get("city", ""))
    session.permanent = True
    session["uid"] = user_id
    session["user_id"] = user_id
    session["username"] = username
    return jsonify(ok=True, user={"id": user_id, "username": username, "email": email, "email_verified": True}, message="注册并登录成功")


@app.post("/api/auth/login")
def auth_login():
    try:
        username, password, _ = _auth_payload()
    except ValueError as err:
        return jsonify(error=str(err)), 400
    with db() as con:
        row = con.execute("SELECT id, username, password_hash, COALESCE(disabled, 0) AS disabled FROM users WHERE lower(username)=lower(?)",
                          (username,)).fetchone()
        if row is not None and not row["disabled"]:
            _ensure_user_profile(con, row["id"], row["username"])
    if row is None or not check_password_hash(row["password_hash"], password):
        return jsonify(error="账号或密码错误。"), 401
    if row["disabled"]:
        return jsonify(error="该账号已被管理员停用。"), 403
    session.permanent = True
    session["uid"] = row["id"]
    session["user_id"] = row["id"]
    session["username"] = row["username"]
    return jsonify(ok=True, user={"id": row["id"], "username": row["username"]}, message="登录成功")


@app.post("/api/auth/logout")
def auth_logout():
    session.pop("user_id", None)
    session.pop("username", None)
    session["uid"] = secrets.token_urlsafe(16)
    return jsonify(ok=True, message="已退出登录")


def _smtp_config():
    host = os.environ.get("JIUDA_SMTP_HOST", "").strip()
    user = os.environ.get("JIUDA_SMTP_USER", "").strip()
    password = os.environ.get("JIUDA_SMTP_PASS", "").strip()
    port = int(os.environ.get("JIUDA_SMTP_PORT", "465"))
    sender = os.environ.get("JIUDA_SMTP_FROM", "").strip() or user
    return host, port, user, password, sender


def _send_verification_email(to_email, code):
    host, port, user, password, sender = _smtp_config()
    if not (host and user and password):
        return False
    import smtplib
    from email.message import EmailMessage

    msg = EmailMessage()
    msg["Subject"] = "【酒搭 Deepdrink】邮箱验证码"
    msg["From"] = sender
    msg["To"] = to_email
    msg.set_content(f"你好，你的酒搭邮箱验证码是：{code}\n10 分钟内有效，请勿泄露给他人。")
    if port == 465:
        with smtplib.SMTP_SSL(host, port, timeout=10) as client:
            client.login(user, password)
            client.send_message(msg)
    else:
        with smtplib.SMTP(host, port, timeout=10) as client:
            client.starttls()
            client.login(user, password)
            client.send_message(msg)
    return True


@app.post("/api/auth/email/send")
def send_email_code():
    user_id = session.get("user_id")
    data = request.get_json(silent=True) or {}
    email = str(data.get("email") or "").strip().lower()
    if not re.fullmatch(r"[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}", email) or len(email) > 100:
        return jsonify(error="请输入正确的邮箱地址。"), 400
    now = time.time()
    with db() as con:
        taken = con.execute(
            "SELECT id FROM users WHERE lower(email)=lower(?) AND COALESCE(email_verified, 0)=1 AND id!=?",
            (email, user_id),
        ).fetchone()
        if taken:
            return jsonify(error="该邮箱已被其他账号验证绑定。"), 400
        recent = con.execute(
            "SELECT created FROM email_codes WHERE user_id=? AND created>? ORDER BY created DESC LIMIT 1",
            (user_id, now - 60),
        ).fetchone()
        if recent:
            wait = max(1, int(60 - (now - recent["created"])))
            return jsonify(error=f"发送过于频繁，请 {wait} 秒后再试。"), 429
        code = f"{secrets.randbelow(900000) + 100000}"
        con.execute(
            "INSERT INTO email_codes (id, user_id, email, code, purpose, expires_at, used, created) "
            "VALUES (?, ?, ?, ?, 'bind', ?, 0, ?)",
            (secrets.token_hex(10), user_id, email, code, now + 600, now),
        )
    try:
        sent = _send_verification_email(email, code)
    except Exception as err:
        app.logger.exception("SMTP send failed")
        return jsonify(error=f"邮件发送失败：{err}"), 502
    if sent:
        return jsonify(ok=True, mode="smtp", message=f"验证码已发送至 {email}，10 分钟内有效。")
    return jsonify(error="邮件发信服务未配置，请联系管理员配置 SMTP。"), 503


@app.post("/api/auth/email/verify")
def verify_email_code():
    user_id = session.get("user_id")
    data = request.get_json(silent=True) or {}
    email = str(data.get("email") or "").strip().lower()
    code = str(data.get("code") or "").strip()
    if not re.fullmatch(r"[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}", email):
        return jsonify(error="请输入正确的邮箱地址。"), 400
    if not re.fullmatch(r"\d{6}", code):
        return jsonify(error="请输入 6 位数字验证码。"), 400
    now = time.time()
    with db() as con:
        taken = con.execute(
            "SELECT id FROM users WHERE lower(email)=lower(?) AND COALESCE(email_verified, 0)=1 AND id!=?",
            (email, user_id),
        ).fetchone()
        if taken:
            return jsonify(error="该邮箱已被其他账号验证绑定。"), 400
        row = con.execute(
            "SELECT id, code, expires_at FROM email_codes "
            "WHERE user_id=? AND lower(email)=lower(?) AND used=0 ORDER BY created DESC LIMIT 1",
            (user_id, email),
        ).fetchone()
        if row is None or row["code"] != code:
            return jsonify(error="验证码不正确。"), 400
        if row["expires_at"] < now:
            return jsonify(error="验证码已过期，请重新发送。"), 400
        con.execute("UPDATE email_codes SET used=1 WHERE id=?", (row["id"],))
        con.execute("UPDATE users SET email=?, email_verified=1 WHERE id=?", (email, user_id))
    return jsonify(ok=True, email=email, message="邮箱验证成功！")


PROMOTE_MIN_UP = int(os.environ.get("JIUDA_VENUE_PROMOTE_UP", "5"))
PROMOTE_MIN_DIFF = int(os.environ.get("JIUDA_VENUE_PROMOTE_DIFF", "4"))
DEMOTE_MIN_DOWN = int(os.environ.get("JIUDA_VENUE_DEMOTE_DOWN", "5"))


def _venue_vote_window(row, now):
    if row["stage"] == "candidate":
        return max(row["created"], row["demoted_at"], now - 30 * 86400)
    return max(row["promoted_at"], now - 7 * 86400)


def _venue_counts(con, row, now):
    since = _venue_vote_window(row, now)
    counts = con.execute(
        "SELECT COALESCE(SUM(CASE WHEN vote=1 THEN 1 ELSE 0 END), 0) AS up_c, "
        "COALESCE(SUM(CASE WHEN vote=-1 THEN 1 ELSE 0 END), 0) AS down_c "
        "FROM venue_votes WHERE venue_id=? AND created>=?",
        (row["id"], since),
    ).fetchone()
    return int(counts["up_c"]), int(counts["down_c"])


def list_co_created_venues(con, user_id):
    now = time.time()
    my_votes = dict(con.execute("SELECT venue_id, vote FROM venue_votes WHERE user_id=?", (user_id,)))
    rec, cand = [], []
    for row in con.execute("SELECT * FROM venue_nominations ORDER BY created DESC, id ASC"):
        up_c, down_c = _venue_counts(con, row, now)
        item_dict = {
            "id": row["id"],
            "name": row["name"],
            "city": row["city"],
            "area": row["area"],
            "venue": row["venue"],
            "style": row["style"],
            "guide": row["guide"],
            "stage": row["stage"],
            "co_created": row["owner"] != "system",
            "up_count": up_c,
            "down_count": down_c,
            "my_vote": my_votes.get(row["id"], 0),
            "created": row["created"],
        }
        if row["stage"] == "recommended":
            rec.append(item_dict)
        else:
            cand.append(item_dict)
    return rec, cand


@app.post("/api/venues/nominate")
def nominate_venue():
    owner = uid()
    data = request.get_json(silent=True) or {}
    try:
        name = field(data, "name", 40)
        city = field(data, "city", 16)
        area = field(data, "area", 24)
        venue = field(data, "venue", 80)
        style = field(data, "style", 60)
        guide = field(data, "guide", 200)
    except ValueError as err:
        return jsonify(error=str(err)), 400
    venue_id = "vn_" + secrets.token_hex(8)
    now = time.time()
    with db() as con:
        con.execute(
            "INSERT INTO venue_nominations "
            "(id, owner, name, city, area, venue, style, guide, stage, created, promoted_at, demoted_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'candidate', ?, 0, 0)",
            (venue_id, owner, name, city, area, venue, style, guide, now),
        )
    return jsonify(ok=True, id=venue_id, message="已推荐至「待选宝藏店铺」，等待大家投票评级！")


@app.post("/api/venues/vote")
def vote_venue():
    user_id = uid()
    data = request.get_json(silent=True) or {}
    venue_id = data.get("venue_id")
    vote = data.get("vote")
    if not isinstance(venue_id, str) or vote not in (1, -1):
        return jsonify(error="无效的投票参数。"), 400
    now = time.time()
    with db() as con:
        row = con.execute("SELECT * FROM venue_nominations WHERE id=?", (venue_id,)).fetchone()
        if row is None:
            return jsonify(error="未找到该店铺。"), 404
        con.execute(
            "INSERT INTO venue_votes (venue_id, user_id, vote, created) VALUES (?, ?, ?, ?) "
            "ON CONFLICT(venue_id, user_id) DO UPDATE SET vote=excluded.vote, created=excluded.created",
            (venue_id, user_id, vote, now),
        )
        up_c, down_c = _venue_counts(con, row, now)
        new_stage = row["stage"]
        msg = "已投赞同票。" if vote == 1 else "已投反对票。"
        if row["stage"] == "candidate" and up_c >= PROMOTE_MIN_UP and (up_c - down_c) >= PROMOTE_MIN_DIFF:
            new_stage = "recommended"
            con.execute("UPDATE venue_nominations SET stage='recommended', promoted_at=? WHERE id=?", (now, venue_id))
            msg = f"「{row['name']}」赞同票达标，已正式加入推荐！"
        elif row["stage"] == "recommended" and down_c >= DEMOTE_MIN_DOWN and down_c > up_c:
            new_stage = "candidate"
            con.execute("UPDATE venue_nominations SET stage='candidate', demoted_at=? WHERE id=?", (now, venue_id))
            msg = f"「{row['name']}」近期反对票过多，已降级为待选重新评级。"
    return jsonify(ok=True, stage=new_stage, up_count=up_c, down_count=down_c, message=msg)


def field(data, key, maximum=140):
    value = data.get(key, "")
    if not isinstance(value, str) or not value.strip() or len(value.strip()) > maximum:
        raise ValueError(f"请检查「{key}」输入。")
    return value.strip()


def number(data, key, low, high):
    try:
        value = float(data.get(key, ""))
    except (ValueError, TypeError):
        raise ValueError(f"请输入有效的「{key}」。") from None
    if not low <= value <= high:
        raise ValueError(f"「{key}」需在 {low}–{high} 之间。")
    return value


@app.get("/api/drinks/<drink_id>/comments")
def drink_comments(drink_id):
    if not any(drink["id"] == drink_id for drink in DRINKS):
        abort(404)
    with db() as con:
        rows = con.execute(
            "SELECT id, body, created FROM items WHERE kind='tasting' AND status='active' "
            "AND json_extract(body, '$.target')=? ORDER BY created DESC LIMIT 50",
            (drink_id,),
        )
        return jsonify(comments=[item(row) for row in rows])


def _serialize_event(row, owner):
    body = dict(row["body"])
    is_host = row["owner"] == owner
    if not is_host:
        body.pop("passcode", None)
    body.setdefault("visibility", "public")
    body.setdefault("approval", "open")
    return {"id": row["id"], "title": row["title"], **body, "is_host": is_host}


def _generate_event_passcode(con):
    for _ in range(30):
        code = f"{secrets.randbelow(900000) + 100000}"
        taken = con.execute(
            "SELECT 1 FROM items WHERE kind='event' AND status='active' AND json_extract(body,'$.passcode')=?",
            (code,),
        ).fetchone()
        if not taken:
            return code
    raise ValueError("暂时无法生成私密局数字码，请重试。")


def _build_event_members(host_owner, join_rows, profile_by_owner, viewer_owner):
    members = []
    host_prof = profile_by_owner.get(host_owner)
    members.append({
        "join_id": "",
        "profile_id": host_prof["id"] if host_prof else "",
        "name": host_prof["title"] if host_prof else "发起人",
        "initial": (host_prof["title"][0] if host_prof else "主"),
        "area": host_prof["body"].get("area", "") if host_prof else "",
        "is_host": True,
        "is_self": host_owner == viewer_owner,
    })
    seen_owners = {host_owner}
    for jr in join_rows:
        m_owner = jr["owner"]
        if m_owner in seen_owners:
            continue
        seen_owners.add(m_owner)
        prof = profile_by_owner.get(m_owner)
        name = prof["title"] if prof else "搭友"
        members.append({
            "join_id": jr["id"],
            "profile_id": prof["id"] if prof else "",
            "name": name,
            "initial": name[0],
            "area": prof["body"].get("area", "") if prof else "",
            "is_host": False,
            "is_self": m_owner == viewer_owner,
        })
    return members


def _can_access_event_chat(con, event_id, owner):
    row = con.execute("SELECT owner FROM items WHERE id=? AND kind='event' AND status='active'", (event_id,)).fetchone()
    if not row:
        return False
    if row["owner"] == owner:
        return True
    joined = con.execute(
        "SELECT 1 FROM items WHERE owner=? AND kind='join' AND status='active' AND json_extract(body,'$.target')=?",
        (owner, event_id),
    ).fetchone()
    return bool(joined)


@app.post("/api/notifications/read")
def mark_notifications_read():
    owner = uid()
    with db() as con:
        con.execute(
            "UPDATE items SET status='read' WHERE owner=? AND kind='notification' AND status='active'",
            (owner,),
        )
    return jsonify(ok=True)


@app.get("/api/events/<event_id>")
def get_event_detail(event_id):
    owner = uid()
    preset = next((row for row in EVENTS if row["id"] == event_id), None)
    if preset:
        return jsonify(event=dict(preset, visibility="public", approval="open", is_host=False), members=[])
    with db() as con:
        row = con.execute("SELECT * FROM items WHERE id=? AND kind='event' AND status='active'", (event_id,)).fetchone()
        if not row:
            return jsonify(error="组局不存在或已下架。"), 404
        profiles = entries(con, kind="profile", status="active")
        profile_by_owner = {p["owner"]: p for p in profiles}
        join_rows = [
            item(r) for r in con.execute(
                "SELECT * FROM items WHERE kind='join' AND status='active' AND json_extract(body,'$.target')=?",
                (event_id,),
            ).fetchall()
        ]
    ev_item = item(row)
    members = _build_event_members(row["owner"], join_rows, profile_by_owner, owner)
    return jsonify(event=_serialize_event(ev_item, owner), members=members)


@app.get("/api/events/<event_id>/messages")
def get_event_messages(event_id):
    owner = uid()
    with db() as con:
        if not _can_access_event_chat(con, event_id, owner):
            return jsonify(error="仅组局发起人与已加入成员可查看局内留言。"), 403
        rows = con.execute(
            "SELECT * FROM items WHERE kind='event_message' AND status='active' "
            "AND json_extract(body,'$.target')=? ORDER BY created DESC, rowid DESC LIMIT 80",
            (event_id,),
        ).fetchall()
    messages = [{
        "id": r["id"],
        "sender": r["title"],
        "initial": (r["title"] or "友")[0],
        "text": json.loads(r["body"]).get("text", ""),
        "created": r["created"],
        "is_self": r["owner"] == owner,
    } for r in reversed(rows)]
    return jsonify(messages=messages)


@app.post("/api/events/code")
def lookup_event_by_code():
    data = request.get_json(silent=True) or {}
    code = str(data.get("code") or "").strip()
    if not re.fullmatch(r"\d{6}", code):
        return jsonify(error="请输入正确的 6 位数字码。"), 400
    owner = uid()
    with db() as con:
        row = con.execute(
            "SELECT * FROM items WHERE kind='event' AND status='active' "
            "AND json_extract(body,'$.visibility')='private' AND json_extract(body,'$.passcode')=?",
            (code,),
        ).fetchone()
    if not row:
        return jsonify(error="未找到对应的私密组局，请核对 6 位数字码。"), 404
    return jsonify(event=_serialize_event(item(row), owner))


@app.post("/api/action/<action>")
def action(action):
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(error="表单格式不正确。"), 400
    owner = uid()
    try:
        with db() as con:
            con.execute("BEGIN IMMEDIATE")
            if action == "event":
                title = field(data, "title", 60)
                visibility = "private" if data.get("visibility") == "private" else "public"
                approval = "review" if data.get("approval") == "review" else "open"
                body = dict(location=field(data, "location", 70), when=field(data, "when", 45),
                            kind=field(data, "kind", 15), seats=int(number(data, "seats", 2, 80)),
                            art="whisky", detail=field(data, "detail", 500),
                            visibility=visibility, approval=approval)
                if visibility == "private":
                    body["passcode"] = _generate_event_passcode(con)
                status = "active"
            elif action == "profile":
                title = field(data, "title", 22)
                body = {key: field(data, key, 22) for key in ("area", "vibe", "flavor")}
                status = "active"
                prior = entries(con, owner=owner, kind="profile", status="active")
                if prior:
                    con.execute("UPDATE items SET title=?,body=? WHERE id=?",
                                (title, json.dumps(body, ensure_ascii=False), prior[0]["id"]))
                    return jsonify(message="资料已更新。")
            elif action in {"join", "follow", "coupon", "match", "friend_request", "friend_remove"}:
                title = target = field(data, "target", 60)
                body, status = {"target": target}, "active"
                if action == "join":
                    event_owner = None
                    event = next((row for row in EVENTS if row["id"] == target), None)
                    if not event:
                        row = con.execute("SELECT * FROM items WHERE id=? AND kind='event' AND status='active'", (target,)).fetchone()
                        if not row:
                            raise ValueError("组局已下架。")
                        event_owner = row["owner"]
                        event = item(row)["body"] | {"title": row["title"]}
                    title = event["title"]
                    current_join = con.execute(
                        "SELECT id FROM items WHERE owner=? AND kind='join' AND status='active' "
                        "AND json_extract(body,'$.target')=?",
                        (owner, target),
                    ).fetchone()
                    if current_join:
                        con.execute("UPDATE items SET status='cancelled' WHERE id=?", (current_join["id"],))
                        return jsonify(message="已取消报名。")
                    joined = con.execute(
                        "SELECT count(*) FROM items WHERE kind='join' AND status='active' "
                        "AND json_extract(body, '$.target')=?",
                        (target,),
                    ).fetchone()[0]
                    if joined >= event["seats"]:
                        raise ValueError("这场组局已满。")
                    if event.get("visibility") == "private" and data.get("code") is not None:
                        if str(data.get("code")).strip() != event.get("passcode"):
                            raise ValueError("6 位数字码不正确。")
                    if event.get("approval") == "review" and event_owner != owner:
                        sender = profile_for_owner(con, owner)
                        if sender is None:
                            raise ValueError("请先在「我的」发布搭友名片，方便发起人审核。")
                        existing_app = con.execute(
                            "SELECT id FROM items WHERE owner=? AND kind='event_application' AND status='pending' "
                            "AND json_extract(body,'$.target')=?",
                            (owner, target),
                        ).fetchone()
                        if existing_app:
                            raise ValueError("你已提交申请，请等待发起人审核。")
                        note = str(data.get("note") or "").strip()[:120]
                        app_item = write(
                            con, "event_application", title,
                            {"target": target, "from_profile": sender["id"], "sender": sender["title"], "note": note},
                            "pending", owner=owner,
                        )
                        return jsonify(message="已提交入局申请，等待发起人审核名片。", pending=True, item=public(app_item))
                elif action in {"follow", "match", "friend_request", "friend_remove"}:
                    person = next((row for row in PEOPLE if row["id"] == target), None)
                    profile = con.execute("SELECT * FROM items WHERE id=? AND owner!=? "
                                          "AND kind='profile' AND status='active'", (target, owner)).fetchone()
                    if not person and profile is None:
                        raise ValueError("搭友不存在。")
                    title = person["name"] if person else profile["title"]
                    if action in {"friend_request", "friend_remove"} and profile is None:
                        if person is not None:
                            if action == "friend_request":
                                return jsonify(message="这是演示搭友，已直接加入好友。")
                            raise ValueError("该搭友没有可管理的好友关系。")
                        raise ValueError("搭友不存在。")
                    if action == "match":
                        sender = entries(con, owner=owner, kind="profile", status="active")
                        if not sender:
                            raise ValueError("请先在「我的」发布搭友资料。")
                        body["sender"] = sender[0]["title"]
                    elif action == "friend_request":
                        sender = profile_for_owner(con, owner)
                        if sender is None:
                            raise ValueError("请先在「我的」发布搭友资料。")
                        existing = con.execute(
                            "SELECT id,status FROM items WHERE owner=? AND kind='friend_request' "
                            "AND json_extract(body,'$.target')=? AND status='pending'",
                            (owner, target),
                        ).fetchone()
                        if existing:
                            raise ValueError("好友申请已经发送或已经是好友。")
                        existing_friend = con.execute(
                            "SELECT id FROM items WHERE kind='friend' AND status='active' "
                            "AND ((json_extract(body,'$.from_profile')=? AND json_extract(body,'$.to_profile')=?) "
                            "OR (json_extract(body,'$.from_profile')=? AND json_extract(body,'$.to_profile')=?))",
                            (sender["id"], target, target, sender["id"]),
                        ).fetchone()
                        if existing_friend:
                            raise ValueError("你们已经是好友。")
                        title, status = profile["title"], "pending"
                        body = {"target": target, "from_profile": sender["id"], "sender": sender["title"]}
                    elif action == "friend_remove":
                        own_profile = profile_for_owner(con, owner)
                        if own_profile is None:
                            raise ValueError("请先发布搭友资料。")
                        updated = con.execute(
                            "UPDATE items SET status='cancelled' WHERE kind='friend' AND status='active' "
                            "AND ((json_extract(body,'$.from_profile')=? AND json_extract(body,'$.to_profile')=?) "
                            "OR (json_extract(body,'$.from_profile')=? AND json_extract(body,'$.to_profile')=?))",
                            (own_profile["id"], target, target, own_profile["id"]),
                        )
                        if not updated.rowcount:
                            raise ValueError("当前没有这条好友关系。")
                        return jsonify(message="已移除好友。")
            elif action in {"friend_accept", "friend_reject"}:
                request_id = field(data, "target", 60)
                own_profile = profile_for_owner(con, owner)
                req = con.execute(
                    "SELECT * FROM items WHERE id=? AND kind='friend_request' AND status='pending'",
                    (request_id,),
                ).fetchone()
                if own_profile is None or req is None or json.loads(req["body"]).get("target") != own_profile["id"]:
                    raise ValueError("好友申请不存在或已处理。")
                request_body = json.loads(req["body"])
                new_status = "accepted" if action == "friend_accept" else "rejected"
                con.execute("UPDATE items SET status=? WHERE id=?", (new_status, request_id))
                if action == "friend_accept":
                    write(con, "friend", request_body.get("sender", "好友"),
                          {"from_profile": request_body["from_profile"], "to_profile": own_profile["id"]},
                          "active", owner=owner)
                    sender_owner = profile_owner(con, request_body["from_profile"])
                    if sender_owner:
                        write(con, "notification", "好友申请已通过",
                              {"type": "friend_accept", "sender": own_profile["title"],
                               "target": own_profile["id"]}, "active", owner=sender_owner)
                return jsonify(message="已同意好友申请。" if action == "friend_accept" else "已拒绝好友申请。")
            elif action in {"event_approve", "event_reject"}:
                app_id = field(data, "target", 60)
                app_row = con.execute(
                    "SELECT * FROM items WHERE id=? AND kind='event_application' AND status='pending'",
                    (app_id,),
                ).fetchone()
                if app_row is None:
                    raise ValueError("入局申请不存在或已处理。")
                app_body = json.loads(app_row["body"])
                event_id = app_body.get("target")
                ev_row = con.execute(
                    "SELECT * FROM items WHERE id=? AND kind='event' AND status='active'",
                    (event_id,),
                ).fetchone()
                if ev_row is None or ev_row["owner"] != owner:
                    raise ValueError("只有组局发起人可以审核该申请。")
                ev_body = json.loads(ev_row["body"])
                new_status = "approved" if action == "event_approve" else "rejected"
                if action == "event_approve":
                    joined = con.execute(
                        "SELECT count(*) FROM items WHERE kind='join' AND status='active' "
                        "AND json_extract(body, '$.target')=?",
                        (event_id,),
                    ).fetchone()[0]
                    if joined >= ev_body.get("seats", 0):
                        raise ValueError("这场组局名额已满。")
                    already = con.execute(
                        "SELECT id FROM items WHERE owner=? AND kind='join' AND status='active' "
                        "AND json_extract(body, '$.target')=?",
                        (app_row["owner"], event_id),
                    ).fetchone()
                    if not already:
                        write(con, "join", ev_row["title"], {"target": event_id}, "active", owner=app_row["owner"])
                    write(
                        con, "notification", "组局申请已通过",
                        {"type": "event_approve", "event_id": event_id, "event_title": ev_row["title"]},
                        "active", owner=app_row["owner"],
                    )
                else:
                    write(
                        con, "notification", "组局申请未通过",
                        {"type": "event_reject", "event_id": event_id, "event_title": ev_row["title"]},
                        "active", owner=app_row["owner"],
                    )
                con.execute("UPDATE items SET status=? WHERE id=?", (new_status, app_id))
                return jsonify(message="已通过入局申请。" if action == "event_approve" else "已婉拒该申请。")
            elif action == "event_cancel":
                event_id = field(data, "target", 60)
                ev_row = con.execute(
                    "SELECT * FROM items WHERE id=? AND kind='event' AND status='active'",
                    (event_id,),
                ).fetchone()
                if ev_row is None or ev_row["owner"] != owner:
                    raise ValueError("只有组局发起人可以取消该组局。")
                con.execute("UPDATE items SET status='cancelled' WHERE id=?", (event_id,))
                joined_rows = con.execute(
                    "SELECT DISTINCT owner FROM items WHERE kind='join' AND status='active' AND json_extract(body,'$.target')=?",
                    (event_id,),
                ).fetchall()
                for jr in joined_rows:
                    if jr["owner"] != owner:
                        write(con, "notification", "组局已取消",
                              {"type": "event_cancel", "event_id": event_id, "event_title": ev_row["title"]},
                              "active", owner=jr["owner"])
                return jsonify(message="组局已取消。")
            elif action == "event_update":
                event_id = field(data, "target", 60)
                ev_row = con.execute(
                    "SELECT * FROM items WHERE id=? AND kind='event' AND status='active'",
                    (event_id,),
                ).fetchone()
                if ev_row is None or ev_row["owner"] != owner:
                    raise ValueError("只有组局发起人可以修改该组局。")
                old_body = json.loads(ev_row["body"])
                title = field(data, "title", 60)
                visibility = "private" if data.get("visibility") == "private" else "public"
                approval = "review" if data.get("approval") == "review" else "open"
                new_body = dict(
                    location=field(data, "location", 70),
                    when=field(data, "when", 45),
                    kind=field(data, "kind", 15),
                    seats=int(number(data, "seats", 2, 80)),
                    art=old_body.get("art", "whisky"),
                    detail=field(data, "detail", 500),
                    visibility=visibility,
                    approval=approval,
                )
                if visibility == "private":
                    new_body["passcode"] = old_body.get("passcode") or _generate_event_passcode(con)
                con.execute(
                    "UPDATE items SET title=?, body=? WHERE id=?",
                    (title, json.dumps(new_body, ensure_ascii=False), event_id),
                )
                return jsonify(message="组局信息已更新。")
            elif action == "event_reset_code":
                event_id = field(data, "target", 60)
                ev_row = con.execute(
                    "SELECT * FROM items WHERE id=? AND kind='event' AND status='active'",
                    (event_id,),
                ).fetchone()
                if ev_row is None or ev_row["owner"] != owner:
                    raise ValueError("只有组局发起人可以重置数字码。")
                ev_body = json.loads(ev_row["body"])
                if ev_body.get("visibility") != "private":
                    raise ValueError("仅私密组局支持重置 6 位数字码。")
                new_code = _generate_event_passcode(con)
                ev_body["passcode"] = new_code
                con.execute("UPDATE items SET body=? WHERE id=?", (json.dumps(ev_body, ensure_ascii=False), event_id))
                return jsonify(message=f"已重置 6 位数字码：{new_code}", passcode=new_code)
            elif action == "event_kick":
                join_id = field(data, "target", 60)
                jr = con.execute(
                    "SELECT * FROM items WHERE id=? AND kind='join' AND status='active'",
                    (join_id,),
                ).fetchone()
                if jr is None:
                    raise ValueError("该成员已不在组局中。")
                event_id = json.loads(jr["body"]).get("target")
                ev_row = con.execute(
                    "SELECT * FROM items WHERE id=? AND kind='event' AND status='active'",
                    (event_id,),
                ).fetchone()
                if ev_row is None or ev_row["owner"] != owner:
                    raise ValueError("只有组局发起人可以移出成员。")
                con.execute("UPDATE items SET status='cancelled' WHERE id=?", (join_id,))
                write(
                    con, "notification", "已被移出组局",
                    {"type": "event_kick", "event_id": event_id, "event_title": ev_row["title"]},
                    "active", owner=jr["owner"],
                )
                return jsonify(message="已移出该成员。")
            elif action == "event_message":
                event_id = field(data, "target", 60)
                text = field(data, "detail", 300)
                if not _can_access_event_chat(con, event_id, owner):
                    raise ValueError("仅组局发起人与已加入成员可发送局内留言。")
                prof = profile_for_owner(con, owner)
                sender_name = prof["title"] if prof else (session.get("username") or "搭友")
                msg_item = write(
                    con, "event_message", sender_name,
                    {"target": event_id, "text": text},
                    "active", owner=owner,
                )
                return jsonify(message="留言已发送。", item=public(msg_item))
            elif action == "tasting":
                target = field(data, "target", 60)
                drink = next((row for row in DRINKS if row["id"] == target), None)
                if drink is None or data.get("tasted") != "1":
                    raise ValueError("请选择饮品，并确认你喝过这款饮品。")
                title, status = drink["name"], "active"
                body = dict(target=target, name=field(data, "name", 22),
                            detail=field(data, "detail", 500))
                previous = con.execute(
                    "SELECT id FROM items WHERE owner=? AND kind='tasting' "
                    "AND json_extract(body, '$.target')=?",
                    (owner, target),
                ).fetchone()
                if previous:
                    raise ValueError("你已为这款饮品发表过品鉴评论。")
            elif action == "review":
                target = field(data, "target", 50)
                profile = con.execute("SELECT * FROM items WHERE id=? AND owner!=? "
                                      "AND kind='profile' AND status='active'", (target, owner)).fetchone()
                if profile is None or not entries(con, owner=owner, kind="profile", status="active"):
                    raise ValueError("发布搭友资料后，可以评价其他已发布的搭友。")
                if any(r["body"]["target"] == target and r["status"] in {"pending", "approved"}
                       for r in entries(con, owner=owner, kind="review")):
                    raise ValueError("你已有一条待审核或已公开的评价。")
                title, status = profile["title"], "pending"
                body = dict(target=target, reliability=int(number(data, "reliability", 1, 5)),
                            manners=int(number(data, "manners", 1, 5)), detail=field(data, "detail", 180))
            elif action in {"post", "support", "strength", "guard", "feedback"}:
                title = field(data, "title", 60)
                body = {"detail": field(data, "detail", 500)}
                if action == "feedback":
                    allowed_cats = {"功能建议", "Bug 反馈", "界面体验", "其他建议"}
                    cat = str(data.get("category") or "功能建议").strip()
                    body["category"] = cat if cat in allowed_cats else "功能建议"
                    contact = str(data.get("contact") or "").strip()[:80]
                    if contact:
                        body["contact"] = contact
                    if session.get("username"):
                        body["username"] = session["username"]
                status = "pending" if action in {"guard", "feedback"} else "active"
            elif action == "merchant":
                title = field(data, "title", 60)
                body = {key: field(data, key, length) for key, length in
                        [("venue", 100), ("contact", 80), ("detail", 400)]}
                status = "pending"
            elif action in {"sober", "drink"}:
                title = "戒酒打卡" if action == "sober" else "饮酒记录"
                day = datetime.now(timezone.utc).astimezone().date().isoformat()
                body, status = {"day": day}, "active"
                if action == "drink":
                    body |= {"grams": number(data, "grams", 0, 300),
                             "duration": number(data, "duration", 10, 720),
                             "meal": int(number(data, "meal", 0, 1))}
                elif any(r["body"]["day"] == day for r in entries(con, owner=owner, kind="sober")):
                    return jsonify(message="今天已经打卡。")
            elif action == "amount":
                title, status = "手动记录的历史酒量", "active"
                body = {"grams": number(data, "grams", 0, 300)}
            elif action == "contact":
                title, status = "紧急联系人", "active"
                phone = field(data, "phone", 25)
                if not re.fullmatch(r"\+?[0-9][0-9 -]{5,23}", phone):
                    raise ValueError("请输入有效联系电话。")
                body = {"name": field(data, "name", 40), "phone": phone}
                con.execute("UPDATE items SET status='replaced' WHERE owner=? AND kind='contact' AND status='active'", (owner,))
            elif action == "protection":
                if not WEBHOOK:
                    raise ValueError("当前未接入送达服务。可在会场应急页手动联系。")
                contacts = entries(con, owner=owner, kind="contact", status="active")
                if not contacts:
                    raise ValueError("请先设置紧急联系人。")
                if entries(con, owner=owner, kind="protection", status="active"):
                    raise ValueError("请先取消当前保护。")
                if entries(con, owner=owner, kind="protection", status="sending"):
                    raise ValueError("上一条通知正在联系服务商。")
                title, status = "宿醉保护", "active"
                body = {"deadline": time.time() + number(data, "minutes", 1, 720) * 60,
                        "contact": contacts[0]["body"], "attempts": 0, "next_try": 0}
            elif action == "cancel":
                updated = con.execute("UPDATE items SET status='cancelled' WHERE owner=? "
                                      "AND kind='protection' AND status='active' AND json_extract(body,'$.attempts')=0 "
                                      "AND json_extract(body,'$.deadline')>?", (owner, time.time()))
                if not updated.rowcount:
                    raise ValueError("当前没有可取消的保护。")
                return jsonify(message="已取消保护。")
            elif action in {"vip", "recharge"}:
                title, status = ("月度会员" if action == "vip" else "充值申请"), "demo"
                body = {"yuan": 28 if action == "vip" else number(data, "yuan", 1, 1000)}
            else:
                abort(404)
            new = write(con, action, title, body, status)
        return jsonify(message="已添加好友。" if action == "follow" else "已保存。", item=public(new))
    except ValueError as error:
        return jsonify(error=str(error)), 400


@app.post("/api/admin/login")
def login():
    data = request.get_json(silent=True) or {}
    token = data.get("token") if isinstance(data, dict) else None
    if not isinstance(token, str) or not hmac.compare_digest(token, ADMIN_TOKEN):
        return jsonify(error="管理密钥不正确。"), 401
    session["admin"] = True
    return jsonify(ok=True)


@app.post("/api/admin/logout")
def logout():
    session.pop("admin", None)
    return jsonify(ok=True)


@app.get("/api/admin")
@require_admin
def admin_state():
    allowed = {"event", "post", "support", "merchant", "guard", "feedback", "review", "tasting", "join", "vip", "recharge"}
    with db() as con:
        counts = dict(con.execute("SELECT kind, count(*) FROM items GROUP BY kind"))
        rows = [public(row) for kind in allowed for row in entries(con, kind=kind)]
        user_rows = [
            {
                "id": r["id"],
                "username": r["username"],
                "disabled": bool(r["disabled"]),
                "created": r["created"],
                "item_count": r["item_count"],
                "profile_title": r["profile_title"],
            }
            for r in con.execute("""
                SELECT u.id, u.username, COALESCE(u.disabled, 0) AS disabled, u.created,
                       (SELECT count(*) FROM items i WHERE i.owner = u.id) AS item_count,
                       (SELECT title FROM items i WHERE i.owner = u.id AND i.kind = 'profile' AND i.status = 'active'
                        ORDER BY i.created DESC LIMIT 1) AS profile_title
                FROM users u ORDER BY u.created DESC LIMIT 250
            """)
        ]
    counts["users"] = len(user_rows)
    rows.sort(key=lambda row: row["created"], reverse=True)
    return jsonify(counts=counts, items=rows, users=user_rows, seeded=EVENTS)


@app.post("/api/admin/user")
@require_admin
def admin_user_action():
    data = request.get_json(silent=True) or {}
    user_id = data.get("id")
    action = data.get("action")
    if not isinstance(user_id, str) or action not in {"disable", "enable", "reset_password", "delete"}:
        abort(400)
    with db() as con:
        if action in {"disable", "enable"}:
            updated = con.execute("UPDATE users SET disabled=? WHERE id=?", (1 if action == "disable" else 0, user_id))
            if not updated.rowcount:
                abort(404)
            return jsonify(message="已停用该账号。" if action == "disable" else "已启用该账号。")
        if action == "reset_password":
            password = data.get("password") or ""
            if not isinstance(password, str) or not 6 <= len(password) <= 64:
                return jsonify(error="新密码长度需在 6 到 64 个字符之间。"), 400
            updated = con.execute("UPDATE users SET password_hash=? WHERE id=?",
                                  (generate_password_hash(password), user_id))
            if not updated.rowcount:
                abort(404)
            return jsonify(message="密码已重置。")
        con.execute("DELETE FROM items WHERE owner=?", (user_id,))
        deleted = con.execute("DELETE FROM users WHERE id=?", (user_id,))
        if not deleted.rowcount:
            abort(404)
        return jsonify(message="已删除用户及其关联数据。")


@app.post("/api/admin/moderate")
@require_admin
def moderate():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        abort(400)
    kind, status, record = data.get("kind"), data.get("status"), data.get("id")
    if not all(isinstance(value, str) for value in (kind, status, record)):
        abort(400)
    choices = {"merchant": {"approved", "rejected"}, "guard": {"resolved", "rejected"},
               "feedback": {"resolved", "rejected"}, "review": {"approved", "rejected"}, "post": {"active", "hidden"},
               "support": {"active", "hidden"}, "tasting": {"active", "hidden"}, "event": {"active", "hidden"}}
    if status not in choices.get(kind, set()):
        abort(400)
    reply = str(data.get("reply") or "").strip()[:300]
    with db() as con:
        row = con.execute("SELECT * FROM items WHERE id=? AND kind=?", (record, kind)).fetchone()
        if row is None:
            abort(404)
        if kind == "feedback":
            body = json.loads(row["body"])
            if reply:
                body["reply"] = reply
            con.execute("UPDATE items SET status=?, body=? WHERE id=? AND kind=?",
                        (status, json.dumps(body, ensure_ascii=False), record, kind))
            write(con, "notification",
                  "开发者已回复你的反馈" if reply else ("反馈已处理" if status == "resolved" else "反馈状态更新"),
                  {"type": "feedback_reply", "feedback_id": record, "feedback_title": row["title"], "reply": reply},
                  "active", owner=row["owner"])
        else:
            con.execute("UPDATE items SET status=? WHERE id=? AND kind=?", (status, record, kind))
    return jsonify(message="已更新。")


@app.get("/api/research/overview")
def research_overview():
    if not pulse_available():
        return jsonify(error="此入口尚未启用完整的脉搏分析。"), 503
    return jsonify(overview())


@app.post("/api/research/source")
def research_source():
    if not pulse_available():
        return jsonify(error="此入口尚未启用完整的脉搏分析。"), 503
    data = request.get_json(silent=True) or {}
    source_id = data.get("source_id")
    if not isinstance(source_id, str) or not re.fullmatch(r"[\w-]{6,32}", source_id):
        return jsonify(error="无效的视频样本 ID。"), 400
    if not PREDICT_LOCK.acquire(blocking=False):
        return jsonify(error="正在处理另一段视频，请稍后重试。"), 429
    try:
        fusion = predict_fusion_source(source_id)
        video_path = DATASET_ROOT / "video" / f"{source_id}.mp4"
        camera = None
        camera_error = None
        if video_path.is_file():
            try:
                camera = classify(video_path, pulse_enabled=True, source_hint=source_id)
                camera.pop("fusion", None)
            except ValueError as error:
                camera_error = str(error)
            except Exception:
                app.logger.exception("Research video inference failed")
                camera_error = "当前无法分析原视频。"
        return jsonify(fusion=fusion, camera=camera, camera_error=camera_error)
    except ValueError as error:
        return jsonify(error=str(error)), 422
    except Exception:
        app.logger.exception("Research source inference failed")
        return jsonify(error="当前无法分析该样本。"), 503
    finally:
        PREDICT_LOCK.release()


@app.post("/api/research")
def observe():
    if not pulse_available():
        return jsonify(error="此入口尚未启用完整的脉搏分析。"), 503
    if request.form.get("consent") != "1":
        return jsonify(error="请确认视频是你本人自愿提交。"), 400
    video = request.files.get("video")
    if video is None:
        return jsonify(error="请选择视频。"), 400
    if not PREDICT_LOCK.acquire(blocking=False):
        return jsonify(error="正在处理另一段视频，请稍后重试。"), 429
    try:
        with TemporaryDirectory() as temp:
            suffix = Path(video.filename or "").suffix.lower()
            path = Path(temp) / ("clip" + (suffix if suffix in {".mp4", ".webm", ".mov", ".m4v"} else ".mp4"))
            video.save(path)
            result = classify(path, pulse_enabled=True, source_hint=video.filename)
            return jsonify(result)
    except ValueError as error:
        return jsonify(error=str(error)), 422
    except Exception:
        app.logger.exception("Research inference failed")
        return jsonify(error="当前无法分析，请检查视频格式或研究模型配置。"), 503
    finally:
        PREDICT_LOCK.release()


@app.post("/api/research/stream/start")
def research_stream_start():
    if not pulse_available():
        return jsonify(error="此入口尚未启用完整的脉搏分析。"), 503
    data = request.get_json(silent=True) or {}
    if data.get("consent") not in (True, 1, "1"):
        return jsonify(error="请确认本人自愿开启实时摄像头采集。"), 400
    try:
        return jsonify(start_stream())
    except ValueError as error:
        return jsonify(error=str(error)), 422
    except Exception:
        app.logger.exception("Research stream start failed")
        return jsonify(error="无法初始化实时检测会话。"), 503


@app.post("/api/research/stream/push")
def research_stream_push():
    if not pulse_available():
        return jsonify(error="此入口尚未启用完整的脉搏分析。"), 503
    session_id = request.form.get("session_id")
    frame_bytes = []
    capture_times = []
    if session_id:
        for file in request.files.getlist("frames"):
            raw = file.read()
            if raw:
                frame_bytes.append(raw)
                stamp = re.fullmatch(r"t(\d{1,12})\.jpg", file.filename or "")
                capture_times.append(int(stamp[1]) / 1000 if stamp else None)
    else:
        data = request.get_json(silent=True) or {}
        session_id = data.get("session_id")
        for b64 in data.get("frames", []):
            if isinstance(b64, str) and b64:
                if "," in b64:
                    b64 = b64.split(",", 1)[1]
                try:
                    frame_bytes.append(base64.b64decode(b64))
                except Exception:
                    continue
    if not isinstance(session_id, str) or not re.fullmatch(r"[0-9a-f]{16,40}", session_id):
        return jsonify(error="无效的实时检测会话。"), 400
    if not frame_bytes:
        return jsonify(error="未收到视频帧。"), 400
    if len(frame_bytes) > 45:
        frame_bytes = frame_bytes[:45]
    try:
        return jsonify(push_stream_frames(session_id, frame_bytes, capture_times[:len(frame_bytes)]))
    except ValueError as error:
        return jsonify(error=str(error)), 422
    except Exception:
        app.logger.exception("Research stream push failed")
        return jsonify(error="实时分析帧处理失败。"), 503


@app.post("/api/research/stream/stop")
def research_stream_stop():
    data = request.get_json(silent=True) or {}
    session_id = data.get("session_id", "")
    if isinstance(session_id, str) and session_id:
        stop_stream(session_id)
    return jsonify(ok=True)


@app.post("/api/recommend")
def drink_recommendation():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(error="请填写推荐偏好。"), 400
    try:
        budget = number(data, "budget", 1, 3000)
        mode, flavor, kind, context = (field(data, key, 40) for key in ("mode", "flavor", "kind", "context"))
        city = field(data, "city", 20) if isinstance(data.get("city"), str) and data.get("city").strip() else "成都"
        if (mode not in ("单智能体 · 偏好排序", "多智能体 · 分歧与投票")
                or flavor not in ("果香", "醇厚", "清爽")
                or kind not in ("都可以", "无酒精", "蒸馏", "发酵")
                or context not in ("配晚餐", "聊天", "风味探索")):
            raise ValueError("请选择有效的推荐偏好。")
    except ValueError as error:
        return jsonify(error=str(error)), 400
    return jsonify(recommend(mode, flavor, kind, budget, context, city=city))


@app.post("/api/history-estimate")
def estimate():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(error="请填写历史对照条件。"), 400
    try:
        duration, meal = number(data, "duration", 10, 720), number(data, "meal", 0, 1)
    except ValueError as error:
        return jsonify(error=str(error)), 400
    with db() as con:
        history = [row["body"] for row in entries(con, owner=uid(), kind="drink")]
    if len(history) < 12:
        return jsonify(error=f"目前有 {len(history)} 条完整记录。至少记录 12 次才能拟合历史摄入模型。"), 422
    try:
        from xgboost import XGBRegressor
    except (ImportError, OSError):
        return jsonify(error="服务器尚未配置 XGBoost 历史模型。"), 503
    model = XGBRegressor(n_estimators=35, max_depth=2, learning_rate=.15, n_jobs=1)
    model.fit([[r["duration"], r["meal"]] for r in history], [r["grams"] for r in history])
    value = max(0, float(model.predict([[duration, meal]])[0]))
    return jsonify(grams=round(value, 1), samples=len(history))


def dispatch_one():
    now = time.time()
    with db() as con:
        con.execute("BEGIN IMMEDIATE")
        # Expired claims can be retried with the same idempotency key.
        row = con.execute("SELECT * FROM items WHERE kind='protection' AND "
                          "((status='active' AND json_extract(body,'$.deadline')<=? AND "
                          "json_extract(body,'$.next_try')<=?) OR "
                          "(status='sending' AND json_extract(body,'$.next_try')<=?)) "
                          "ORDER BY created LIMIT 1", (now, now, now)).fetchone()
        if row is None:
            return
        current = item(row)
        body = current["body"]
        body["next_try"] = now + 60
        con.execute("UPDATE items SET status='sending', body=? WHERE id=?",
                    (json.dumps(body), current["id"]))
    payload = {"phone": body["contact"]["phone"], "contact_name": body["contact"]["name"],
               "message": "酒搭保护计时已到期，发起人尚未确认平安。请尽快与发起人联系。"}
    headers = {"Content-Type": "application/json", "Idempotency-Key": current["id"]}
    if os.environ.get("JIUDA_WEBHOOK_TOKEN"):
        headers["Authorization"] = "Bearer " + os.environ["JIUDA_WEBHOOK_TOKEN"]
    try:
        req = Request(WEBHOOK, json.dumps(payload, ensure_ascii=False).encode(), headers)
        with urlopen(req, timeout=10) as response:
            if not 200 <= response.status < 300:
                raise OSError("Non-success response")
        status = "submitted"
    except Exception:
        body["attempts"] += 1
        status = "failed" if body["attempts"] >= 3 else "active"
    with db() as con:
        con.execute("UPDATE items SET status=?, body=? WHERE id=? AND status='sending'",
                    (status, json.dumps(body), current["id"]))


def worker():
    while True:
        try:
            dispatch_one()
        except Exception:
            app.logger.exception("Protection queue error")
        time.sleep(5)


if __name__ == "__main__":
    if WEBHOOK:
        Thread(target=worker, daemon=True).start()
    cert, key = DATA / "cert.pem", DATA / "key.pem"
    ssl_ctx = (str(cert), str(key)) if cert.is_file() and key.is_file() and os.environ.get("JIUDA_HTTP") != "1" else None
    app.run(host=os.environ.get("JIUDA_HOST", "127.0.0.1"),
            port=int(os.environ.get("JIUDA_PORT", "8765")), threaded=True, ssl_context=ssl_ctx)
