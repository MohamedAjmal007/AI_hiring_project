def test_interviews_scoping_and_analytics_rbac(client, candidate_headers, recruiter_headers):
    # Candidate only sees their own interviews
    cand_ints = client.get("/api/v1/interviews", headers=candidate_headers).json()
    assert len(cand_ints) == 2
    assert all(i["candidateId"] == "user-cand-1" for i in cand_ints)

    # Recruiter sees all interviews
    rec_ints = client.get("/api/v1/interviews", headers=recruiter_headers).json()
    assert len(rec_ints) == 4

    # Candidate cannot view analytics
    assert client.get("/api/v1/analytics/overview", headers=candidate_headers).status_code == 403

    # Recruiter can view analytics overview
    ov = client.get("/api/v1/analytics/overview", headers=recruiter_headers)
    assert ov.status_code == 200
    data = ov.json()
    assert data["totalOpenJobs"] == 7
    assert data["totalApplicants"] == 10
    assert len(data["funnel"]) == 5
