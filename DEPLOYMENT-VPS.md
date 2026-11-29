# 7lol.online — VPS Production Deployment & API Automation Guide

Repository: `https://github.com/drjimmy1990/7lol-online-website.git` (branch: `main`)

Choose your VPS stack:
- **Option 1 (Primary — aaPanel + Docker):** Docker runs PostgreSQL 16 + Next.js standalone on `127.0.0.1:3070` (never touches ports `80`/`443`), while **aaPanel Nginx** handles Reverse Proxy, Let's Encrypt SSL, Force HTTPS, and `www` → root redirect.
- **Option 2 (Standalone Docker + Caddy):** Self-contained Docker stack when no aaPanel/Nginx is installed on ports `80`/`443`.
- **Option 3 (Bare-Metal PM2):** Direct Node 24 + PM2 deployment.

---

## Option 1 — aaPanel + Docker Deployment (Recommended for aaPanel VPS)

Uses [docker-compose.aapanel.yml](./docker-compose.aapanel.yml) — binds the Next.js container strictly to `127.0.0.1:3070` and keeps PostgreSQL 16 private inside Docker so nothing conflicts with aaPanel Nginx, MySQL, or other apps.

### Step 1 — Clone & Configure `.env` on the VPS

```bash
sudo mkdir -p /opt/7lol-online-web && sudo chown -R $USER:$USER /opt/7lol-online-web
git clone https://github.com/drjimmy1990/7lol-online-website.git /opt/7lol-online-web
cd /opt/7lol-online-web

# Generate strong random production secrets
openssl rand -hex 32   # Copy into SESSION_SECRET
openssl rand -hex 32   # Copy into ADMIN_API_KEY
openssl rand -hex 24   # Copy into POSTGRES_PASSWORD

cp .env.example .env
nano .env
```

Set these values in `.env`:
- `APP_PORT="3070"` *(change if port 3070 is already used on your VPS)*
- `NEXT_PUBLIC_SITE_URL="https://7lol.online"`
- `NEXT_PUBLIC_WHATSAPP_PHONE="201XXXXXXXXX"` *(digits only, country code included)*
- `NEXT_PUBLIC_SOCIAL_FACEBOOK`, `NEXT_PUBLIC_SOCIAL_YOUTUBE`, `NEXT_PUBLIC_SOCIAL_INSTAGRAM`, `NEXT_PUBLIC_SOCIAL_GITHUB` *(verified `https://` URLs; leave blank to hide)*
- `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=""` *(paste Search Console token when ready)*
- `POSTGRES_USER="sevenlol"`, `POSTGRES_PASSWORD="<strong-secret>"`, `POSTGRES_DB="sevenlol_cms"`
- `ADMIN_PASSWORD="<strong-admin-password>"`
- `SESSION_SECRET="<64-char-random-hex>"`
- `ADMIN_API_KEY="<64-char-random-hex>"`
- `COOKIE_SECURE="true"`

### Step 2 — Build, Launch, Migrate & Seed via Docker

```bash
cd /opt/7lol-online-web

# Start PostgreSQL 16 + Next.js standalone container on 127.0.0.1:3070
docker compose -f docker-compose.aapanel.yml up -d --build

# Push Drizzle schema and seed the 6 guides + 6 solutions (zero host Node.js required)
docker compose -f docker-compose.aapanel.yml --profile tools run --rm migrate npm run db:push
docker compose -f docker-compose.aapanel.yml --profile tools run --rm migrate npm run db:seed

# Verify container locally BEFORE wiring aaPanel proxy
curl -fsS http://127.0.0.1:3070/api/health
```

Expected health output: `{"status":"ok","service":"7lol-online-web","storageDriver":"postgresql","database":{"configured":true,"ok":true,...}}`.

### Step 3 — Configure Reverse Proxy & SSL in aaPanel

1. **DNS:** Point `A` records for `7lol.online` and `www.7lol.online` to your VPS IP.
2. **Create Site in aaPanel:**
   - Go to **Website → PHP Project (or HTML/Static) → Add Site**
   - Domain names:
     ```text
     7lol.online
     www.7lol.online
     ```
   - Database: **Not created** · PHP Version: **Pure static** → Click **Submit**.
3. **Enable SSL (Let's Encrypt):**
   - Click `7lol.online` → **SSL → Let's Encrypt** → select BOTH `7lol.online` and `www.7lol.online` → **Apply**.
   - Toggle **Force HTTPS** ON.
4. **Add `www` → Root 301 Redirect (SEO Canonicalization):**
   - In site settings → **Redirect → Add Redirect**:
     - Redirect Type: **Domain** (`www.7lol.online`)
     - Redirect Method: **301 (Permanent)**
     - Target URL: `https://7lol.online`
     - Keep URI parameter: **Checked**
5. **Add Reverse Proxy to Docker (`127.0.0.1:3070`):**
   - In site settings → **Reverse Proxy → Add Reverse Proxy**:
     - Proxy name: `7lol-next`
     - Target URL: `http://127.0.0.1:3070`
     - Sent Domain: `$host`
     - Cache: **OFF** *(Next.js ISR + `/api/uploads` handle caching cleanly)*
   - Click **Config file** on the new `7lol-next` reverse proxy and ensure it matches [nginx/7lol-aapanel-proxy.conf](./nginx/7lol-aapanel-proxy.conf):
     ```nginx
     location ^~ / {
         proxy_pass http://127.0.0.1:3070;
         proxy_http_version 1.1;

         proxy_set_header Host $host;
         proxy_set_header X-Real-IP $remote_addr;
         proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
         proxy_set_header X-Forwarded-Proto $scheme;
         proxy_set_header X-Forwarded-Host $host;

         proxy_set_header Upgrade $http_upgrade;
         proxy_set_header Connection "upgrade";

         client_max_body_size 15M;
         proxy_read_timeout 60s;
         proxy_send_timeout 60s;
         proxy_buffering off;
     }
     ```
   - *(Why `X-Forwarded-Proto $scheme` and `client_max_body_size 15M` matter: `/admin` login sets `Secure` cookies when `X-Forwarded-Proto` is `https`, and `15M` allows 10 MB Sharp WebP image uploads without Nginx `413` errors.)*
6. **Verify Live HTTPS & SEO Endpoints:**
   ```bash
   curl -fsS https://7lol.online/api/health
   curl -fsS https://7lol.online/robots.txt
   curl -fsS https://7lol.online/sitemap.xml | head -n 20
   ```

### Updating / Redeploying Later on aaPanel VPS

```bash
cd /opt/7lol-online-web
git pull origin main
docker compose -f docker-compose.aapanel.yml up -d --build web

# Run only if database schema changed:
docker compose -f docker-compose.aapanel.yml --profile tools run --rm migrate npm run db:push
```

### Automated Daily Backups (Database + Uploaded WebP Media)

```bash
chmod +x /opt/7lol-online-web/scripts/backup-db.sh
/opt/7lol-online-web/scripts/backup-db.sh

# Add to crontab -e (runs daily at 03:15 UTC, keeps 14 days in /var/backups/7lol-online)
15 3 * * * /opt/7lol-online-web/scripts/backup-db.sh >> /var/log/7lol-backup.log 2>&1
```

---

## Option 2 — Standalone Docker + Caddy Auto-HTTPS (Without aaPanel)

Use [docker-compose.prod.yml](./docker-compose.prod.yml) ONLY on a server where ports `80`/`443` are free:

```bash
cd /opt/7lol-online-web
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml --profile tools run --rm migrate npm run db:push
docker compose -f docker-compose.prod.yml --profile tools run --rm migrate npm run db:seed
```

---

## Option 3 — Bare-Metal Node 24 + PM2

```bash
cd /var/www/7lol-online-web
git pull origin main
npm ci
npm run build
npm run db:push
npm run db:seed
pm2 start ecosystem.config.cjs --update-env || pm2 reload 7lol-online-web --update-env
pm2 save
```

---

## REST API Automation Reference (`x-api-key` / `Authorization: Bearer`)

Every `/api/admin/*` endpoint accepts `x-api-key: <ADMIN_API_KEY>` (or `Authorization: Bearer <ADMIN_API_KEY>`) and automatically revalidates Arabic (`/`), English (`/en`), `/sitemap.xml`, and `/feed.xml` immediately.

| Resource | Method & Path | Purpose |
| --- | --- | --- |
| **Health** | `GET /api/health` | Public liveness + PostgreSQL ping latency (`200` / `503`) |
| **Media Upload** | `POST /api/admin/media` | `multipart/form-data` (`file`, `altAr`, `altEn`) → Sharp WebP (`≤1600px`) |
| **Media List / Delete** | `GET /api/admin/media` · `DELETE /api/admin/media/:id` | List all media assets or remove from DB + disk |
| **Posts List / Create** | `GET /api/admin/posts` · `POST /api/admin/posts` | List all drafts+published posts or create a new post |
| **Posts Upsert (Idempotent)** | `PUT /api/admin/posts` | Create if `slug` does not exist, or update if it does |
| **Post Read / Patch / Delete** | `GET` / `PATCH` / `DELETE /api/admin/posts/:idOrSlug` | Works with **either UUID `id` OR human-readable `slug`** |
| **Solutions CRUD / Upsert** | `GET` / `POST` / `PUT /api/admin/solutions` & `:idOrSlug` | Same UUID-or-slug CRUD & upsert workflow |
| **Leads Inbox** | `GET /api/admin/leads` · `PATCH /api/admin/leads/:id` | List `/start` leads or update status (`new`/`contacted`/`qualified`/`archived`) |

### Copy-Paste `curl` Examples

```bash
# 1. Upload an image (auto-converted to WebP)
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
