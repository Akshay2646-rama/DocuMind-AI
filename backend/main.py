import json
import os
import uuid
import pymupdf

from services.chunking import chunk_pages
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware   
from services.embeddings import embed_texts


app = FastAPI(title="DocuMind AI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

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
        # Split the text into chunks for AI search
    chunks = chunk_pages(pages)
    # 3. Save the PDF and the extracted text
    document_id = str(uuid.uuid4())
    with open(os.path.join(UPLOAD_DIR, f"{document_id}.pdf"), "wb") as f:
        f.write(contents)

    document_data = {
        "document_id": document_id,
        "filename": file.filename,
        "page_count": len(pages),
        "pages": pages,
        "chunks": chunks,
    }
    with open(os.path.join(UPLOAD_DIR, f"{document_id}.json"), "w", encoding="utf-8") as f:
        json.dump(document_data, f, ensure_ascii=False, indent=2)

    # 4. Send back a short summary
    return {
        "document_id": document_id,
        "filename": file.filename,
        "page_count": len(pages),
        "chunk_count": len(chunks),
        "total_characters": total_characters,
        "preview": [
            {"page": p["page"], "text": p["text"][:200]} for p in pages[:3]
        ],
        "message": "PDF uploaded and text extracted successfully",
    }


def get_document_path(document_id, extension):
    """Check the ID is valid and the file exists, then return its path."""
    try:
        uuid.UUID(document_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid document ID")

    path = os.path.join(UPLOAD_DIR, f"{document_id}.{extension}")
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Document not found")
    return path


@app.get("/documents")
def list_documents():
    documents = []
    for filename in os.listdir(UPLOAD_DIR):
        if filename.endswith(".json"):
            with open(os.path.join(UPLOAD_DIR, filename), encoding="utf-8") as f:
                data = json.load(f)
            documents.append({
                "document_id": data["document_id"],
                "filename": data["filename"],
                "page_count": data["page_count"],
            })
    return {"count": len(documents), "documents": documents}


@app.get("/documents/{document_id}")
def get_document(document_id: str):
    path = get_document_path(document_id, "json")
    with open(path, encoding="utf-8") as f:
        return json.load(f)


@app.delete("/documents/{document_id}")
def delete_document(document_id: str):
    json_path = get_document_path(document_id, "json")
    os.remove(json_path)

    pdf_path = os.path.join(UPLOAD_DIR, f"{document_id}.pdf")
    if os.path.exists(pdf_path):
        os.remove(pdf_path)

    return {"message": "Document deleted", "document_id": document_id}


@app.get("/demo/similarity")

def similarity_demo(text1: str, text2: str):
    vector1, vector2 = embed_texts([text1, text2])
    score = sum(a * b for a, b in zip(vector1, vector2))
    return {
        "text1": text1,
        "text2": text2,
        "similarity": round(score, 3),
        "vector_length": len(vector1),
        "first_5_numbers": [round(x, 4) for x in vector1[:5]],
    }