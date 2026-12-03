import json
import uuid
 
from psycopg.types.json import Jsonb
 
from services.database import get_connection
from services.llm import generate_text
 
 
def get_random_chunks(document_id, count):
    """Pick random chunks from the document so each quiz covers different parts."""
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT page, text FROM chunks
            WHERE document_id = %s
            ORDER BY random()
            LIMIT %s
            """,
            (document_id, count),
        ).fetchall()
    return [{"page": row[0], "text": row[1]} for row in rows]
 
 
def build_quiz_prompt(chunks, num_questions):
    """Ask the AI for multiple-choice questions in a strict JSON format."""
    context = "\n\n---\n\n".join(f"[Page {c['page']}]\n{c['text']}" for c in chunks)
    return f"""You are a teacher creating a quiz from a student's document.
Write exactly {num_questions} multiple-choice questions using ONLY the context below.
 
Rules:
- Each question has exactly 4 options, and exactly one is correct.
- Test understanding of important ideas, not tiny details.
- Questions must stand on their own: never say "the passage", "the context" or "the text".
- "correct_index" is the position of the correct option: 0, 1, 2 or 3.
- "explanation" says in one sentence why the answer is correct.
- "page" is the page number the question comes from.
- Reply with JSON only. No extra text, no markdown.
 
JSON format:
{{"questions": [{{"question": "...", "options": ["...", "...", "...", "..."], "correct_index": 0, "explanation": "...", "page": 12}}]}}
 
Context:
{context}"""
 
 
def parse_questions(raw_text):
    """Turn the AI's reply into a clean list of valid questions."""
    start = raw_text.find("{")
    end = raw_text.rfind("}")
    if start == -1 or end == -1:
        raise ValueError("AI did not return JSON")
    data = json.loads(raw_text[start : end + 1])
 
    valid = []
    for q in data.get("questions", []):
        options = q.get("options")
        correct = q.get("correct_index")
        if (
            isinstance(q.get("question"), str)
            and isinstance(options, list)
            and len(options) == 4
            and isinstance(correct, int)
            and 0 <= correct <= 3
        ):
            valid.append(
                {
                    "question": q["question"],
                    "options": [str(o) for o in options],
                    "correct_index": correct,
                    "explanation": str(q.get("explanation", "")),
                    "page": q.get("page"),
                }
            )
    if not valid:
        raise ValueError("AI returned no valid questions")
    return valid
 
 
def save_quiz(document_id, questions):
    """Store the full quiz (with answers) in the database and return its ID."""
    quiz_id = str(uuid.uuid4())
    with get_connection() as conn:
        conn.execute(
            "INSERT INTO quizzes (id, document_id, questions) VALUES (%s, %s, %s)",
            (quiz_id, document_id, Jsonb(questions)),
        )
    return quiz_id
 
 
def create_quiz(document_id, num_questions):
    """Full flow: pick chunks -> ask AI -> validate -> save -> return questions WITHOUT answers."""
    chunks = get_random_chunks(document_id, count=num_questions + 2)
    if not chunks:
        raise LookupError("No content found for this document")
 
    raw = generate_text(build_quiz_prompt(chunks, num_questions))
    questions = parse_questions(raw)[:num_questions]
    quiz_id = save_quiz(document_id, questions)
 
    public_questions = [
        {"number": i + 1, "question": q["question"], "options": q["options"]}
        for i, q in enumerate(questions)
    ]
    return {"quiz_id": quiz_id, "questions": public_questions}
 
 
def get_quiz_questions(quiz_id, user_id):
    """Load the full quiz (with answers), only if it belongs to this user's document."""
    with get_connection() as conn:
        row = conn.execute(
            """
            SELECT q.questions FROM quizzes q
            JOIN documents d ON d.id = q.document_id
            WHERE q.id = %s AND d.user_id = %s
            """,
            (quiz_id, user_id),
        ).fetchone()
    return row[0] if row else None
 
 
def save_attempt(quiz_id, answers, score, total):
    """Remember this attempt so we can show history and analytics later."""
    with get_connection() as conn:
        conn.execute(
            "INSERT INTO quiz_attempts (quiz_id, answers, score, total) VALUES (%s, %s, %s, %s)",
            (quiz_id, Jsonb(answers), score, total),
        )
 
 
def grade_quiz(quiz_id, answers, user_id):
    """Compare the user's answers with the stored correct answers, on the server."""
    questions = get_quiz_questions(quiz_id, user_id)
    if questions is None:
        raise LookupError("Quiz not found")
    if len(answers) != len(questions):
        raise ValueError(f"Expected {len(questions)} answers, got {len(answers)}")
 
    results = []
    score = 0
    for i, (q, user_answer) in enumerate(zip(questions, answers)):
        is_correct = user_answer == q["correct_index"]
        if is_correct:
            score += 1
        results.append(
            {
                "number": i + 1,
                "question": q["question"],
                "options": q["options"],
                "your_answer": user_answer,
                "correct_answer": q["correct_index"],
                "is_correct": is_correct,
                "explanation": q["explanation"],
                "page": q["page"],
            }
        )
 
    total = len(questions)
    save_attempt(quiz_id, answers, score, total)
    return {
        "quiz_id": quiz_id,
        "score": score,
        "total": total,
        "percentage": round(score * 100 / total),
        "results": results,
    }
 