def test_login_demo_candidate_and_recruiter(client):
    res = client.post(
        "/api/v1/auth/login",
        json={"email": "maya.patel@demo.hiresense.ai", "password": "DemoPass123!"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["user"]["role"] == "candidate"
    assert "token" in body
    assert "password_hash" not in body["user"]

    bad = client.post(
        "/api/v1/auth/login",
        json={"email": "maya.patel@demo.hiresense.ai", "password": "wrongpassword"},
    )
    assert bad.status_code == 401
    assert bad.json()["code"] == "INVALID_CREDENTIALS"


def test_register_duplicate_and_recruiter_requires_company(client):
    missing_co = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Sam Test",
            "email": "sam.rec@example.com",
            "password": "Password123!",
            "role": "recruiter",
            "title": "Recruiter",
        },
    )
    assert missing_co.status_code == 400

    created = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Sam Candidate",
            "email": "sam.cand@example.com",
            "password": "Password123!",
            "role": "candidate",
            "title": "Developer",
        },
    )
    assert created.status_code == 201
    assert created.json()["user"]["role"] == "candidate"

    dup = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Sam Again",
            "email": "sam.cand@example.com",
            "password": "Password123!",
            "role": "candidate",
            "title": "Developer",
        },
    )
    assert dup.status_code == 409


def test_register_normalizes_email_and_rejects_case_insensitive_duplicate(client):
    created = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Case Normalized",
            "email": "  Mixed.Case@Example.com ",
            "password": "StrongPassword123!",
            "role": "candidate",
            "title": "Developer",
        },
    )
    assert created.status_code == 201, created.text
    assert created.json()["user"]["email"] == "mixed.case@example.com"

    duplicate = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Duplicate Case",
            "email": "MIXED.CASE@EXAMPLE.COM",
            "password": "AnotherPassword123!",
            "role": "candidate",
            "title": "Developer",
        },
    )
    assert duplicate.status_code == 409
    assert duplicate.json()["code"] == "EMAIL_EXISTS"

    login = client.post(
        "/api/v1/auth/login",
        json={"email": "MIXED.CASE@EXAMPLE.COM", "password": "StrongPassword123!"},
    )
    assert login.status_code == 200


def test_protected_endpoint_requires_token(client):
    assert client.get("/api/v1/auth/me").status_code == 401
    assert client.get("/api/v1/applications").status_code == 401
