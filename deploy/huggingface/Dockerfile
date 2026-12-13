# Hugging Face Space: builds CareGuide DocIntel from its GitHub repository.
# Secrets to set in the Space settings: DATABASE_URL, API_KEY, GEMINI_API_KEY.
FROM alpine/git AS src
ARG BRANCH=main
RUN git clone --depth 1 --branch ${BRANCH} https://github.com/Mdahanafhasanrivan-30/careguide-docintel.git /src

FROM node:22-bookworm-slim AS web
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=src /src/frontend/package.json /src/frontend/package-lock.json ./
RUN npm ci
COPY --from=src /src/frontend/ ./
RUN npm run build && npm prune --omit=dev

FROM python:3.12-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 NEXT_TELEMETRY_DISABLED=1 NODE_ENV=production \
    REDIS_URL=redis://127.0.0.1:6379/0 API_URL=http://127.0.0.1:8000 PORT=7860
RUN apt-get update \
 && apt-get install -y --no-install-recommends tesseract-ocr libmagic1 redis-server \
 && rm -rf /var/lib/apt/lists/*
COPY --from=web /usr/local/bin/node /usr/local/bin/node

WORKDIR /code
COPY --from=src /src/backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY --from=src /src/backend/ ./
COPY --from=web /app /web
COPY --from=src /src/deploy/single/start.sh /start.sh

RUN useradd --create-home --uid 1000 appuser \
 && mkdir -p /code/storage /code/.cache \
 && chown -R appuser:appuser /code/storage /code/.cache \
 && chmod +x /start.sh
USER appuser
EXPOSE 7860
CMD ["/start.sh"]
