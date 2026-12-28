def test_resume_upload_validates_type_magic_bytes_and_size(client, candidate_headers):
    # Invalid extension
    bad_ext = client.post(
        "/api/v1/candidates/me/resumes",
        headers=candidate_headers,
        files={"file": ("malware.exe", b"MZ1234", "application/octet-stream")},
    )
    assert bad_ext.status_code == 400
    assert bad_ext.json()["code"] == "INVALID_FILE_TYPE"

    # Spoofed PDF extension with non-PDF bytes
    spoofed = client.post(
        "/api/v1/candidates/me/resumes",
        headers=candidate_headers,
        files={"file": ("fake.pdf", b"not a real pdf", "application/pdf")},
    )
    assert spoofed.status_code == 400
    assert spoofed.json()["code"] == "INVALID_FILE_CONTENT"

    # Oversized (> 5 MB)
    oversized = client.post(
        "/api/v1/candidates/me/resumes",
        headers=candidate_headers,
        files={"file": ("big.pdf", b"%PDF-" + b"x" * (5 * 1024 * 1024 + 10), "application/pdf")},
    )
    assert oversized.status_code == 400
    assert oversized.json()["code"] == "FILE_TOO_LARGE"

    # Valid minimal PDF header upload succeeds
    valid = client.post(
        "/api/v1/candidates/me/resumes",
        headers=candidate_headers,
        files={"file": ("react_typescript_resume.pdf", b"%PDF-1.4\n%%EOF\n", "application/pdf")},
    )
    assert valid.status_code == 201
    body = valid.json()
    assert body["isPrimary"] is True
    assert "React" in body["extractedSkills"]
    assert "TypeScript" in body["extractedSkills"]
