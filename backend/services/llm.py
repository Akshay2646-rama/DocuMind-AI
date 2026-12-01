import os

from dotenv import load_dotenv
from google import genai

load_dotenv()

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")


def build_prompt(question, chunks):
    """Combine the retrieved chunks and the question into one prompt."""
    context = "\n\n---\n\n".join(
        f"[Page {chunk['page']}]\n{chunk['text']}" for chunk in chunks
    )
    return f"""You are DocuMind, a helpful study assistant.
Answer the question using ONLY the context below, which comes from the user's document.

Rules:
- If the answer is not in the context, say: "I couldn't find this in the document."
- After each fact, mention the page it came from, like (Page 12).
- Explain clearly and simply, like a good teacher.

Context:
{context}

Question: {question}

Answer:"""


def generate_answer(question, chunks):
    """Send the prompt to Gemini and return its answer text."""
    prompt = build_prompt(question, chunks)
    response = client.models.generate_content(model=MODEL, contents=prompt)
    return response.text