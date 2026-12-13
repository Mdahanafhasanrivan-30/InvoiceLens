#!/bin/bash
# Starts every process of the single-container image. If one of them stops,
# the container exits so the host restarts it.
set -e

: "${DATABASE_URL:?Set DATABASE_URL (PostgreSQL with pgvector, e.g. Neon)}"
: "${API_KEY:?Set API_KEY (any long random string)}"

redis-server --daemonize yes --save '' --appendonly no --dir /tmp

cd /code
alembic upgrade head

uvicorn app.main:app --host 127.0.0.1 --port 8000 &
celery -A app.workers.celery_app worker --loglevel=info --concurrency=1 &
node /web/node_modules/next/dist/bin/next start /web --hostname 0.0.0.0 --port "$PORT" &

wait -n
exit 1
