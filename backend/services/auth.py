import os
import uuid
from datetime import datetime, timedelta, timezone
 
import bcrypt
import jwt
import psycopg
from dotenv import load_dotenv
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
 
from services.database import get_connection
 
load_dotenv()
 
JWT_SECRET = os.getenv("JWT_SECRET")
JWT_ALGORITHM = "HS256"
TOKEN_EXPIRE_HOURS = 24
 
if not JWT_SECRET:
    raise RuntimeError("JWT_SECRET is missing in backend/.env")
 
bearer_scheme = HTTPBearer()
 
 
def hash_password(password):
    """Turn a password into a salted bcrypt hash (one-way, can't be reversed)."""
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
 
 
def verify_password(password, password_hash):
    """Check a typed password against the stored hash."""
    return bcrypt.checkpw(password.encode(), password_hash.encode())
 
 
def create_user(email, password):
    """Save a new user. Raises ValueError if the email is already registered."""
    user_id = str(uuid.uuid4())
    try:
        with get_connection() as conn:
            conn.execute(
                "INSERT INTO users (id, email, password_hash) VALUES (%s, %s, %s)",
                (user_id, email, hash_password(password)),
            )
    except psycopg.errors.UniqueViolation:
        raise ValueError("This email is already registered")
    return {"id": user_id, "email": email}
 
 
def authenticate_user(email, password):
    """Return the user if the email and password are correct, otherwise None."""
    with get_connection() as conn:
        row = conn.execute(
            "SELECT id, email, password_hash FROM users WHERE email = %s", (email,)
        ).fetchone()
    if row is None or not verify_password(password, row[2]):
        return None
    return {"id": str(row[0]), "email": row[1]}
 
 
def create_token(user_id):
    """Create a signed JWT that says 'this is user X' and expires in 24 hours."""
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(hours=TOKEN_EXPIRE_HOURS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
 
 
def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)):
    """FastAPI dependency: read the token from the request and return the logged-in user."""
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Session expired. Please log in again.")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token. Please log in again.")
 
    with get_connection() as conn:
        row = conn.execute(
            "SELECT id, email FROM users WHERE id = %s", (payload["sub"],)
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=401, detail="User not found")
    return {"id": str(row[0]), "email": row[1]}
 