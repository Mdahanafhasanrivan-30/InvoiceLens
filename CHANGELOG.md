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
| `frontend/app/page.js` (Upload) | A hero that explains the pipeline in four steps and shows the measured results (99.2% fields correct, 100% processed, 10/10 errors flagged); a nicer drop zone; **"Try a sample" buttons** that upload a digital PDF, a scanned photo, a PDF with a planted total error or an Excel sheet; the file name links to the document once uploaded. Upload logic is unchanged. | Visitors usually have no invoice at hand; the samples let them see the whole pipeline in one click. |
| `frontend/public/samples/` (new) | `inv_001.pdf`, `inv_004_scan.jpg`, `inv_009.pdf` (copied from `backend/eval_data`) and `sample.xlsx` (from `backend/tests/fixtures`). | Files for the sample buttons. |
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
| `DEPLOYMENT.md` (new) | Step-by-step guide for an Oracle Cloud Always Free VM. | The stack needs about 1.2 GB of memory, more than free 512 MB hosts offer. |
| `README.md` | Deployment section points to `DEPLOYMENT.md`. | Replaces the old "plan" paragraph. |

## Checked

- Backend test suite: all 249 tests pass.
- `next build` succeeds.
- The production stack (`docker-compose.prod.yml`) started from scratch: migrations ran, a sample invoice went through upload, OCR/parse, Gemini extraction and validation, and the planted total error was flagged.
- The single-container image ran against a separate database: migrations ran and a scanned sample went through OCR, extraction and validation.
- Every page checked in the browser: Upload, Documents, document review, Search.
