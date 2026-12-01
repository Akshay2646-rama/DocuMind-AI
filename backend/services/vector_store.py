import uuid
 
import numpy as np
 
from services.database import get_connection
 
 
def save_document(document_id, filename, page_count, chunks, embeddings):
    """Save one document and all its chunks + embeddings in one transaction."""
    doc_uuid = uuid.UUID(document_id)
    rows = [
        (doc_uuid, chunk["chunk_index"], chunk["page"], chunk["text"], np.array(embedding))
        for chunk, embedding in zip(chunks, embeddings)
    ]
 
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "INSERT INTO documents (id, filename, page_count) VALUES (%s, %s, %s)",
                (doc_uuid, filename, page_count),
            )
            cur.executemany(
                """
                INSERT INTO chunks (document_id, chunk_index, page, text, embedding)
                VALUES (%s, %s, %s, %s, %s)
                """,
                rows,
            )
 
 
def list_documents_from_db():
    """Return all documents, newest first, with how many chunks each has."""
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT d.id, d.filename, d.page_count, COUNT(c.id) AS chunk_count
            FROM documents d
            LEFT JOIN chunks c ON c.document_id = d.id
            GROUP BY d.id
            ORDER BY d.created_at DESC
            """
        ).fetchall()
 
    return [
        {
            "document_id": str(row[0]),
            "filename": row[1],
            "page_count": row[2],
            "chunk_count": row[3],
        }
        for row in rows
    ]
 
 
def delete_document_from_db(document_id):
    """Delete a document. Its chunks are removed automatically (ON DELETE CASCADE)."""
    with get_connection() as conn:
        conn.execute("DELETE FROM documents WHERE id = %s", (uuid.UUID(document_id),))
 
 
def search_chunks(document_id, query_embedding, top_k=5):
    """Find the chunks whose meaning is closest to the question."""
    query_vector = np.array(query_embedding)
 
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT chunk_index, page, text, 1 - (embedding <=> %s) AS similarity
            FROM chunks
            WHERE document_id = %s
            ORDER BY embedding <=> %s
            LIMIT %s
            """,
            (query_vector, uuid.UUID(document_id), query_vector, top_k),
        ).fetchall()
 
    return [
        {
            "chunk_index": row[0],
            "page": row[1],
            "text": row[2],
            "similarity": round(float(row[3]), 3),
        }
        for row in rows
    ]
 