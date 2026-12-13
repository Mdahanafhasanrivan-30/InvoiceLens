"""Queue again every document that is waiting or was half-processed when the server stopped.

For the one-container deploy (deploy/api-lite): Redis lives inside the container, so a
restart or redeploy empties the job queue, and a document caught mid-pipeline would stay
'queued' or 'extracting' forever. start.sh runs this once, before the worker starts, so no
job can be running at that moment. Parsed text is kept, so a scan is not OCR'd twice.

Run inside Docker:  dcrun python -m scripts.requeue_pending
"""
from sqlalchemy import select

from app.db.models import IN_PROGRESS, Document
from app.db.session import SessionLocal
from app.services.records import add_event
from app.workers.tasks import process_document_task


def main() -> int:
    with SessionLocal() as db:
        docs = db.scalars(select(Document).where(Document.status.in_(('queued',) + IN_PROGRESS))).all()
        for doc in docs:
            if doc.status != 'queued':
                add_event(db, doc.id, 'reprocess', 'ok', f'was {doc.status} when the server restarted')
                doc.status = 'queued'
        db.commit()
        for doc in docs:
            process_document_task.delay(str(doc.id))
    print(f'requeued {len(docs)} document(s)')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
