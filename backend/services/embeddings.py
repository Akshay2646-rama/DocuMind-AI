from sentence_transformers import SentenceTransformer

MODEL_NAME = "all-MiniLM-L6-v2"

# Load the model once when the server starts (slow), not on every request
model = SentenceTransformer(MODEL_NAME)


def embed_texts(texts):
    """Convert a list of texts into a list of 384-number vectors."""
    vectors = model.encode(
        texts,
        batch_size=32,
        normalize_embeddings=True,
    )
    return vectors.tolist()