# All of CareGuide DocIntel in one container, for hosts that run a single image
# (Hugging Face Spaces, or any Docker host): Redis, the FastAPI api, the Celery worker
# and the Next.js web app. PostgreSQL with pgvector is external (for example Neon),
# given as DATABASE_URL. The web app listens on $PORT (default 7860).
#
# Build from the repository root:  docker build -f deploy/single/Dockerfile .

FROM node:22-bookworm-slim AS web
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build && npm prune --omit=dev

FROM python:3.12-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 NEXT_TELEMETRY_DISABLED=1 NODE_ENV=production \
    REDIS_URL=redis://127.0.0.1:6379/0 API_URL=http://127.0.0.1:8000 PORT=7860
RUN apt-get update \
 && apt-get install -y --no-install-recommends tesseract-ocr libmagic1 redis-server \
 && rm -rf /var/lib/apt/lists/*
COPY --from=web /usr/local/bin/node /usr/local/bin/node

WORKDIR /code
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ ./
COPY --from=web /app /web
COPY deploy/single/start.sh /start.sh

# Hugging Face runs the container as user id 1000
RUN useradd --create-home --uid 1000 appuser \
 && mkdir -p /code/storage /code/.cache \
 && chown -R appuser:appuser /code/storage /code/.cache \
 && chmod +x /start.sh
USER appuser
EXPOSE 7860
CMD ["/start.sh"]
