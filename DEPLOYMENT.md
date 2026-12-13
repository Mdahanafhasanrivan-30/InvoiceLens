# Deploying CareGuide DocIntel

Two ways, both free: **Option A** runs the full stack on your own Oracle Cloud VM (most reliable, needs a card for identity checks). **Option B** runs everything in one container on Hugging Face Spaces with the database on Neon (no card).

# Option A: Oracle Cloud Always Free VM

The whole stack (PostgreSQL with pgvector, Redis, FastAPI, the Celery worker, the Next.js app and Caddy for HTTPS) runs on one server with `docker-compose.prod.yml`. It needs about 1.2 GB of memory once the OCR and embedding models are loaded, so a free tier with 512 MB (Render, Koyeb) is too small.

The recommended free host is an **Oracle Cloud Always Free** Ampere (ARM) VM: up to 4 CPUs and 24 GB of memory, no sleeping and no time limit. Sign-up asks for a card to verify identity; Always Free resources are not charged.

## 1. Create the server

1. Sign up at https://www.oracle.com/cloud/free/ and pick a home region close to your users (it cannot be changed later).
2. **Compute > Instances > Create instance**
   - Image: **Ubuntu 24.04** (Canonical).
   - Shape: **Ampere > VM.Standard.A1.Flex**, 2 OCPU and 12 GB memory (inside the free allowance).
   - Networking: keep "Assign a public IPv4 address" on.
   - SSH keys: download the generated private key.
   - If the region says "out of capacity", try another availability domain or retry later.
3. Open ports 80 and 443: **Networking > Virtual cloud networks > your VCN > Security lists > Default > Add ingress rules**, source `0.0.0.0/0`, TCP, destination ports `80,443`.

## 2. Install Docker and start the app

Connect with `ssh -i <key> ubuntu@<public-ip>`, then:

```bash
# Ubuntu's own firewall also blocks 80/443 on Oracle images
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo apt-get update && sudo apt-get install -y iptables-persistent docker.io docker-compose-v2 git
sudo netfilter-persistent save
sudo usermod -aG docker $USER && newgrp docker

git clone https://github.com/Mdahanafhasanrivan-30/careguide-docintel.git
cd careguide-docintel
cp .env.example .env
nano .env
```

In `.env` set:

| Variable | Value |
| --- | --- |
| `POSTGRES_PASSWORD` | a long random password, and the same one inside `DATABASE_URL` |
| `API_KEY` | a long random string (`openssl rand -hex 32`) |
| `GEMINI_API_KEY` | your key from Google AI Studio |
| `SITE_ADDRESS` | `<public-ip-with-dashes>.sslip.io`, for example `203-0-113-10.sslip.io`, or your own domain |

Then:

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

The first build takes several minutes. Caddy gets an HTTPS certificate automatically; the app is then at `https://<SITE_ADDRESS>`. Every container restarts by itself after a crash or a reboot.

## 3. Updating

```bash
git pull
docker compose -f docker-compose.prod.yml up -d --build
```

Database migrations run automatically when the api container starts.

## Notes

- **Public demo and the Gemini key.** Anyone who can open the site can upload files, and each upload uses your Gemini quota. Use a key from a Google project without billing enabled, so the free-tier limits apply and nothing can be charged.
- **Data** lives in Docker volumes (`pgdata`, `storage`) on the server and survives restarts and updates.
- **Logs:** `docker compose -f docker-compose.prod.yml logs -f api worker`.

# Option B: Hugging Face Spaces + Neon (no card)

`deploy/single/Dockerfile` packs Redis, the api, the worker and the web app into one image that listens on port 7860. The database is external.

1. **Database:** create a project on https://neon.com (region close to you). Click **Connect**, turn **Connection pooling off**, and copy the connection string. Change its start from `postgresql://` to `postgresql+psycopg://`. pgvector is created automatically by the migrations.
2. **Space:** on https://huggingface.co create a **New Space**, SDK **Docker**, hardware **CPU basic**.
3. In the Space, add the file `deploy/huggingface/Dockerfile` from this repository as `Dockerfile` (Files > Add file > Create new file). It builds the app straight from GitHub.
4. In the Space **Settings > Variables and secrets**, add three **secrets**: `DATABASE_URL` (the Neon string from step 1), `API_KEY` (a long random string) and `GEMINI_API_KEY`.
5. The Space builds and starts (about 10 minutes the first time). The app is at `https://<user>-<space>.hf.space`.

Notes: a free Space sleeps after 48 hours without visitors (a free uptime monitor pinging it every few hours prevents this). Uploaded original files live on the container disk and are lost when the Space restarts; extracted data, history and search stay in Neon. To pick up new commits, use **Settings > Factory rebuild**.
