from collections import defaultdict
 
from services.database import get_connection
 
 
def get_summary(conn):
    """Overall numbers across all quiz attempts."""
    row = conn.execute(
        """
        SELECT COUNT(*),
               COALESCE(ROUND(AVG(score * 100.0 / total)), 0),
               COALESCE(MAX(score * 100 / total), 0)
        FROM quiz_attempts
        """
    ).fetchone()
    return {"quizzes_taken": row[0], "average_score": int(row[1]), "best_score": int(row[2])}
 
 
def get_recent_attempts(conn, limit=10):
    """The latest attempts, oldest first, so a chart reads left to right."""
    rows = conn.execute(
        """
        SELECT a.submitted_at, a.score, a.total, d.filename
        FROM quiz_attempts a
        JOIN quizzes q ON q.id = a.quiz_id
        JOIN documents d ON d.id = q.document_id
        ORDER BY a.submitted_at DESC
        LIMIT %s
        """,
        (limit,),
    ).fetchall()
    attempts = [
        {
            "date": row[0].isoformat(),
            "score": row[1],
            "total": row[2],
            "percentage": round(row[1] * 100 / row[2]),
            "filename": row[3],
        }
        for row in rows
    ]
    return list(reversed(attempts))
 
 
def get_per_document(conn):
    """Average score for each document that has been quizzed."""
    rows = conn.execute(
        """
        SELECT d.filename, COUNT(a.id), ROUND(AVG(a.score * 100.0 / a.total))
        FROM quiz_attempts a
        JOIN quizzes q ON q.id = a.quiz_id
        JOIN documents d ON d.id = q.document_id
        GROUP BY d.id, d.filename
        ORDER BY d.filename
        """
    ).fetchall()
    return [
        {"filename": row[0], "quizzes_taken": row[1], "average_score": int(row[2])}
        for row in rows
    ]
 
 
def get_weak_pages(conn, limit=5):
    """Find the pages whose questions the user gets wrong most often."""
    rows = conn.execute(
        """
        SELECT d.filename, q.questions, a.answers
        FROM quiz_attempts a
        JOIN quizzes q ON q.id = a.quiz_id
        JOIN documents d ON d.id = q.document_id
        """
    ).fetchall()
 
    asked = defaultdict(int)   # (filename, page) -> times asked
    wrong = defaultdict(int)   # (filename, page) -> times answered wrong
    for filename, questions, answers in rows:
        for question, answer in zip(questions, answers):
            key = (filename, question.get("page"))
            asked[key] += 1
            if answer != question["correct_index"]:
                wrong[key] += 1
 
    weak = sorted(wrong.items(), key=lambda item: item[1], reverse=True)[:limit]
    return [
        {
            "filename": filename,
            "page": page,
            "wrong": count,
            "asked": asked[(filename, page)],
        }
        for (filename, page), count in weak
    ]
 
 
def build_suggestions(weak_pages, summary):
    """Turn the numbers into simple advice for the student."""
    if summary["quizzes_taken"] == 0:
        return ["Take your first quiz to see your progress here!"]
 
    suggestions = [
        f"Revise page {w['page']} of {w['filename']} (wrong {w['wrong']} of {w['asked']} times)."
        for w in weak_pages
        if w["page"] is not None
    ]
    if summary["average_score"] >= 80:
        suggestions.append("Great work! Try 10-question quizzes to challenge yourself.")
    elif summary["average_score"] < 50:
        suggestions.append("Ask the chatbot to explain your weak pages, then retake a quiz.")
    return suggestions
 
 
def get_analytics():
    """Everything the dashboard needs, in one response."""
    with get_connection() as conn:
        summary = get_summary(conn)
        weak_pages = get_weak_pages(conn)
        return {
            "summary": summary,
            "recent_attempts": get_recent_attempts(conn),
            "per_document": get_per_document(conn),
            "weak_pages": weak_pages,
            "suggestions": build_suggestions(weak_pages, summary),
        }
 