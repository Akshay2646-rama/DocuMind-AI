import json
import os
import time
import uuid

import pymupdf
from fastapi import Depends, FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel, Field

from services.analytics import get_analytics
from services.auth import authenticate_user, create_token, create_user, get_current_user
from services.chunking import chunk_pages
from services.database import init_db
from services.embeddings import embed_texts
from services.llm import generate_answer, generate_answer_stream
from services.quiz import create_quiz, grade_quiz
from services.vector_store import (
    delete_document_from_db,
    document_belongs_to_user,
    list_documents_from_db,
    save_document,
    search_chunks,
)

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
init_db()


class SearchRequest(BaseModel):
    question: str
    top_k: int = 5


def extract_pages(pdf_bytes):
    """Read a PDF and return a list of pages with their text."""
    pages = []
    with pymupdf.open(stream=pdf_bytes, filetype="pdf") as doc:
        for page_number, page in enumerate(doc, start=1):
            text = page.get_text().strip()
            pages.append({"page": page_number, "text": text})
    return pages


def get_document_path(document_id, extension, user):
    """Check the ID is valid, the document belongs to this user, and the file exists."""
    try:
        uuid.UUID(document_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid document ID")

    # 404 (not 403) so other users can't even tell that this document exists
    if not document_belongs_to_user(document_id, user["id"]):
        raise HTTPException(status_code=404, detail="Document not found")

    path = os.path.join(UPLOAD_DIR, f"{document_id}.{extension}")
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Document not found")
    return path


@app.get("/")
def home():
    return {
        "message": "Welcome to DocuMind AI!",
        "status": "Backend is running",
    }


@app.post("/documents/upload")
async def upload_document(file: UploadFile = File(...), user: dict = Depends(get_current_user)):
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

    # 3. Split into chunks and create embeddings
    chunks = chunk_pages(pages)
    embeddings = embed_texts([chunk["text"] for chunk in chunks])

    # 4. Save the PDF file, the extracted text, and the vectors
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

    save_document(document_id, user["id"], file.filename, len(pages), chunks, embeddings)

    # 5. Send back a short summary
    return {
        "document_id": document_id,
        "filename": file.filename,
        "page_count": len(pages),
        "chunk_count": len(chunks),
        "total_characters": total_characters,
        "preview": [
            {"page": p["page"], "text": p["text"][:200]} for p in pages[:3]
        ],
        "message": "PDF uploaded, chunked and embedded successfully",
    }


@app.get("/documents")
def list_documents(user: dict = Depends(get_current_user)):
    documents = list_documents_from_db(user["id"])
    return {"count": len(documents), "documents": documents}


@app.get("/documents/{document_id}")
def get_document(document_id: str, user: dict = Depends(get_current_user)):
    path = get_document_path(document_id, "json", user)
    with open(path, encoding="utf-8") as f:
        return json.load(f)


@app.get("/documents/{document_id}/file")
def get_document_file(document_id: str, user: dict = Depends(get_current_user)):
    """Send the original PDF so the frontend can show it in the PDF viewer."""
    path = get_document_path(document_id, "pdf", user)
    return FileResponse(path, media_type="application/pdf")


@app.delete("/documents/{document_id}")
def delete_document(document_id: str, user: dict = Depends(get_current_user)):
    json_path = get_document_path(document_id, "json", user)
    os.remove(json_path)

    pdf_path = os.path.join(UPLOAD_DIR, f"{document_id}.pdf")
    if os.path.exists(pdf_path):
        os.remove(pdf_path)

    delete_document_from_db(document_id)

    return {"message": "Document deleted", "document_id": document_id}


@app.post("/documents/{document_id}/search")
def search_document(document_id: str, request: SearchRequest, user: dict = Depends(get_current_user)):
    get_document_path(document_id, "json", user)  # checks the ID is valid and exists

    query_embedding = embed_texts([request.question])[0]
    results = search_chunks(document_id, query_embedding, request.top_k)

    return {"question": request.question, "results": results}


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


class ChatRequest(BaseModel):
    question: str


@app.post("/chat/{document_id}")
def chat_with_document(document_id: str, request: ChatRequest, user: dict = Depends(get_current_user)):
    get_document_path(document_id, "json", user)  # checks the ID is valid and exists

    # 1. Retrieve: find the most relevant chunks
    query_embedding = embed_texts([request.question])[0]
    chunks = search_chunks(document_id, query_embedding, top_k=5)
    if not chunks:
        raise HTTPException(status_code=404, detail="No content found for this document")

    # 2. Generate: ask Gemini to answer using those chunks
    try:
        answer = generate_answer(request.question, chunks)
    except Exception as error:
        print("Gemini error:", error)
        raise HTTPException(status_code=502, detail="The AI is busy right now. Please try again in a minute.")

    # 3. Return the answer with its sources
    return {
        "question": request.question,
        "answer": answer,
        "sources": [
            {"page": c["page"], "similarity": c["similarity"], "preview": c["text"][:150]}
            for c in chunks
        ],
    }


@app.post("/chat/{document_id}/stream")
def chat_stream(document_id: str, request: ChatRequest, user: dict = Depends(get_current_user)):
    get_document_path(document_id, "json", user)
    start = time.time()

    # 1. Retrieve the most relevant chunks (same as /chat)
    query_embedding = embed_texts([request.question])[0]
    chunks = search_chunks(document_id, query_embedding, top_k=5)
    if not chunks:
        raise HTTPException(status_code=404, detail="No content found for this document")
    print(f"Retrieval took {time.time() - start:.2f}s")

    sources = [
        {"page": c["page"], "similarity": float(c["similarity"]), "preview": c["text"][:150]}
        for c in chunks
    ]

    # 2. Send events one line at a time: sources first, then answer pieces
    def event_stream():
        yield json.dumps({"type": "sources", "sources": sources}) + "\n"
        first = True
        try:
            for text in generate_answer_stream(request.question, chunks):
                if first:
                    print(f"First words after {time.time() - start:.2f}s")
                    first = False
                yield json.dumps({"type": "token", "text": text}) + "\n"
        except Exception as error:
            print("Gemini error:", error)
            message = "The AI is busy right now. Please try again in a minute."
            yield json.dumps({"type": "error", "message": message}) + "\n"
        print(f"Total time {time.time() - start:.2f}s")

    return StreamingResponse(event_stream(), media_type="application/x-ndjson")


class QuizRequest(BaseModel):
    document_id: str
    num_questions: int = Field(default=5, ge=1, le=10)


@app.post("/quiz/generate")
def generate_quiz(request: QuizRequest, user: dict = Depends(get_current_user)):
    get_document_path(request.document_id, "json", user)  # checks the ID is valid and exists

    try:
        return create_quiz(request.document_id, request.num_questions)
    except LookupError as error:
        raise HTTPException(status_code=404, detail=str(error))
    except Exception as error:
        print("Quiz error:", error)
        raise HTTPException(status_code=502, detail="Could not create the quiz. Please try again.")


class SubmitRequest(BaseModel):
    quiz_id: str
    answers: list[int | None]  # one per question: 0-3, or null if skipped


@app.post("/quiz/submit")
def submit_quiz(request: SubmitRequest, user: dict = Depends(get_current_user)):
    try:
        uuid.UUID(request.quiz_id)  # reject anything that isn't a real UUID
    except ValueError:
        raise HTTPException(status_code=404, detail="Quiz not found")

    try:
        return grade_quiz(request.quiz_id, request.answers, user["id"])
    except LookupError as error:
        raise HTTPException(status_code=404, detail=str(error))
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


@app.get("/analytics")
def analytics(user: dict = Depends(get_current_user)):
    return get_analytics(user["id"])


# ---------- Authentication ----------

class AuthRequest(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=8, max_length=64)


def clean_email(email):
    email = email.strip().lower()
    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(status_code=400, detail="Please enter a valid email")
    return email


@app.post("/auth/register")
def register(request: AuthRequest):
    email = clean_email(request.email)
    try:
        user = create_user(email, request.password)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
    return {"token": create_token(user["id"]), "user": user}


@app.post("/auth/login")
def login(request: AuthRequest):
    user = authenticate_user(clean_email(request.email), request.password)
    if user is None:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return {"token": create_token(user["id"]), "user": user}


@app.get("/auth/me")
def me(user: dict = Depends(get_current_user)):
    return user
