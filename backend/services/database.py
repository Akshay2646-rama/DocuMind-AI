import os
 
import psycopg
from dotenv import load_dotenv
from pgvector.psycopg import register_vector
 
load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL")
 
 
def get_connection():
    """Open a connection to PostgreSQL that understands vectors."""
    conn = psycopg.connect(DATABASE_URL)
    register_vector(conn)
    return conn
 
 
def init_db():
    """Create the tables if they don't exist yet."""
    with psycopg.connect(DATABASE_URL, autocommit=True) as conn:
        conn.execute("CREATE EXTENSION IF NOT EXISTS vector")
 
        # One row per registered user. We store a bcrypt HASH, never the real password.
        conn.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id UUID PRIMARY KEY,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                created_at TIMESTAMPTZ DEFAULT NOW()
            )
        """)
 
        conn.execute("""
            CREATE TABLE IF NOT EXISTS documents (
                id UUID PRIMARY KEY,
                filename TEXT NOT NULL,
                page_count INTEGER NOT NULL,
                created_at TIMESTAMPTZ DEFAULT NOW()
            )
        """)
 
        conn.execute("""
            CREATE TABLE IF NOT EXISTS chunks (
                id SERIAL PRIMARY KEY,
                document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
                chunk_index INTEGER NOT NULL,
                page INTEGER NOT NULL,
                text TEXT NOT NULL,
                embedding vector(384) NOT NULL
            )
        """)
 
        # Each document belongs to one user (added in Phase 7)
        conn.execute("""
            ALTER TABLE documents
            ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE CASCADE
        """)
 
        # One row per generated quiz. The questions (WITH answers) live only here.
        conn.execute("""
            CREATE TABLE IF NOT EXISTS quizzes (
                id UUID PRIMARY KEY,
                document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
                questions JSONB NOT NULL,
                created_at TIMESTAMPTZ DEFAULT NOW()
            )
        """)
 
        # One row each time a user submits a quiz (used for scores + analytics later)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS quiz_attempts (
                id SERIAL PRIMARY KEY,
                quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
                answers JSONB NOT NULL,
                score INTEGER NOT NULL,
                total INTEGER NOT NULL,
                submitted_at TIMESTAMPTZ DEFAULT NOW()
            )
        """)
 