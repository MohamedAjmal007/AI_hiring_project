def test_public_jobs_filter_and_rbac(client, candidate_headers, recruiter_headers):
    open_jobs = client.get("/api/v1/jobs").json()
    assert len(open_jobs) == 7

    filtered = client.get("/api/v1/jobs?query=React&workMode=remote").json()
    assert len(filtered) >= 1
    assert all(j["workMode"] == "remote" for j in filtered)

    # Candidate cannot create jobs
    forbidden = client.post(
        "/api/v1/jobs",
        headers=candidate_headers,
        json={
            "title": "Unauthorized Role",
            "company": "Hack Co",
            "department": "Engineering",
            "location": "Remote",
            "workMode": "remote",
            "employmentType": "full-time",
            "experienceLevel": "mid",
            "salaryMin": 90000,
            "salaryMax": 120000,
            "summary": "Should be rejected for candidate.",
            "description": "Candidate should never be allowed to create job listings.",
            "skills": ["Python"],
        },
    )
    assert forbidden.status_code == 403

    # Recruiter can create and list paused/closed jobs
    created = client.post(
        "/api/v1/jobs",
        headers=recruiter_headers,
        json={
            "title": "Platform Security Engineer",
            "company": "Northstar Systems",
            "department": "Engineering",
            "location": "Remote",
            "workMode": "remote",
            "employmentType": "full-time",
            "experienceLevel": "senior",
            "salaryMin": 150000,
            "salaryMax": 180000,
            "summary": "Secure our APIs and hiring data pipelines end to end.",
            "description": "Own security reviews, RBAC enforcement, and privacy isolation audits.",
            "skills": ["Python", "PostgreSQL"],
        },
    )
    assert created.status_code == 201
    all_jobs = client.get("/api/v1/jobs?includeClosed=true", headers=recruiter_headers).json()
    assert len(all_jobs) == 9


def test_application_hides_recruiter_notes_from_candidate(client, candidate_headers, recruiter_headers):
    # Candidate viewing own application MUST NOT see internal recruiterNotes
    cand_view = client.get("/api/v1/applications/app-1", headers=candidate_headers)
    assert cand_view.status_code == 200
    assert cand_view.json()["recruiterNotes"] == []

    # Recruiter viewing the same application DOES see internal recruiterNotes
    rec_view = client.get("/api/v1/applications/app-1", headers=recruiter_headers)
    assert rec_view.status_code == 200
    assert len(rec_view.json()["recruiterNotes"]) >= 1

    # Candidate cannot view someone else's application (app-5 belongs to Priya Nair)
    other = client.get("/api/v1/applications/app-5", headers=candidate_headers)
    assert other.status_code == 403

    # Candidate cannot move pipeline stage
    stage_attempt = client.patch(
        "/api/v1/applications/app-1/stage",
        headers=candidate_headers,
        json={"stage": "Offer"},
    )
    assert stage_attempt.status_code == 403


def test_submit_application_starts_applied_and_prevents_duplicates(client, candidate_headers):
    res = client.post(
        "/api/v1/applications",
        headers=candidate_headers,
        json={
            "jobId": "job-2",
            "resumeId": "res-1",
            "coverNote": "I love building clean FastAPI endpoints and accessible React applications.",
        },
    )
    assert res.status_code == 201
    body = res.json()
    assert body["stage"] == "Applied"  # Never auto-rejected
    assert "aiMatch" in body and "disclaimer" in body["aiMatch"]

    dup = client.post(
        "/api/v1/applications",
        headers=candidate_headers,
        json={
            "jobId": "job-2",
            "resumeId": "res-1",
            "coverNote": "Attempting duplicate submission for the same role.",
        },
    )
    assert dup.status_code == 409
