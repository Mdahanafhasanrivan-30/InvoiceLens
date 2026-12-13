#!/bin/bash
# Starts Redis, the worker and the api. If the api or the worker stops, the container
# exits so the host restarts it.
set -e

: "${DATABASE_URL:?Set DATABASE_URL (PostgreSQL with pgvector, e.g. Neon)}"
: "${API_KEY:?Set API_KEY (the same value the web app uses)}"

# Hosts such as Neon hand out postgresql://...; SQLAlchemy needs the psycopg driver named.
case "$DATABASE_URL" in
  postgresql://*) export DATABASE_URL="postgresql+psycopg://${DATABASE_URL#postgresql://}" ;;
  postgres://*)   export DATABASE_URL="postgresql+psycopg://${DATABASE_URL#postgres://}" ;;
esac

redis-server --daemonize yes --save '' --appendonly no --dir /tmp --maxmemory 32mb

cd /code
alembic upgrade head
# The queue lives in this container's Redis, so a restart emptied it: queue again what was waiting.
python -m scripts.requeue_pending

celery -A app.workers.celery_app worker --loglevel=info --pool=solo --concurrency=1 &
uvicorn app.main:app --host 0.0.0.0 --port "$PORT" --proxy-headers --forwarded-allow-ips='*' &

wait -n
exit 1
