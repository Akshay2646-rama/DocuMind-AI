import jwt
 
from services.auth import JWT_ALGORITHM, JWT_SECRET, create_token, hash_password, verify_password
 
 
def test_password_is_hashed_not_stored_as_plain_text():
    hashed = hash_password("mypassword123")
    assert hashed != "mypassword123"
    assert hashed.startswith("$2")  # bcrypt hashes start with $2a$/$2b$
 
 
def test_same_password_gives_different_hashes():
    # because bcrypt adds a random salt every time
    assert hash_password("samepass123") != hash_password("samepass123")
 
 
def test_verify_password():
    hashed = hash_password("correct-password")
    assert verify_password("correct-password", hashed)
    assert not verify_password("wrong-password", hashed)
 
 
def test_token_contains_user_id():
    token = create_token("user-123")
    payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    assert payload["sub"] == "user-123"
    assert "exp" in payload
 
 
def test_tampered_token_is_rejected():
    token = create_token("user-123")
    tampered = token[:-4] + ("AAAA" if not token.endswith("AAAA") else "BBBB")
    try:
        jwt.decode(tampered, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        assert False, "tampered token should not be accepted"
    except jwt.InvalidTokenError:
        pass
 