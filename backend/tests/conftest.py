import os
from pathlib import Path
import tempfile

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

# Point upload dir at a temp folder during test runs
_tmp_uploads = tempfile.mkdtemp(prefix="hiresense_test_uploads_")
os.environ["UPLOAD_DIR"] = _tmp_uploads
os.environ["JWT_SECRET_KEY"] = "test-secret-key-for-pytest-only-123456"

from app.database import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.seed import seed_database  # noqa: E402

TEST_DB_URL = os.environ.get("TEST_DATABASE_URL") or "sqlite:///:memory:"


@pytest.fixture()
def client():
    if TEST_DB_URL.startswith("sqlite"):
        eng = create_engine(
            TEST_DB_URL,
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )

        @event.listens_for(eng, "connect")
        def _fk_pragma(dbapi_connection, _record):
            cur = dbapi_connection.cursor()
            cur.execute("PRAGMA foreign_keys=ON")
            cur.close()
    else:
        eng = create_engine(TEST_DB_URL, pool_pre_ping=True)

    TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=eng)
    Base.metadata.create_all(bind=eng)

    db = TestingSession()
    seed_database(db)
    db.close()

    def _override_get_db():
        session = TestingSession()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as tc:
        yield tc

    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=eng)


def login_token(client: TestClient, email: str, password: str = "DemoPass123!") -> str:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return res.json()["token"]


@pytest.fixture()
def candidate_headers(client: TestClient) -> dict[str, str]:
    token = login_token(client, "maya.patel@demo.hiresense.ai")
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def recruiter_headers(client: TestClient) -> dict[str, str]:
    token = login_token(client, "alex.chen@demo.hiresense.ai")
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture(autouse=True)
def _cleanup_uploads():
    yield
    for f in Path(_tmp_uploads).glob("*"):
        if f.is_file():
            f.unlink(missing_ok=True)
