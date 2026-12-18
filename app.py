import base64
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
    """)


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


@app.get("/")
def home():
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
    if re.fullmatch(r"[A-Za-z0-9_-]{20,50}", friend):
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


@app.get("/api/state")
def state():
    owner = uid()
    with db() as con:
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
    def profile_stats(profile):
        rows = [r["body"] for r in reviews if r["body"]["target"] == profile["id"]]
        count = len(rows)
        return dict(score=round(sum(r["reliability"] for r in rows) / count * 20) if count else None,
                    manners=round(sum(r["manners"] for r in rows) / count * 20) if count else None,
                    positive=sum(r["manners"] >= 4 and r["reliability"] >= 4 for r in rows),
                    improve=next((r["detail"] for r in rows if r["manners"] < 4 or r["reliability"] < 4),
                                 "暂无待改善建议" if count else "暂无评价"))
    return jsonify(drinks=DRINKS, people=[dict(id=p["id"], name=p["title"], initial=p["title"][0],
                     **p["body"], **profile_stats(p))
                for p in profiles if p["owner"] != owner] + PEOPLE,
        self_stats=profile_stats(next((p for p in profiles if p["owner"] == owner), {"id": ""})), incoming=incoming, venues=VENUES, events=EVENTS + [
        {"id": row["id"], "title": row["title"], **row["body"]} for row in events],
        posts=list(map(public, posts)), sober=list(map(public, sober)),
        merchants=[{"name": row["title"], "venue": row["body"]["venue"],
                    "style": row["body"]["detail"]} for row in merchants],
        mine=list(map(public, mine)), totals=totals, invite=owner[:10],
        friend_ids=friend_ids, friend_requests=friend_requests,
        outgoing_friend_requests=outgoing_requests,
        notifications=list(map(public, notifications)),
        pulse=pulse_available(), delivery=bool(WEBHOOK), ios_package=(ROOT / "jiuda.ipa").is_file(), share=PUBLIC_URL or request.host_url.rstrip("/"))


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
                body = dict(location=field(data, "location", 70), when=field(data, "when", 45),
                            kind=field(data, "kind", 15), seats=int(number(data, "seats", 2, 80)),
                            art="whisky", detail=field(data, "detail", 500))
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
                    event = next((row for row in EVENTS if row["id"] == target), None)
                    if not event:
                        row = con.execute("SELECT * FROM items WHERE id=? AND kind='event' AND status='active'", (target,)).fetchone()
                        if not row:
                            raise ValueError("组局已下架。")
                        event = item(row)["body"] | {"title": row["title"]}
                    title = event["title"]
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
                            "AND json_extract(body,'$.target')=? AND status IN ('pending','accepted')",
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
                current = con.execute("SELECT id FROM items WHERE owner=? AND kind=? AND status='active' "
                                      "AND json_extract(body,'$.target')=?", (owner, action, target)).fetchone()
                if current:
                    if action in {"join", "follow"}:
                        con.execute("UPDATE items SET status='cancelled' WHERE id=?", (current["id"],))
                        return jsonify(message="已移除好友。" if action == "follow" else "已取消。")
                    return jsonify(message="已经登记。")
                if action == "join":
                    joined = con.execute("SELECT count(*) FROM items WHERE kind='join' AND status='active' "
                                         "AND json_extract(body, '$.target')=?", (target,)).fetchone()[0]
                    if joined >= event["seats"]:
                        raise ValueError("这场组局已满。")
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
    rows.sort(key=lambda row: row["created"], reverse=True)
    return jsonify(counts=counts, items=rows, seeded=EVENTS)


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
    with db() as con:
        updated = con.execute("UPDATE items SET status=? WHERE id=? AND kind=?", (status, record, kind))
    if not updated.rowcount:
        abort(404)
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
        camera = classify(video_path, pulse_enabled=True, source_hint=source_id) if video_path.is_file() else None
        if camera is not None:
            camera.pop("fusion", None)
        return jsonify(fusion=fusion, camera=camera)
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
