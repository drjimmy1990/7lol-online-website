# 7lol.online («حلول أونلاين») — Production VPS + aaPanel Docker Deployment Guide

**Repository:** `https://github.com/drjimmy1990/7lol-online-website.git` (Branch: `main`)  
**VPS Directory:** `/www/wwwroot/7lol-online-website`  
**Docker Binding:** `127.0.0.1:3070 -> Container 3000` (Isolated behind aaPanel Nginx)  
**Persistent Storage:** `/www/wwwroot/7lol-online-website/.pgdata` (PostgreSQL 16), `/www/wwwroot/7lol-online-website/public/uploads` (WebP media), and `/www/wwwroot/7lol-online-website/.data`

---

## 1. Fresh Installation on Ubuntu VPS + aaPanel

Open **aaPanel → Terminal** (or SSH as `root`) and run:

```bash
# 1. Confirm Docker & Docker Compose v2
docker --version && docker compose version

# 2. Clone repository into /www/wwwroot/7lol-online-website
mkdir -p /www/wwwroot
cd /www/wwwroot
git clone -b main https://github.com/drjimmy1990/7lol-online-website.git 7lol-online-website
cd /www/wwwroot/7lol-online-website

# 3. Generate production secrets & configure .env
openssl rand -hex 32   # SESSION_SECRET
openssl rand -hex 32   # ADMIN_API_KEY
openssl rand -hex 24   # POSTGRES_PASSWORD

cp .env.example .env
nano .env
```

---

## 2. Production `.env` Settings

Edit `/www/wwwroot/7lol-online-website/.env`:

```env
APP_PORT=3070
NEXT_PUBLIC_SITE_URL=https://7lol.online
NEXT_PUBLIC_CONTACT_EMAIL=hello@7lol.online
NEXT_PUBLIC_WHATSAPP_PHONE=201XXXXXXXXX
NEXT_PUBLIC_SOCIAL_FACEBOOK=
NEXT_PUBLIC_SOCIAL_YOUTUBE=
NEXT_PUBLIC_SOCIAL_INSTAGRAM=
NEXT_PUBLIC_SOCIAL_GITHUB=
NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=
NEXT_PUBLIC_GTM_ID=

POSTGRES_USER=sevenlol
POSTGRES_PASSWORD=CHANGE_THIS_STRONG_PG_PASSWORD
POSTGRES_DB=sevenlol_cms

ADMIN_PASSWORD=CHANGE_THIS_STRONG_ADMIN_PASSWORD
SESSION_SECRET=CHANGE_THIS_64_CHAR_HEX_SECRET
ADMIN_API_KEY=CHANGE_THIS_64_CHAR_HEX_API_KEY
COOKIE_SECURE=true

# Optional n8n webhooks (leads, and chat questions; the ask URL falls back to the lead URL)
N8N_LEAD_WEBHOOK_URL=
N8N_ASK_WEBHOOK_URL=
N8N_WEBHOOK_SECRET=
```

---

## 3. Build & Start the Production Stack (Single Command)

PostgreSQL 16 schema tables and the 6 bilingual guides + 6 solutions are **auto-bootstrapped on first start** — no manual `db:push` or `db:seed` required!

```bash
cd /www/wwwroot/7lol-online-website
docker compose up -d --build

# Check containers & health endpoint
docker compose ps
curl -s http://127.0.0.1:3070/api/health
```

Expected health JSON output:
```json
{"status":"ok","service":"7lol-online-web","storageDriver":"postgresql","database":{"configured":true,"ok":true,"latencyMs":2}}
```

---

## 4. aaPanel Nginx Reverse Proxy & Let's Encrypt SSL

1. In **aaPanel → Website → PHP Project → Add site**:
   - **Domain:** `7lol.online` and `www.7lol.online`
   - **PHP Version:** `Pure Static` · **Database:** `Not created`
2. Open site settings → **SSL → Let's Encrypt**, apply certificate for both `7lol.online` and `www.7lol.online`, and toggle **Force HTTPS** ON.
3. Open site settings → **Redirect → Add Redirect** *(SEO canonicalization)*:
   - **Domain:** `www.7lol.online` → **301** → `https://7lol.online` (**Keep URI parameter** checked).
4. Open site settings → **Reverse proxy → Add reverse proxy**:
   - **Proxy name:** `7lol-docker`
   - **Target URL:** `http://127.0.0.1:3070`
   - **Sent Domain:** `$host`
   - **Cache:** `OFF`
5. Open the reverse proxy **Config** tab and replace its contents with [`nginx/aapanel-reverse-proxy.conf`](./nginx/aapanel-reverse-proxy.conf) (sets 1-year immutable cache for `/_next/static/`, `/api/uploads/`, `/media/`, `client_max_body_size 15M;`, and `X-Forwarded-Proto $scheme` for `/admin` cookies).
6. Verify live HTTPS & SEO:
   ```bash
   curl -fsS https://7lol.online/api/health
   curl -fsS https://7lol.online/robots.txt
   curl -fsS https://7lol.online/sitemap.xml | head -n 20
   ```

---

## 5. Day-to-Day Server Updates & Operations

### Deploy Latest GitHub Updates (Copy & Paste)
```bash
cd /www/wwwroot/7lol-online-website
git pull origin main
docker compose up -d --build
rm -rf /www/server/nginx/proxy_cache_dir/*
curl -s http://127.0.0.1:3070/api/health
```

### Live Container Logs
```bash
cd /www/wwwroot/7lol-online-website
docker compose logs -f --tail=100 7lol-web
```

### Backup PostgreSQL + Uploaded WebP Media + `.env`
```bash
chmod +x /www/wwwroot/7lol-online-website/scripts/backup-db.sh
/www/wwwroot/7lol-online-website/scripts/backup-db.sh
```

Or quick one-liner backup:
```bash
tar -czf /root/7lol-backup-$(date +%F).tar.gz -C /www/wwwroot/7lol-online-website public/uploads .data .env
docker exec 7lol-postgres pg_dump -U sevenlol sevenlol_cms | gzip > /root/7lol-db-$(date +%F).sql.gz
```

---

## 6. REST API Automation Reference (`x-api-key` / `Authorization: Bearer`)

Every `/api/admin/*` route accepts `x-api-key: <ADMIN_API_KEY>` (or `Authorization: Bearer <ADMIN_API_KEY>`), works with **UUID or `slug`**, and automatically revalidates `/`, `/en`, `/guides`, `/en/guides`, `/solutions`, `/en/solutions`, `/sitemap.xml`, and `/feed.xml`.

```bash
# 1. Upload an image (auto-optimized to WebP)
curl -X POST https://7lol.online/api/admin/media \
  -H "x-api-key: $ADMIN_API_KEY" \
  -F "file=@./diagram.png" \
  -F "altAr=مخطط معمارية النظام" \
  -F "altEn=System architecture diagram"

# 2. Idempotent Create-or-Update Post by slug (PUT — best for n8n)
curl -X PUT https://7lol.online/api/admin/posts \
  -H "Content-Type: application/json" \
  -H "x-api-key: $ADMIN_API_KEY" \
  -d '{
    "slug": "whatsapp-ai-order-automation",
    "category": "ai-bots",
    "track": "business",
    "titleAr": "أتمتة طلبات واتساب بالذكاء الاصطناعي",
    "titleEn": "Automating WhatsApp Orders With AI",
    "descriptionAr": "شرح عملي خطوة بخطوة لربط بوت واتساب بالسيستم.",
    "descriptionEn": "Step-by-step production blueprint for WhatsApp AI ordering.",
    "bodyAr": "## الخطوات\n\n![المعمارية](/api/uploads/2026/11/diagram-a1b2c3d4.webp)",
    "bodyEn": "## Architecture\n\n![Diagram](/api/uploads/2026/11/diagram-a1b2c3d4.webp)",
    "coverImageUrl": "/api/uploads/2026/11/diagram-a1b2c3d4.webp",
    "status": "published"
  }'

# 3. Partial Update an existing Post by slug (PATCH)
curl -X PATCH https://7lol.online/api/admin/posts/whatsapp-ai-order-automation \
  -H "Content-Type: application/json" \
  -H "x-api-key: $ADMIN_API_KEY" \
  -d '{"coverImageUrl": "/api/uploads/2026/11/new-cover.webp", "status": "published"}'

# 4. Delete a Post by slug (DELETE)
curl -X DELETE https://7lol.online/api/admin/posts/whatsapp-ai-order-automation \
  -H "x-api-key: $ADMIN_API_KEY"
```
