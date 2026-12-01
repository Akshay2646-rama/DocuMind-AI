import os
import time
 
from dotenv import load_dotenv
from google import genai
from google.genai import errors
 
load_dotenv()
 
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
 
# Main model first, then backups to try if it is busy
MODELS = [
    os.getenv("GEMINI_MODEL", "gemini-4-hydrogen"),
    "gemini-4-neon",
    "gemini-4-carbon",
]
 
# Error codes that mean "busy, try again", not "your request is wrong"
RETRYABLE_CODES = {429, 500, 503}
 
 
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
    """Send the prompt to Gemini, retrying and switching models if busy."""
    prompt = build_prompt(question, chunks)
    last_error = None
 
    for model in MODELS:
        for attempt in range(2):
            try:
                response = client.models.generate_content(model=model, contents=prompt)
                return response.text
            except errors.APIError as error:
                last_error = error
                if error.code == 404:
                    break  # this model doesn't exist for us, try the next one
                if error.code not in RETRYABLE_CODES:
                    raise
                print(f"{model} busy (code {error.code}), attempt {attempt + 1}")
                time.sleep(2 * (attempt + 1))
 
    raise last_error
 