# Change log: redesign and deployment

Branch `redesign-and-deploy`. Existing features and the backend logic are unchanged; the 249 backend tests still pass.

## Name

The app is now called **InvoiceLens: AI invoice extraction, validation and search intelligence system**, shown in the header, page title, landing page, README and docs. Internal names (database, Celery app, repository URL) are unchanged.

## Frontend redesign

| File | What changed | Why |
| --- | --- | --- |
| `frontend/app/globals.css` | New design system: colour and spacing tokens, Inter font, sticky header, cards with soft shadows, pill badges with status dots, stat cards, segmented controls, nicer tables, inputs, buttons, issue cards, timeline and responsive rules for phones. All existing class names are kept. | The app looked like a bare prototype; recruiters see the UI first. |
| `frontend/app/layout.js` | Loads the Inter font, clearer page title and description, adds a footer naming the stack and the author. | Professional first impression and better link previews. |
| `frontend/components/Nav.js` | Header with a logo mark, "InvoiceLens" name, icon links and a GitHub link. | Branding and navigation. |
| `frontend/components/icons.js` (new) | A few inline SVG icons. | Icons without adding a package. |
| `frontend/app/page.js` (Upload) | A hero that explains the pipeline in four steps and shows the measured results (99.2% fields correct, 100% processed, 10/10 errors flagged); a nicer drop zone; **"Try a sample" buttons** that upload a digital PDF, a scanned photo, a PDF with a planted total error or an Excel invoice; the file name links to the document once uploaded. Upload logic is unchanged. | Visitors usually have no invoice at hand; the samples let them see the whole pipeline in one click. |
| `frontend/public/samples/` (new) | `inv_001.pdf`, `inv_004_scan.jpg`, `inv_009.pdf` (copied from `backend/eval_data`) and `invoice_sheet.xlsx` (one invoice laid out as a spreadsheet, built from the labelled `inv_002` by the new `backend/scripts/make_sample_sheet.py`). | Files for the sample buttons. |
| `frontend/app/documents/page.js` | Page header with a description, the four counters shown as stat cards, the table in a scrollable card. Same data, filters and actions. | Readability; the table no longer breaks the layout on small screens. |
| `frontend/app/documents/[id]/page.js` | Back link, status badges and the save message restyled. | Consistent look. |
| `frontend/app/search/page.js` | Page header, a large search box with an icon, the mode switch as a segmented control, labelled filter grid, results as cards. Same search logic. | Readability. |

## Bugs fixed

| File | What changed | Why |
| --- | --- | --- |
| `backend/Dockerfile` | Creates `/code/storage` and `/code/.cache` owned by `appuser`. | The image runs as `appuser`, but `/code` belongs to root, so outside the dev bind mount (any real deployment) uploads and the embedding model download failed with "permission denied". |
| `backend/.dockerignore` | Also ignores `storage/`, `.cache/` and `my_docs/`. | Local uploads, private test documents and the 70 MB model cache were being copied into the image. |

## Deployment

| File | What changed | Why |
| --- | --- | --- |
| `docker-compose.prod.yml` (new) | Production stack: no source mounts or `--reload`, migrations on start, data in named volumes, restart policies, Caddy for automatic HTTPS. | One command to run the whole system on a server. |
| `frontend/Dockerfile.prod`, `frontend/.dockerignore` (new) | Multi-stage build of the Next.js app, served with `next start` as a non-root user. | The dev setup runs `next dev`, which is slow and not meant for production. |
| `.env.example` | Adds `SITE_ADDRESS` (only used in production). | The public address Caddy serves. |
| `deploy/single/Dockerfile`, `deploy/single/start.sh` (new) | One image that runs Redis, the api, the worker and the web app together, with the database external. | For hosts that run a single container (Hugging Face Spaces); no card needed. |
| `deploy/huggingface/Dockerfile` (new) | The Space's Dockerfile: builds the single image straight from this GitHub repository. | The Space then needs only this file and three secrets. |
| `backend/app/search/embed.py`, `backend/app/core/config.py` | New `GeminiEmbedder`, chosen with `EMBEDDER=gemini` (default stays the local model). It asks the Gemini embedding API for vectors, shortens them to 384 numbers and normalises them, in batches of 100. | The local model needs about 250 MB per process, too much for a 512 MB free server. Same vector size, so the database schema is unchanged. |
| `backend/tests/test_gemini_embedder.py` (new) | Two tests with a stand-in client: vector length and normalisation, batching. | Covers the new code without network or key. |
| `backend/app/main.py` | New `GET /live` that answers without touching the database or Redis. | Host health checks and uptime pings would otherwise keep a serverless database awake around the clock. |
| `backend/app/db/models.py`, `backend/alembic/versions/7b1f3c2d9e10_document_files.py` (new) | New table `document_files` with a copy of each original upload (a separate table, so document lists never load file bytes). | Free hosts wipe their disk on every restart or deploy; without this the "Original" preview and "Open file" broke for older documents. |
| `backend/app/services/storage.py`, `backend/app/api/documents.py`, `backend/app/services/processing.py` | Upload also stores the bytes in the database, in the same transaction. Reading a file uses the disk copy when present, otherwise restores it from the database and writes it back to disk. | Same reason; the disk stays the fast path. |
| `backend/tests/api/test_file_restore.py` (new) | Test that a missing disk file is restored from the database. | Covers the new path. |
| `deploy/api-lite/Dockerfile`, `deploy/api-lite/start.sh` (new) | API, worker (solo pool) and Redis in one small container on `$PORT`; accepts a plain `postgresql://` URL. | Runs on a 512 MB free instance; peak measured at about 360 MB. |
| `frontend/lib/api.js` | The upload limit shown and enforced in the browser is 4 MB on Vercel (detected through Vercel's own `NEXT_PUBLIC_VERCEL_ENV`), 50 MB elsewhere. | Vercel rejects requests over 4.5 MB; the page said 50 MB, so a larger file would have failed with an unclear error. |
| `backend/scripts/requeue_pending.py` (new), `deploy/api-lite/start.sh` | On start, documents that were queued or half-processed are queued again (parsed text kept, so scans are not OCR'd twice). | In the one-container deploy Redis lives inside the container; a restart or redeploy emptied the queue and left such documents stuck on 'queued' or 'extracting'. Found on the live site. |
| `README.md` | Added the live demo link (https://invoice-lens-beta.vercel.app) under the title. | So visitors can try it straight from GitHub. |
| `render.yaml` (new) | Render Blueprint for the API service. | One-click setup on Render. |
| `frontend/app/api/[...path]/route.js` | `maxDuration = 60`. | On Vercel, waits for a sleeping free API to wake up instead of timing out after 10 s. |
| `DEPLOYMENT.md` (new) | Step-by-step guide for an Oracle Cloud Always Free VM. | The stack needs about 1.2 GB of memory, more than free 512 MB hosts offer. |
| `README.md` | Deployment section points to `DEPLOYMENT.md`. | Replaces the old "plan" paragraph. |

## Checked

- Backend test suite: all 249 tests pass.
- `next build` succeeds.
- The production stack (`docker-compose.prod.yml`) started from scratch: migrations ran, a sample invoice went through upload, OCR/parse, Gemini extraction and validation, and the planted total error was flagged.
- The single-container image ran against a separate database: migrations ran and a scanned sample went through OCR, extraction and validation.
- The small API image ran with a hard 512 MB memory limit: a scan, a PDF and a spreadsheet were processed (the planted total error flagged), semantic search worked through Gemini embeddings, peak memory about 360 MB, no out-of-memory kill.
- Original files: uploaded a file, deleted its disk copy, and the file endpoint still returned identical bytes from the database copy.
- Every page checked in the browser: Upload, Documents, document review, Search.
