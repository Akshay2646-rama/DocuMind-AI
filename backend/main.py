from fastapi import FastAPI

app = FastAPI(title="DocuMind AI")


@app.get("/")
def home():
    return {
        "message": "Welcome to DocuMind AI!",
        "status": "Backend is running",
    }