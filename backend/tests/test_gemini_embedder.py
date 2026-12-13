"""GeminiEmbedder with a stand-in client: no network, no key."""
import math
from types import SimpleNamespace

from app.search.embed import DIM, GeminiEmbedder


class StubModels:
    def __init__(self):
        self.calls = []

    def embed_content(self, model, contents, config):
        self.calls.append((model, list(contents), config.output_dimensionality))
        # longer than DIM on purpose, so the code has to shorten it
        return SimpleNamespace(embeddings=[SimpleNamespace(values=[3.0, 4.0] + [0.0] * (DIM + 10)) for _ in contents])


def make(stub):
    return GeminiEmbedder('unused', 'gemini-embedding-001', client=SimpleNamespace(models=stub))


def test_vectors_are_shortened_and_normalised():
    stub = StubModels()
    vectors = make(stub).embed(['invoice one', 'invoice two'])
    assert len(vectors) == 2
    assert all(len(v) == DIM for v in vectors)
    assert math.isclose(sum(x * x for x in vectors[0]), 1.0)
    assert math.isclose(vectors[0][0], 0.6) and math.isclose(vectors[0][1], 0.8)
    assert stub.calls[0][2] == DIM


def test_large_inputs_are_sent_in_batches():
    stub = StubModels()
    make(stub).embed([f'text {i}' for i in range(250)])
    assert [len(c[1]) for c in stub.calls] == [100, 100, 50]
