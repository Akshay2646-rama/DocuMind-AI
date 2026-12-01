import json
import os
import uuid

import pymupdf
from fastapi import FastAPI, File, HTTPException, UploadFile

app = FastAPI(title="DocuMind AI")

UPLOAD_DIR = "uploads"
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

os.makedirs(UPLOAD_DIR, exist_ok=True)


def extract_pages(pdf_bytes):
    """Read a PDF and return a list of pages with their text."""
    pages = []
    with pymupdf.open(stream=pdf_bytes, filetype="pdf") as doc:
        for page_number, page in enumerate(doc, start=1):
            text = page.get_text().strip()
            pages.append({"page": page_number, "text": text})
    return pages


@app.get("/")
def home():
    return {
        "message": "Welcome to DocuMind AI!",
        "status": "Backend is running",
    }


@app.post("/documents/upload")
async def upload_document(file: UploadFile = File(...)):
    # 1. Validate the file
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")

    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File is too large (max 10 MB)")
    if not contents.startswith(b"%PDF"):
        raise HTTPException(status_code=400, detail="This is not a valid PDF file")

    # 2. Extract text page by page
    try:
        pages = extract_pages(contents)
    except Exception:
        raise HTTPException(status_code=400, detail="Could not read this PDF")

    total_characters = sum(len(p["text"]) for p in pages)
    if total_characters == 0:
        raise HTTPException(
            status_code=400,
            detail="No text found. This may be a scanned (image-only) PDF.",
        )

    # 3. Save the PDF and the extracted text
    document_id = str(uuid.uuid4())
    with open(os.path.join(UPLOAD_DIR, f"{document_id}.pdf"), "wb") as f:
        f.write(contents)

    document_data = {
        "document_id": document_id,
        "filename": file.filename,
        "page_count": len(pages),
        "pages": pages,
    }
    with open(os.path.join(UPLOAD_DIR, f"{document_id}.json"), "w", encoding="utf-8") as f:
        json.dump(document_data, f, ensure_ascii=False, indent=2)

    # 4. Send back a short summary
    return {
        "document_id": document_id,
        "filename": file.filename,
        "page_count": len(pages),
        "total_characters": total_characters,
        "preview": [
            {"page": p["page"], "text": p["text"][:200]} for p in pages[:3]
        ],
        "message": "PDF uploaded and text extracted successfully",
    }