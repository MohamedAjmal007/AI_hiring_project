from unittest.mock import patch

from sqlalchemy.exc import OperationalError

from app.config import Settings
from app.routers import auth as auth_router


def test_health_is_public_and_skips_database(client):
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"


def test_cors_includes_deployed_frontend_url():
    cfg = Settings(
        CORS_ORIGINS="http://localhost:5173/",
        FRONTEND_URL="https://hiresense-demo.vercel.app/",
    )
    assert "http://localhost:5173" in cfg.cors_origins_list
    assert "https://hiresense-demo.vercel.app" in cfg.cors_origins_list


def test_login_retries_safely_on_transient_db_sleep(client):
    real_fetch = auth_router._fetch_user_with_reconnect
    calls = {"n": 0}

    # Wrap Session.scalar inside _fetch_user_with_reconnect to simulate 2 transient wake errors
    from sqlalchemy.orm import Session

    orig_scalar = Session.scalar

    def flaky_scalar(self, *args, **kwargs):
        calls["n"] += 1
        if calls["n"] <= 2:
            raise OperationalError("SELECT 1", {}, Exception("database is starting up"))
        return orig_scalar(self, *args, **kwargs)

    with (
        patch.object(Session, "scalar", flaky_scalar),
        patch.object(auth_router.time, "sleep", lambda _s: None),
    ):
        res = client.post(
            "/api/v1/auth/login",
            json={"email": "maya.patel@demo.hiresense.ai", "password": "DemoPass123!"},
        )

    assert res.status_code == 200
    assert calls["n"] == 3
    assert res.json()["user"]["role"] == "candidate"
    assert real_fetch is auth_router._fetch_user_with_reconnect
