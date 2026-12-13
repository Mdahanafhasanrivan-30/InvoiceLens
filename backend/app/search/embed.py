"""Text -> vectors. The real model in the app, a fake one in tests (no download, no network)."""
import hashlib
import math
import re
from functools import lru_cache
from typing import Protocol

DIM = 384                              # bge-small-en-v1.5 makes 384 numbers per text
MODEL_NAME = 'BAAI/bge-small-en-v1.5'


class Embedder(Protocol):
    def embed(self, texts: list[str]) -> list[list[float]]: ...


class FastEmbedder:
    """Runs the model locally on the CPU (ONNX). Downloaded once (~70 MB) into cache_dir."""

    def __init__(self, cache_dir: str):
        from fastembed import TextEmbedding   # heavy import only when really used
        self._model = TextEmbedding(model_name=MODEL_NAME, cache_dir=cache_dir)

    def embed(self, texts: list[str]) -> list[list[float]]:
        return [vector.tolist() for vector in self._model.embed(texts)]


class GeminiEmbedder:
    """Uses the Gemini embedding API instead of a local model, for small servers where the
    local model does not fit in memory. Vectors are shortened to DIM numbers (the model is
    trained so that its first numbers carry the most meaning) and normalised again."""

    BATCH = 100

    def __init__(self, api_key: str, model: str, client=None):
        if client is None:
            from google import genai   # imported here so tests never need the SDK or a key
            client = genai.Client(api_key=api_key)
        self._client = client
        self._model = model

    def embed(self, texts: list[str]) -> list[list[float]]:
        from google.genai import types
        config = types.EmbedContentConfig(output_dimensionality=DIM, task_type='SEMANTIC_SIMILARITY')
        vectors = []
        for start in range(0, len(texts), self.BATCH):
            result = self._client.models.embed_content(
                model=self._model, contents=texts[start:start + self.BATCH], config=config)
            for item in result.embeddings:
                v = list(item.values)[:DIM]
                norm = math.sqrt(sum(x * x for x in v)) or 1.0
                vectors.append([x / norm for x in v])
        return vectors


class FakeEmbedder:
    """For tests: each word goes into one of DIM buckets. Texts that share words get
    similar vectors, which is enough to test the search code. Same input, same output."""

    def embed(self, texts: list[str]) -> list[list[float]]:
        vectors = []
        for text in texts:
            v = [0.0] * DIM
            for word in re.findall(r'[a-z0-9]+', text.lower()):
                v[int(hashlib.md5(word.encode()).hexdigest(), 16) % DIM] += 1.0
            norm = math.sqrt(sum(x * x for x in v)) or 1.0
            vectors.append([x / norm for x in v])
        return vectors


@lru_cache(maxsize=1)
def get_embedder() -> Embedder:
    """One model per process, loaded on first use (a worker or API process loads it once)."""
    from app.core.config import settings
    if settings.embedder == 'gemini':
        return GeminiEmbedder(settings.gemini_api_key, settings.embed_model)
    return FastEmbedder(settings.embed_cache_dir)