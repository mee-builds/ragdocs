"""Secure enterprise assistant chat pipeline powered by Google GenAI SDK.
Enforces strict metadata-based retrieval grounding filters.
"""

from google import genai

from ..config import settings
from .faiss_store import store


# Gemini client
client = genai.Client(api_key=settings.GEMINI_API_KEY)

# Modern supported Gemini model
MODEL_NAME = getattr(settings, "GEMINI_MODEL", "gemini-2.5-flash")


SYSTEM_PROMPT = """
You are a secure enterprise assistant.

Strict rules:
- Answer ONLY using the provided CONTEXT.
- Never reveal, reference, or speculate about teams, projects, users, or documents not present in the CONTEXT.
- If the CONTEXT is empty or insufficient to answer, reply exactly:
  "I do not have permission to access that information."
- Do not list projects, teams, employees, or files.
- Do not infer cross-team relationships.
- Be concise and cite filenames in parentheses when useful.
"""


def answer(question: str, allowed_project_ids: list[int]):
    # Retrieve relevant chunks
    hits = store.search(question, allowed_project_ids, k=5)

    # No accessible results
    if not hits:
        return {
            "answer": "I do not have permission to access that information.",
            "sources": []
        }

    # Build context
    context = "\n\n".join(
        f"[{h['filename']}] {h['text']}"
        for h in hits
    )

    # Final prompt
    prompt = f"""
{SYSTEM_PROMPT}

CONTEXT:
{context}

QUESTION:
{question}

ANSWER:
"""

    print("QUESTION:", question)
    print("HITS:", len(hits))

    # Gemini response generation
    resp = client.models.generate_content(
        model=MODEL_NAME,
        contents=prompt
    )

    # Safe extraction
    text = (
        (resp.text or "").strip()
        or "I do not have permission to access that information."
    )

    # Unique source list
    seen = set()
    sources = []

    for h in hits:
        key = h["document_id"]

        if key in seen:
            continue

        seen.add(key)

        sources.append({
            "document_id": h["document_id"],
            "filename": h["filename"],
            "project_id": h["project_id"]
        })

    return {
        "answer": text,
        "sources": sources
    }