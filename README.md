# 📚 DocuMind AI
**Upload. Understand. Practice. Improve.**
DocuMind AI is a full-stack AI study assistant. Upload any PDF (a textbook, notes, a research paper) and you can:
- 
💬 **Chat with it.** Ask questions and get answers grounded in your document, with page citations.
- 
📝 **Take AI-generated quizzes.** Multiple-choice questions are created from your document and graded on the server.
- 
📊 **Track your progress.** See your scores over time and the exact pages you should revise.
> Built with React, FastAPI, PostgreSQL + pgvector, Sentence Transformers and Gemini/Groq LLMs.
![AI Workspace: PDF viewer, page thumbnails and streaming chat with page citations](docs/screenshots/workspace.png)
| Landing page | Quiz Center | Analytics |
|---|---|---|
| ![Landing](docs/screenshots/landing.png) | ![Quiz](docs/screenshots/quiz.png) | ![Analytics](docs/screenshots/analytics.png) |
---
## ✨ Features
| Area | What it does |
|---|---|
| **PDF processing** | Validates uploads (type, magic bytes, 10 MB limit), extracts text page by page with PyMuPDF |
| **Semantic search** | Splits pages into overlapping 150-word chunks, embeds them with `all-MiniLM-L6-v2` (384-d) and stores them in **pgvector** |
| **RAG chat** | Retrieves the top 5 relevant chunks and asks the LLM to answer **only** from them, citing `(Page N)` |
| **AI Workspace** | 3-panel layout: page thumbnails, a virtualized PDF viewer (react-pdf) and the chat. Clicking a citation chip jumps to that page and highlights the quoted text |
| **Streaming** | Answers stream word by word (FastAPI `StreamingResponse` + React `ReadableStream`) |
| **Reliability** | Gemini is primary with **Groq fallback** and a **circuit breaker** (skips a failing provider for 5 minutes) |
| **Quiz generator** | LLM writes MCQs as JSON; output is validated; **answers never leave the server before submission** |
| **Analytics** | Average/best score, a score-trend line chart, per-document averages (Recharts), and **weak pages** computed from wrong answers, each with a link that opens that page |
| **Premium UI** | Dark-first design with a light theme, responsive down to phone width, skeleton loaders, empty and error states, keyboard shortcuts in quizzes |
| **Authentication** | Register/login with **bcrypt** password hashing and **JWT** (HS256, 24 h expiry) |
| **Data privacy** | Every query is scoped to the logged-in user; accessing another user's document returns 404 (IDOR protection) |
| **Tests** | pytest unit + integration tests, including a cross-user access security test |
---
## 🏗️ Architecture
```mermaid
flowchart LR
    
U[User] --> FE[React + TypeScript frontend<br/>TanStack Query, Zustand]
    
FE -- "JWT in Authorization header" --> API[FastAPI backend]
    
API --> PDF[PyMuPDF<br/>text extraction]
    
API --> EMB[Sentence Transformers<br/>all-MiniLM-L6-v2]
    
API --> DB[(PostgreSQL + pgvector<br/>users, documents, chunks,<br/>quizzes, quiz_attempts)]
    
API --> LLM{LLM router<br/>circuit breaker}
    
LLM -- primary --> G[Gemini]
    
LLM -- fallback --> Q[Groq]
```
### How a chat question is answered (RAG)
```mermaid
sequenceDiagram
    
participant R as React
    
participant F as FastAPI
    
participant P as pgvector
    
participant L as LLM (Gemini/Groq)
    
R->>F: POST /chat/{id}/stream + question
    
F->>F: Verify JWT and document ownership
    
F->>F: Embed the question (384 numbers)
    
F->>P: Top 5 chunks by cosine distance
    
P-->>F: Chunks with page numbers
    
F->>L: Prompt = rules + [Page N] chunks + question
    
L-->>F: Answer streamed in pieces
    
F-->>R: NDJSON lines: sources, then tokens
```
---
## 🛠️ Tech Stack
- 
**Frontend:** React 18, TypeScript, Vite, Tailwind CSS, shadcn-style components (Radix UI), Framer Motion, React Router, TanStack Query, Zustand, Axios, react-pdf, Recharts, react-markdown
- 
**Backend:** Python, FastAPI, Pydantic, Uvicorn
- 
**Database:** PostgreSQL 17 + pgvector (Docker)
- 
**AI:** Sentence Transformers (embeddings), Google Gemini + Groq (LLMs)
- 
**Security:** bcrypt, PyJWT
- 
**Testing:** pytest, FastAPI TestClient
---
## 🚀 Getting Started
### Prerequisites
Python 3.12+, Node.js 20+, Docker Desktop, and free API keys from [Google AI Studio](https://aistudio.google.com/apikey) and [Groq](https://console.groq.com).
### 1. Database
```bash
docker run -d --name documind-db -e POSTGRES_USER=documind -e POSTGRES_PASSWORD=documind123 -e POSTGRES_DB=documind -p 5432:5432 -v documind-data:/var/lib/postgresql/data pgvector/pgvector:pg17
```
### 2. Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows  (macOS/Linux: source venv/bin/activate)
pip install -r requirements.txt
copy .env.example .env         # then fill in your keys (macOS/Linux: cp)
uvicorn main:app --reload
```
API docs: http://127.0.0.1:8000/docs
### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```
App: http://localhost:5173 (the frontend calls the API at `http://127.0.0.1:8000`; set `VITE_API_URL` to change it)
### 4. Run the tests
```bash
cd backend
python -m pytest -v
```
---
## 🔌 API Endpoints
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | – | Create account, returns JWT |
| POST | `/auth/login` | – | Log in, returns JWT |
| GET | `/auth/me` | ✅ | Current user |
| POST | `/documents/upload` | ✅ | Upload, extract, chunk and embed a PDF |
| GET | `/documents` | ✅ | List my documents |
| GET / DELETE | `/documents/{id}` | ✅ | Get a document (with its extracted pages) or delete it |
| GET | `/documents/{id}/file` | ✅ | Download the original PDF (for the viewer) |
| POST | `/documents/{id}/search` | ✅ | Semantic search |
| POST | `/chat/{id}/stream` | ✅ | Streaming RAG answer with sources |
| POST | `/quiz/generate` | ✅ | Generate a quiz (answers hidden) |
| POST | `/quiz/submit` | ✅ | Grade answers on the server |
| GET | `/analytics` | ✅ | Scores, trend, weak pages, suggestions |
---
## 🧠 Key Design Decisions
- 
**Chunking per page with overlap:** page numbers stay accurate for citations, and the 30-word overlap keeps sentences that cross a chunk boundary.
- 
**pgvector instead of a separate vector DB:** one database for relational data and vectors, so joins (user → documents → chunks) stay simple.
- 
**Grounded prompt:** the LLM must answer only from retrieved context and say "I couldn't find this in the document" otherwise, which reduces hallucination.
- 
**Server-side grading:** the correct answers are stored as JSONB in PostgreSQL and only revealed after submission.
- 
**Retry vs. fallback:** temporary errors (503) and quota errors (429) are handled differently; the circuit breaker avoids wasting time on a provider that is down.
- 
**404 instead of 403** for other users' documents, so attackers can't discover which IDs exist.
- 
**Server state vs. client state:** TanStack Query caches everything that comes from the API (documents, analytics) and refetches after changes; Zustand holds only UI state (theme, sidebar, the quiz in progress).
- 
**NDJSON streaming, not SSE:** the chat uses `fetch` + `ReadableStream`, so it can send the JWT header and be cancelled with an `AbortController` (the Stop button).
- 
**Code splitting:** the PDF viewer and the charts are lazy-loaded, so the landing and login pages stay small.
## 📁 Project Structure
```
backend/            FastAPI app (main.py), services/ (pdf, embeddings, vector store, llm, quiz, analytics, auth), tests/
frontend/           React + TypeScript app
  
src/pages/        Landing, Login, Register, Overview, Documents, Workspace, QuizCenter, Analytics, Settings
  
src/components/   ui/ (buttons, cards, dialogs), layout/, workspace/, chat/, quiz/, analytics/
  
src/services/     one file per API area (auth, documents, chat, quiz, analytics)
  
src/hooks/        data hooks built on TanStack Query
  
src/store/        Zustand stores (auth, theme, quiz, workspace)
frontend-legacy/    the first JavaScript version of the UI, kept for reference
docs/screenshots/   images used in this README
```
## 🔮 Future Improvements
- 
httpOnly cookie sessions instead of localStorage tokens
- 
OCR for scanned PDFs
- 
Hybrid search (keyword + vector) and re-ranking
- 
Spaced-repetition revision reminders
- 
Docker Compose for one-command setup
---
Made by **Akshay** · [GitHub](https://github.com/Akshay2646-rama)
