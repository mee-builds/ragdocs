"""Single global FAISS index with metadata-based filtering.
Persisted to ./faiss_index/. Embeddings come from Google GenAI SDK.
"""

import os
import pickle
import threading
import numpy as np
import faiss

from google import genai
from ..config import settings

INDEX_DIR = "faiss_index"
INDEX_PATH = os.path.join(INDEX_DIR, "index.faiss")
META_PATH = os.path.join(INDEX_DIR, "meta.pkl")

EMBED_MODEL = "gemini-embedding-001"

_lock = threading.Lock()

# Gemini client
client = genai.Client(api_key=settings.GEMINI_API_KEY)


def _new_index(dim: int):
    return faiss.IndexFlatIP(dim)


class FaissStore:
    def __init__(self):
        os.makedirs(INDEX_DIR, exist_ok=True)

        if os.path.exists(INDEX_PATH) and os.path.exists(META_PATH):
            self.index = faiss.read_index(INDEX_PATH)

            with open(META_PATH, "rb") as f:
                self.meta = pickle.load(f)

        else:
            self.index = None
            self.meta = []

    def _persist(self):
        if self.index is not None:
            faiss.write_index(self.index, INDEX_PATH)

        with open(META_PATH, "wb") as f:
            pickle.dump(self.meta, f)

    def embed(self, texts: list[str]) -> np.ndarray:
        vecs = []

        print("Embedding started")
        print("Texts:", len(texts))

        for t in texts:
            r = client.models.embed_content(
                model=EMBED_MODEL,
                contents=t,
                config={
                    "task_type": "RETRIEVAL_DOCUMENT"
                }
            )

            print("Embedding response received")

            # Handle SDK response variations
            if hasattr(r, "embeddings"):
                vec = r.embeddings[0].values
            else:
                vec = r.embedding.values

            vecs.append(vec)

        arr = np.array(vecs, dtype="float32")

        print("Embedding dimension:", arr.shape)

        faiss.normalize_L2(arr)

        return arr

    def embed_query(self, text: str) -> np.ndarray:
        r = client.models.embed_content(
            model=EMBED_MODEL,
            contents=text,
            config={
                "task_type": "RETRIEVAL_QUERY"
            }
        )

        if hasattr(r, "embeddings"):
            values = r.embeddings[0].values
        else:
            values = r.embedding.values

        arr = np.array([values], dtype="float32")

        faiss.normalize_L2(arr)

        return arr

    def add(self, texts: list[str], metadatas: list[dict]):
        with _lock:
            vecs = self.embed(texts)

            # Dynamically create FAISS index
            if self.index is None:
                dim = vecs.shape[1]

                print("Creating FAISS index with dimension:", dim)

                self.index = _new_index(dim)

            self.index.add(vecs)

            self.meta.extend(metadatas)

            self._persist()

            print("Vectors added to FAISS")

    def search(self, query: str, allowed_project_ids: list[int], k: int = 5):
        if (
            not allowed_project_ids
            or self.index is None
            or self.index.ntotal == 0
        ):
            return []

        allowed = set(allowed_project_ids)

        q = self.embed_query(query)

        n = min(self.index.ntotal, max(k * 10, 50))

        D, I = self.index.search(q, n)

        results = []

        for score, idx in zip(D[0], I[0]):
            if idx < 0 or idx >= len(self.meta):
                continue

            m = self.meta[idx]

            if m["project_id"] not in allowed:
                continue

            results.append({
                **m,
                "score": float(score)
            })

            if len(results) >= k:
                break

        return results

    def delete_document(self, document_id: int):
        with _lock:
            keep_idx = [
                i for i, m in enumerate(self.meta)
                if m["document_id"] != document_id
            ]

            if len(keep_idx) == len(self.meta):
                return

            if not keep_idx:
                self.index = None
                self.meta = []

            else:
                vecs = np.vstack([
                    self.index.reconstruct(i)
                    for i in keep_idx
                ]).astype("float32")

                dim = vecs.shape[1]

                self.index = _new_index(dim)

                self.index.add(vecs)

                self.meta = [self.meta[i] for i in keep_idx]

            self._persist()


store = FaissStore()