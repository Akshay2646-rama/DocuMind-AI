"""Integration tests: they call the real API (Docker database must be running)."""
import uuid

import pymupdf
from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def make_pdf_bytes():
    """Create a tiny 1-page PDF in memory, so tests don't need a real file."""
    doc = pymupdf.open()
    page = doc.new_page()
    page.insert_text((72, 72), "Habit stacking means linking a new habit to an existing one.")
    data = doc.tobytes()
    doc.close()
    return data


def register_new_user():
    """Create a brand-new user with a random email and return auth headers."""
    email = f"test-{uuid.uuid4().hex[:8]}@example.com"
    response = client.post("/auth/register", json={"email": email, "password": "testpass123"})
    assert response.status_code == 200
    return {"Authorization": f"Bearer {response.json()['token']}"}


def test_home_is_public():
    assert client.get("/").status_code == 200


def test_documents_need_login():
    assert client.get("/documents").status_code in (401, 403)


def test_wrong_password_is_rejected():
    response = client.post(
        "/auth/login", json={"email": "nobody@example.com", "password": "wrongpass123"}
    )
    assert response.status_code == 401


def test_short_password_is_rejected():
    response = client.post("/auth/register", json={"email": "a@b.com", "password": "123"})
    assert response.status_code == 422


def test_user_cannot_access_another_users_document():
    alice = register_new_user()
    bob = register_new_user()

    # Alice uploads a PDF
    upload = client.post(
        "/documents/upload",
        files={"file": ("test.pdf", make_pdf_bytes(), "application/pdf")},
        headers=alice,
    )
    assert upload.status_code == 200
    document_id = upload.json()["document_id"]

    try:
        # Alice can see and search it
        assert client.get(f"/documents/{document_id}", headers=alice).status_code == 200
        search = client.post(
            f"/documents/{document_id}/search",
            json={"question": "What is habit stacking?"},
            headers=alice,
        )
        assert search.status_code == 200
        assert len(search.json()["results"]) > 0

        # Alice can download the original PDF (used by the PDF viewer)
        pdf = client.get(f"/documents/{document_id}/file", headers=alice)
        assert pdf.status_code == 200
        assert pdf.headers["content-type"] == "application/pdf"
        assert pdf.content.startswith(b"%PDF")

        # The document list now includes created_at
        listed = client.get("/documents", headers=alice).json()["documents"][0]
        assert listed["created_at"] is not None

        # Bob gets 404 for everything about Alice's document
        assert client.get(f"/documents/{document_id}", headers=bob).status_code == 404
        assert client.get(f"/documents/{document_id}/file", headers=bob).status_code == 404
        assert client.delete(f"/documents/{document_id}", headers=bob).status_code == 404
        assert client.get("/documents", headers=bob).json()["count"] == 0
    finally:
        # clean up: Alice deletes her test document
        client.delete(f"/documents/{document_id}", headers=alice)


def test_non_pdf_upload_is_rejected():
    user = register_new_user()
    response = client.post(
        "/documents/upload",
        files={"file": ("notes.txt", b"hello", "text/plain")},
        headers=user,
    )
    assert response.status_code == 400
