"""Unit and integration test suite for Jiuda (Deepdrink)."""
import os
import shutil
import sqlite3
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

_TEST_DATA = tempfile.mkdtemp(prefix="jiuda-unittest-")
os.environ["JIUDA_DATA"] = _TEST_DATA

import app as jiuda_app  # noqa: E402
import catalog  # noqa: E402
import recommendation  # noqa: E402
import research  # noqa: E402


class JiudaUnitTests(unittest.TestCase):
    """Unit tests for catalog, recommendation engine, helpers, and research formatting."""

    def test_catalog_integrity(self):
        self.assertGreaterEqual(len(catalog.DRINKS), 10)
        seen_ids = set()
        for drink in catalog.DRINKS:
            self.assertNotIn(drink["id"], seen_ids)
            seen_ids.add(drink["id"])
            self.assertGreater(drink["price"], 0)
            self.assertEqual(len(drink["axes"]), 3)
        self.assertGreaterEqual(len(catalog.VENUES), 10)
        for venue in catalog.VENUES:
            for key in ("name", "city", "area", "venue", "style"):
                self.assertTrue(venue[key].strip())

    def test_recommendation_fallback_single_and_multi(self):
        with patch.object(recommendation, "_deepseek_recommend", return_value=None):
            single = recommendation.recommend("单智能体", "果香", "都可以", 100, "朋友小聚", "成都")
            self.assertEqual(single["engine"], "本地规则引擎（回退）")
            self.assertEqual(len(single["agents"]), 0)
            self.assertTrue(1 <= len(single["ranking"]) <= 3)

            multi = recommendation.recommend("多智能体", "醇厚", "都可以", 150, "独酌微醺", "上海")
            self.assertEqual(len(multi["agents"]), 4)
            self.assertTrue(1 <= len(multi["ranking"]) <= 3)

    def test_recommendation_empty_candidates(self):
        res = recommendation.recommend("多智能体", "果香", "都可以", 0, "朋友小聚", "成都")
        self.assertEqual(res["ranking"], [])
        self.assertEqual(res["agents"], [])

    def test_validation_helpers(self):
        self.assertEqual(jiuda_app.field({"k": "  abc  "}, "k", 10), "abc")
        with self.assertRaises(ValueError):
            jiuda_app.field({"k": "   "}, "k", 10)
        with self.assertRaises(ValueError):
            jiuda_app.field({"k": "x" * 11}, "k", 10)
        self.assertEqual(jiuda_app.number({"n": "5"}, "n", 1, 10), 5.0)
        with self.assertRaises(ValueError):
            jiuda_app.number({"n": "99"}, "n", 1, 10)

    def test_research_prediction_formatting(self):
        feats = [0.0] * 48
        feats[45] = 12.345
        feats[47] = 0.01234
        pred = research._format_prediction(
            score=0.62,
            threshold=0.047,
            bpm=73.46,
            peak_share=0.41234,
            features=feats,
            model_name="Camera GBDT",
            mode="rPPG + RGB + GBDT",
            pulse_quality="信号较弱",
        )
        self.assertEqual(pred["threshold"], 0.5)
        self.assertTrue(pred["drunk_like"])
        self.assertEqual(pred["bpm"], 73.5)
        self.assertEqual(pred["pulse_peak_share"], 0.4123)


class JiudaIntegrationTests(unittest.TestCase):
    """End-to-end Flask test client integration tests."""

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(_TEST_DATA, ignore_errors=True)

    def setUp(self):
        with jiuda_app.db() as con:
            con.execute("DELETE FROM items")
            con.execute("DELETE FROM users")
            con.execute("DELETE FROM venue_votes")
            con.execute("DELETE FROM venue_nominations WHERE owner != 'system'")
            con.execute("UPDATE venue_nominations SET stage='recommended', promoted_at=0, demoted_at=0 WHERE owner='system'")

    def _register(self, client, username, password="password123", email=None):
        email = email or f"{username}@example.com"
        with patch.object(jiuda_app, "_send_verification_email", return_value=True):
            send_resp = client.post("/api/auth/register/send", json={"email": email})
            if send_resp.status_code != 200:
                return send_resp
        with jiuda_app.db() as con:
            row = con.execute(
                "SELECT code FROM email_codes WHERE purpose='register' AND lower(email)=lower(?) ORDER BY created DESC LIMIT 1",
                (email,),
            ).fetchone()
        return client.post("/api/auth/register", json={
            "username": username, "password": password, "confirm": password,
            "email": email, "code": row["code"],
        })

    def test_pages_and_downloads(self):
        client = jiuda_app.app.test_client()
        home_resp = client.get("/")
        self.assertEqual(home_resp.status_code, 200)
        self.assertIn('/static/lite/app.js', home_resp.get_data(as_text=True))
        classic_resp = client.get("/classic")
        self.assertEqual(classic_resp.status_code, 200)
        self.assertIn('data-go="scan"', classic_resp.get_data(as_text=True))
        qr_resp = client.get("/qr.png?friend=abc12345678901234567")
        self.assertIn(qr_resp.status_code, (200, 503))
        if qr_resp.status_code == 200:
            self.assertEqual(qr_resp.mimetype, "image/png")
        self.assertEqual(client.get("/admin").status_code, 200)
        if sorted(ROOT.glob("jiuda-v*.apk")):
            self.assertEqual(client.get("/download/jiuda.apk").status_code, 200)
        if (ROOT / "jiuda.ipa").is_file():
            self.assertEqual(client.get("/download/jiuda.ipa").status_code, 200)

    def test_health_checks_database_without_login(self):
        client = jiuda_app.app.test_client()
        self.assertEqual(client.get("/api/health").get_json(), {"status": "ok"})
        with patch.object(jiuda_app, "db", side_effect=sqlite3.OperationalError), self.assertLogs():
            response = client.get("/api/health")
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.get_json(), {"status": "unavailable"})

    def test_research_source_preserves_fusion_when_video_fails(self):
        client = jiuda_app.app.test_client()
        self.assertEqual(self._register(client, "research_user").status_code, 200)
        fusion = {"label": "sober"}
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "video").mkdir()
            (root / "video" / "sample1.mp4").touch()
            with (
                patch.object(jiuda_app, "DATASET_ROOT", root),
                patch.object(jiuda_app, "pulse_available", return_value=True),
                patch.object(jiuda_app, "predict_fusion_source", return_value=fusion),
                patch.object(jiuda_app, "classify", side_effect=ValueError("正脸画面不足")),
            ):
                response = client.post("/api/research/source", json={"source_id": "sample1"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), {
            "fusion": fusion, "camera": None, "camera_error": "正脸画面不足",
        })

    def test_auth_gate_and_user_isolation(self):
        c1 = jiuda_app.app.test_client()
        c2 = jiuda_app.app.test_client()

        st0 = c1.get("/api/state").get_json()
        self.assertIsNone(st0["user"])
        self.assertNotIn("mine", st0)
        self.assertEqual(c1.post("/api/action/profile", json={
            "title": "A", "area": "成都", "vibe": "聊天", "flavor": "清爽",
        }).status_code, 401)

        self.assertEqual(self._register(c1, "user_alpha").status_code, 200)
        self.assertEqual(c1.post("/api/action/profile", json={
            "title": "Alpha", "area": "成都 · 玉林", "vibe": "聊天", "flavor": "清爽",
        }).status_code, 200)
        self.assertEqual(len(c1.get("/api/state").get_json()["mine"]), 1)

        self.assertEqual(self._register(c2, "user_beta").status_code, 200)
        st2 = c2.get("/api/state").get_json()
        self.assertEqual(st2["user"]["username"], "user_beta")
        self.assertEqual(len(st2["mine"]), 1)
        self.assertEqual(st2["mine"][0]["title"], "user_beta")

        self.assertEqual(c1.post("/api/auth/logout").status_code, 200)
        self.assertIsNone(c1.get("/api/state").get_json()["user"])
        self.assertEqual(c1.post("/api/auth/login", json={"username": "user_alpha", "password": "wrong123"}).status_code, 401)
        self.assertEqual(c1.post("/api/auth/login", json={"username": "user_alpha", "password": "password123"}).status_code, 200)

    def test_admin_user_management_and_session_invalidation(self):
        user_c = jiuda_app.app.test_client()
        adm_c = jiuda_app.app.test_client()

        self.assertEqual(self._register(user_c, "managed_user").status_code, 200)
        self.assertEqual(adm_c.post("/api/admin/login", json={"token": "bad-token"}).status_code, 401)
        self.assertEqual(adm_c.post("/api/admin/login", json={"token": jiuda_app.ADMIN_TOKEN}).status_code, 200)

        adm_data = adm_c.get("/api/admin").get_json()
        self.assertEqual(adm_data["counts"]["users"], 1)
        uid = adm_data["users"][0]["id"]

        self.assertEqual(adm_c.post("/api/admin/user", json={"id": uid, "action": "disable"}).status_code, 200)
        self.assertIsNone(user_c.get("/api/state").get_json()["user"])
        self.assertEqual(user_c.post("/api/auth/login", json={"username": "managed_user", "password": "password123"}).status_code, 403)

        self.assertEqual(adm_c.post("/api/admin/user", json={"id": uid, "action": "enable"}).status_code, 200)
        self.assertEqual(adm_c.post("/api/admin/user", json={"id": uid, "action": "reset_password", "password": "newpass999"}).status_code, 200)
        self.assertEqual(user_c.post("/api/auth/login", json={"username": "managed_user", "password": "newpass999"}).status_code, 200)

        self.assertEqual(adm_c.post("/api/admin/user", json={"id": uid, "action": "delete"}).status_code, 200)
        self.assertIsNone(user_c.get("/api/state").get_json()["user"])
        self.assertEqual(adm_c.get("/api/admin").get_json()["counts"]["users"], 0)

    def test_drink_map_cocreation_promotion_and_demotion(self):
        clients = []
        for i in range(10):
            c = jiuda_app.app.test_client()
            self.assertEqual(self._register(c, f"voter_{i}").status_code, 200)
            clients.append(c)

        nom = clients[0].post("/api/venues/nominate", json={
            "name": "测试共创酒馆", "city": "成都", "area": "春熙路",
            "venue": "春熙路北段 12 号", "style": "特调 · 慢聊", "guide": "安静好喝",
        })
        self.assertEqual(nom.status_code, 200)
        vid = nom.get_json()["id"]
        self.assertTrue(any(v["id"] == vid for v in clients[0].get("/api/state").get_json()["candidate_venues"]))

        self.assertEqual(clients[5].post("/api/venues/vote", json={"venue_id": vid, "vote": -1}).status_code, 200)
        for i in range(4):
            res = clients[i].post("/api/venues/vote", json={"venue_id": vid, "vote": 1}).get_json()
            self.assertEqual(res["stage"], "candidate")
        res5 = clients[4].post("/api/venues/vote", json={"venue_id": vid, "vote": 1}).get_json()
        self.assertEqual(res5["stage"], "recommended")

        for i in range(5, 10):
            res_d = clients[i].post("/api/venues/vote", json={"venue_id": vid, "vote": -1}).get_json()
        self.assertEqual(res_d["stage"], "candidate")

    def test_social_friends_events_and_history_estimate(self):
        c1 = jiuda_app.app.test_client()
        c2 = jiuda_app.app.test_client()
        self.assertEqual(self._register(c1, "alice_social").status_code, 200)
        self.assertEqual(self._register(c2, "bob_social").status_code, 200)

        self.assertEqual(c1.post("/api/action/profile", json={
            "title": "Alice", "area": "成都 · 玉林", "vibe": "聊天", "flavor": "果香",
        }).status_code, 200)
        self.assertEqual(c2.post("/api/action/profile", json={
            "title": "Bob", "area": "成都 · 玉林", "vibe": "聊天", "flavor": "果香",
        }).status_code, 200)

        bob_id = c1.get("/api/state").get_json()["people"][0]["id"]
        self.assertEqual(c1.post("/api/action/friend_request", json={"target": bob_id}).status_code, 200)
        req_id = c2.get("/api/state").get_json()["friend_requests"][0]["id"]
        self.assertEqual(c2.post("/api/action/friend_accept", json={"target": req_id}).status_code, 200)
        self.assertIn(bob_id, c1.get("/api/state").get_json()["friend_ids"])
        self.assertEqual(c1.post("/api/action/friend_remove", json={"target": bob_id}).status_code, 200)
        self.assertNotIn(bob_id, c1.get("/api/state").get_json()["friend_ids"])
        self.assertEqual(c1.post("/api/action/friend_request", json={"target": bob_id}).status_code, 200)
        new_request = c2.get("/api/state").get_json()["friend_requests"][0]["id"]
        self.assertNotEqual(req_id, new_request)

        ev = c1.post("/api/action/event", json={
            "title": "周末微醺局", "location": "成都 · 玉林", "when": "周六 20:00",
            "kind": "微醺", "seats": "6", "detail": "欢迎带朋友",
        })
        self.assertEqual(ev.status_code, 200)
        ev_id = ev.get_json()["item"]["id"]
        self.assertEqual(c2.post("/api/action/join", json={"target": ev_id}).status_code, 200)
        self.assertEqual(c2.post("/api/action/join", json={"target": ev_id}).status_code, 200)

        for _ in range(12):
            self.assertEqual(c1.post("/api/action/drink", json={
                "grams": "24", "duration": "60", "meal": "1",
            }).status_code, 200)
        est = c1.post("/api/history-estimate", json={"duration": "60", "meal": "1"})
        self.assertIn(est.status_code, (200, 503))
        if est.status_code == 200:
            self.assertEqual(est.get_json()["samples"], 12)

        self.assertEqual(c1.post("/api/action/contact", json={"name": "家人", "phone": "13800138000"}).status_code, 200)
        with patch.object(jiuda_app, "WEBHOOK", "http://127.0.0.1:9/hook"):
            self.assertEqual(c1.post("/api/action/protection", json={"minutes": "60"}).status_code, 200)
            self.assertEqual(c1.post("/api/action/cancel", json={}).status_code, 200)

    def test_private_event_passcode_share_and_host_review(self):
        host = jiuda_app.app.test_client()
        guest = jiuda_app.app.test_client()
        self.assertEqual(self._register(host, "host_user").status_code, 200)
        self.assertEqual(self._register(guest, "guest_user").status_code, 200)

        self.assertEqual(guest.post("/api/action/profile", json={
            "title": "GuestCard", "area": "成都 · 玉林", "vibe": "慢聊", "flavor": "清爽",
        }).status_code, 200)

        ev = host.post("/api/action/event", json={
            "title": "私密威士忌品鉴", "location": "成都 · 桐梓林", "when": "周六 21:00",
            "kind": "附近组局", "seats": "4", "detail": "小范围品饮",
            "visibility": "private", "approval": "review",
        })
        self.assertEqual(ev.status_code, 200)
        ev_item = ev.get_json()["item"]
        ev_id = ev_item["id"]
        passcode = ev_item["body"].get("passcode", "")
        self.assertRegex(passcode, r"^\d{6}$")

        # Private event should not appear in guest's public events feed
        guest_events = guest.get("/api/state").get_json()["events"]
        self.assertFalse(any(e["id"] == ev_id for e in guest_events))

        # Guest can look it up by 6-digit code or shared event link without seeing passcode
        code_resp = guest.post("/api/events/code", json={"code": passcode})
        self.assertEqual(code_resp.status_code, 200)
        self.assertNotIn("passcode", code_resp.get_json()["event"])

        share_resp = guest.get(f"/api/events/{ev_id}")
        self.assertEqual(share_resp.status_code, 200)
        self.assertNotIn("passcode", share_resp.get_json()["event"])

        # Guest applies to join -> pending host review
        apply_resp = guest.post("/api/action/join", json={"target": ev_id, "note": "我也喜欢单麦"})
        self.assertEqual(apply_resp.status_code, 200)
        self.assertTrue(apply_resp.get_json().get("pending"))

        host_state = host.get("/api/state").get_json()
        apps = [a for a in host_state["incoming_event_apps"] if a["event_id"] == ev_id]
        self.assertEqual(len(apps), 1)
        self.assertEqual(apps[0]["profile"]["name"], "GuestCard")

        # Host approves -> guest is joined and notified
        approve_resp = host.post("/api/action/event_approve", json={"target": apps[0]["id"]})
        self.assertEqual(approve_resp.status_code, 200)
        guest_state = guest.get("/api/state").get_json()
        self.assertEqual(guest_state["totals"].get(ev_id), 1)
        self.assertTrue(any(n["title"] == "组局申请已通过" for n in guest_state["notifications"]))
        self.assertTrue(len(guest_state["event_members"].get(ev_id, [])) >= 2)

        # Guest marks notifications as read
        self.assertEqual(guest.post("/api/notifications/read").status_code, 200)
        self.assertEqual(len(guest.get("/api/state").get_json()["notifications"]), 0)

        # Event chat: host & joined guest can send/read, outsider gets 403
        outsider = jiuda_app.app.test_client()
        self.assertEqual(self._register(outsider, "outsider_user").status_code, 200)
        self.assertEqual(outsider.get(f"/api/events/{ev_id}/messages").status_code, 403)
        self.assertEqual(guest.post("/api/action/event_message", json={"target": ev_id, "detail": "晚上九点见"}).status_code, 200)
        msgs = host.get(f"/api/events/{ev_id}/messages").get_json()["messages"]
        self.assertEqual(len(msgs), 1)
        self.assertEqual(msgs[0]["text"], "晚上九点见")

        for index in range(1, 82):
            response = guest.post("/api/action/event_message", json={"target": ev_id, "detail": f"留言 {index}"})
            self.assertEqual(response.status_code, 200)
        msgs = host.get(f"/api/events/{ev_id}/messages").get_json()["messages"]
        self.assertEqual([msg["text"] for msg in msgs], [f"留言 {index}" for index in range(2, 82)])

        # Host updates event, resets 6-digit code, kicks member, and cancels event
        self.assertEqual(host.post("/api/action/event_update", json={
            "target": ev_id, "title": "私密威士忌品鉴（改期）", "location": "成都 · 桐梓林",
            "when": "周日 20:00", "kind": "附近组局", "seats": "6", "detail": "改到周日",
            "visibility": "private", "approval": "review",
        }).status_code, 200)
        reset_resp = host.post("/api/action/event_reset_code", json={"target": ev_id})
        self.assertEqual(reset_resp.status_code, 200)
        self.assertRegex(reset_resp.get_json()["passcode"], r"^\d{6}$")
        self.assertNotEqual(reset_resp.get_json()["passcode"], passcode)

        guest_member = next(m for m in host.get("/api/state").get_json()["event_members"][ev_id] if not m["is_host"])
        self.assertEqual(host.post("/api/action/event_kick", json={"target": guest_member["join_id"]}).status_code, 200)
        self.assertEqual(host.post("/api/action/event_cancel", json={"target": ev_id}).status_code, 200)
        self.assertEqual(guest.get(f"/api/events/{ev_id}").status_code, 404)

    def test_registered_users_visible_immediately_without_manual_profile(self):
        u1 = jiuda_app.app.test_client()
        u2 = jiuda_app.app.test_client()
        self.assertEqual(self._register(u1, "new_alice").status_code, 200)
        self.assertEqual(self._register(u2, "new_bob").status_code, 200)

        u1_people = u1.get("/api/state").get_json()["people"]
        u2_people = u2.get("/api/state").get_json()["people"]
        bob_card = next((p for p in u1_people if p["name"] == "new_bob"), None)
        alice_card = next((p for p in u2_people if p["name"] == "new_alice"), None)
        self.assertIsNotNone(bob_card)
        self.assertIsNotNone(alice_card)
        self.assertEqual(u1.post("/api/action/friend_request", json={"target": bob_card["id"]}).status_code, 200)

    def test_developer_feedback_and_admin_reply(self):
        user = jiuda_app.app.test_client()
        admin = jiuda_app.app.test_client()
        self.assertEqual(self._register(user, "fb_user").status_code, 200)
        fb = user.post("/api/action/feedback", json={
            "category": "功能建议",
            "title": "希望支持夜间模式",
            "detail": "晚上在酒吧看手机更柔和",
            "contact": "wx_test123",
        })
        self.assertEqual(fb.status_code, 200)
        fb_id = fb.get_json()["item"]["id"]

        self.assertEqual(admin.post("/api/admin/login", json={"token": jiuda_app.ADMIN_TOKEN}).status_code, 200)
        mod = admin.post("/api/admin/moderate", json={
            "id": fb_id, "kind": "feedback", "status": "resolved", "reply": "已排期下个版本优化",
        })
        self.assertEqual(mod.status_code, 200)

        st = user.get("/api/state").get_json()
        fb_item = next(m for m in st["mine"] if m["id"] == fb_id)
        self.assertEqual(fb_item["status"], "resolved")
        self.assertEqual(fb_item["body"]["reply"], "已排期下个版本优化")
        self.assertTrue(any(n["body"].get("type") == "feedback_reply" for n in st["notifications"]))

    def test_email_verification_flow_and_smtp(self):
        client = jiuda_app.app.test_client()
        # Unconfigured SMTP must reject with 503 (no demo_code bypass)
        no_smtp = client.post("/api/auth/register/send", json={"email": "blocked@example.com"})
        self.assertEqual(no_smtp.status_code, 503)
        self.assertNotIn("demo_code", no_smtp.get_json())

        # Registration without valid email code fails with 400
        bad_reg = client.post("/api/auth/register", json={
            "username": "bad_reg", "password": "password123", "confirm": "password123",
            "email": "blocked@example.com", "code": "000000",
        })
        self.assertEqual(bad_reg.status_code, 400)

        # Registration with verified SMTP code succeeds and marks email verified
        self.assertEqual(self._register(client, "email_user", email="verified@example.com").status_code, 200)
        st = client.get("/api/state").get_json()
        self.assertTrue(st["user"]["email_verified"])
        self.assertEqual(st["user"]["email"], "verified@example.com")

        # Logged-in email change also enforces SMTP
        with patch.object(jiuda_app, "_send_verification_email", return_value=True):
            send_resp = client.post("/api/auth/email/send", json={"email": "newmail@example.com"})
        self.assertEqual(send_resp.status_code, 200)
        self.assertNotIn("demo_code", send_resp.get_json())
        with jiuda_app.db() as con:
            code = con.execute(
                "SELECT code FROM email_codes WHERE purpose='bind' AND lower(email)='newmail@example.com' ORDER BY created DESC LIMIT 1"
            ).fetchone()["code"]
        self.assertEqual(client.post("/api/auth/email/verify", json={"email": "newmail@example.com", "code": "000000"}).status_code, 400)
        self.assertEqual(client.post("/api/auth/email/verify", json={"email": "newmail@example.com", "code": code}).status_code, 200)
        self.assertEqual(client.get("/api/state").get_json()["user"]["email"], "newmail@example.com")


if __name__ == "__main__":
    unittest.main(verbosity=2)
