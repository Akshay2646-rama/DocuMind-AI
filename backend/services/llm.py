import os
import time
 
from dotenv import load_dotenv
from google import genai
from google.genai import errors
from groq import Groq
 
load_dotenv()
 
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
 
# Backup AI provider, used when Gemini fails
groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
 
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-4-hydrogen")
 
# "Circuit breaker": after Gemini fails, skip it for 5 minutes and go straight to Groq
GEMINI_COOLDOWN_SECONDS = 300
gemini_down_until = 0
 
 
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
- Keep it short: at most 150 words, unless the user asks for more detail.
 
Context:
{context}
 
Question: {question}
 
Answer:"""
 
 
def generate_answer(question, chunks):
    """Non-streaming version (used by POST /chat): collect all pieces into one string."""
    return "".join(generate_answer_stream(question, chunks))
 
 
def generate_text(prompt):
    """Send any prompt (e.g. the quiz prompt) and return the full reply as one string."""
    return "".join(stream_with_fallback(prompt))
 
 
def groq_stream(prompt):
    """Ask Groq (backup provider) and yield the answer piece by piece."""
    options = {}
    if GROQ_MODEL.startswith("openai/gpt-oss"):
        options["reasoning_effort"] = "low"  # think less, answer faster
 
    stream = groq_client.chat.completions.create(
        model=GROQ_MODEL,
        messages=[{"role": "user", "content": prompt}],
        stream=True,
        **options,
    )
    for chunk in stream:
        text = chunk.choices[0].delta.content
        if text:
            yield text
 
 
def generate_answer_stream(question, chunks):
    """Build the chat prompt and stream the answer."""
    prompt = build_prompt(question, chunks)
    yield from stream_with_fallback(prompt)
 
 
def stream_with_fallback(prompt):
    """Try Gemini once; if it fails (or failed recently), use Groq right away."""
    global gemini_down_until
 
    if time.time() >= gemini_down_until:
        started = False
        try:
            stream = client.models.generate_content_stream(model=GEMINI_MODEL, contents=prompt)
            for chunk in stream:
                if chunk.text:
                    started = True
                    yield chunk.text
            return
        except errors.APIError as error:
            if started:
                raise  # we already sent half an answer, can't switch now
            print(f"Gemini failed (code {error.code}), skipping it for 5 minutes")
            gemini_down_until = time.time() + GEMINI_COOLDOWN_SECONDS
    else:
        print("Gemini failed recently, going straight to Groq")
 
    print(f"Using Groq ({GROQ_MODEL})")
    yield from groq_stream(prompt)
 