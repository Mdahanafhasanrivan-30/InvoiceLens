# Small-server image (fits a 512 MB free instance, for example on Render): Redis, the
# FastAPI api and the Celery worker in one container. Embeddings come from the Gemini API
# (EMBEDDER=gemini) instead of a local model, and the web app runs elsewhere (for example
# on Vercel) with API_URL pointing here. The database is external (for example Neon).
#
# Build from the repository root:  docker build -f deploy/api-lite/Dockerfile .
FROM python:3.12-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 MALLOC_ARENA_MAX=2 \
    REDIS_URL=redis://127.0.0.1:6379/0 EMBEDDER=gemini PORT=10000
RUN apt-get update \
 && apt-get install -y --no-install-recommends tesseract-ocr libmagic1 redis-server \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /code
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ ./
COPY deploy/api-lite/start.sh /start.sh

RUN useradd --create-home --uid 1000 appuser \
 && mkdir -p /code/storage /code/.cache \
 && chown -R appuser:appuser /code/storage /code/.cache \
 && chmod +x /start.sh
USER appuser
EXPOSE 10000
CMD ["/start.sh"]
