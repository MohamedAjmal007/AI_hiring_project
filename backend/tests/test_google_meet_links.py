def test_google_meet_link_validation_and_normalization(client, recruiter_headers, candidate_headers):
    # Invalid link rejected on edit
    for bad in [
        "https://zoom.us/j/123456789",
        "https://meet.hiresense.ai/room/fake",
        "meet.google.com/invalid-code",
        "javascript:alert(1)",
        "https://meet.google.com/abc-defg-hij extra",
    ]:
        res = client.patch(
            "/api/v1/interviews/int-1/link",
            headers=recruiter_headers,
            json={"meetingLink": bad},
        )
        assert res.status_code == 400, f"Expected 400 for {bad}, got {res.status_code}"
        assert res.json()["code"] == "INVALID_MEETING_LINK"

    # Missing https://, extra spaces, uppercase -> normalized cleanly
    ok = client.patch(
        "/api/v1/interviews/int-1/link",
        headers=recruiter_headers,
        json={"meetingLink": "   MEET.GOOGLE.COM/AbC-dEfG-hIj/  "},
    )
    assert ok.status_code == 200
    assert ok.json()["meetingLink"] == "https://meet.google.com/abc-defg-hij"

    # Invited candidate can see the link
    cand_list = client.get("/api/v1/interviews", headers=candidate_headers).json()
    int_1 = next(i for i in cand_list if i["id"] == "int-1")
    assert int_1["meetingLink"] == "https://meet.google.com/abc-defg-hij"

    # Candidate CANNOT edit the meeting link
    cand_edit = client.patch(
        "/api/v1/interviews/int-1/link",
        headers=candidate_headers,
        json={"meetingLink": "https://meet.google.com/xyz-abcd-efg"},
    )
    assert cand_edit.status_code == 403


def test_only_job_owner_recruiter_can_see_or_edit_meeting_link(client, recruiter_headers):
    # Set link as owning recruiter (alex.chen owns job-1)
    set_res = client.patch(
        "/api/v1/interviews/int-1/link",
        headers=recruiter_headers,
        json={"meetingLink": "https://meet.google.com/abc-defg-hij"},
    )
    assert set_res.status_code == 200

    # Register a DIFFERENT recruiter who does NOT own job-1
    other_reg = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Other Recruiter",
            "email": "other.rec@example.com",
            "password": "Password123!",
            "role": "recruiter",
            "company": "Other Corp",
            "title": "Recruiter",
        },
    )
    assert other_reg.status_code == 201
    other_headers = {"Authorization": f"Bearer {other_reg.json()['token']}"}

    # Other recruiter sees ZERO of alex.chen's interviews
    other_list = client.get("/api/v1/interviews", headers=other_headers).json()
    assert len(other_list) == 0

    # Other recruiter CANNOT edit int-1's meeting link
    forbidden = client.patch(
        "/api/v1/interviews/int-1/link",
        headers=other_headers,
        json={"meetingLink": "https://meet.google.com/qqq-wwww-eee"},
    )
    assert forbidden.status_code == 403

    # Clear link (empty string -> null)
    clear_res = client.patch(
        "/api/v1/interviews/int-1/link",
        headers=recruiter_headers,
        json={"meetingLink": "   "},
    )
    assert clear_res.status_code == 200
    assert clear_res.json()["meetingLink"] is None


def test_seed_contains_no_placeholder_meet_links(client, recruiter_headers):
    rows = client.get("/api/v1/interviews", headers=recruiter_headers).json()
    for row in rows:
        assert "meet.hiresense.ai" not in (row.get("locationOrLink") or "")
        assert "meet.hiresense.ai" not in (row.get("meetingLink") or "")
