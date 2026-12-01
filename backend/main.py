import os
import uuid

from fastapi import FastAPI, File, HTTPException, UploadFile

app = FastAPI(title="DocuMind AI")

UPLOAD_DIR = "uploads"
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

os.makedirs(UPLOAD_DIR, exist_ok=True)


@app.get("/")
def home():
    return {
        "message": "Welcome to DocuMind AI!",
        "status": "Backend is running",
    }


@app.post("/documents/upload")
async def upload_document(file: UploadFile = File(...)):
    # 1. Check the file extension
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")

    # 2. Read the file and check its size
    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File is too large (max 10 MB)")

    # 3. Check it is really a PDF (every PDF starts with %PDF)
    if not contents.startswith(b"%PDF"):
        raise HTTPException(status_code=400, detail="This is not a valid PDF file")

    # 4. Save it with a unique name
    document_id = str(uuid.uuid4())
    save_path = os.path.join(UPLOAD_DIR, f"{document_id}.pdf")
    with open(save_path, "wb") as f:
        f.write(contents)

    return {
        "document_id": document_id,
        "filename": file.filename,
        "size_kb": round(len(contents) / 1024, 1),
        "message": "PDF uploaded successfully",
    }