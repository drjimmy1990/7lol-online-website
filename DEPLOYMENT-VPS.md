# 7lol.online — VPS Production Deployment & API Automation Guide

This repository is production-ready for both **Option 1: Docker Compose + PostgreSQL 16 + Caddy Automatic HTTPS (Recommended)** and **Option 2: Bare-Metal Node 24 + PM2 + PostgreSQL**.

---

## 1. Prerequisites & DNS Setup

1. Point DNS `A` records for your domain to your VPS IPv4 address:
   - `7lol.online` → `<YOUR_VPS_IP>`
   - `www.7lol.online` → `<YOUR_VPS_IP>` *(automatically 301-redirects to `https://7lol.online`)*
2. Open firewall ports `22` (SSH), `80` (HTTP/ACME), and `443` (HTTPS):
   ```bash
   sudo ufw allow 22/tcp
   sudo ufw allow 80/tcp
   sudo ufw allow 443/tcp
   sudo ufw allow 443/udp
   sudo ufw enable
   ```
3. Generate strong random production secrets on your VPS before filling `.env`:
   ```bash
   openssl rand -hex 32   # Use for SESSION_SECRET
   openssl rand -hex 32   # Use for ADMIN_API_KEY
   openssl rand -hex 24   # Use for POSTGRES_PASSWORD
   ```

---

## 2. Option 1 — Docker Compose + Caddy Automatic HTTPS (Recommended)

Zero host Node.js or Nginx/Certbot configuration required. Caddy obtains and renews TLS certificates automatically, PostgreSQL stays isolated on a private Docker network, and uploaded WebP images persist across redeploys in the `7lol_uploads` volume.

### First-Time Server Setup

```bash
# 1. Clone into /opt/7lol-online-web
sudo mkdir -p /opt/7lol-online-web && sudo chown -R $USER:$USER /opt/7lol-online-web
git clone https://github.com/drjimmy1990/7lol-online-website.git /opt/7lol-online-web
cd /opt/7lol-online-web

# 2. Configure production environment
cp .env.example .env
nano .env
```

Set these required values inside `.env`:
- `NEXT_PUBLIC_SITE_URL="https://7lol.online"`
- `NEXT_PUBLIC_WHATSAPP_PHONE="201XXXXXXXXX"` *(digits only, country code included)*
- `NEXT_PUBLIC_SOCIAL_FACEBOOK`, `NEXT_PUBLIC_SOCIAL_YOUTUBE`, `NEXT_PUBLIC_SOCIAL_INSTAGRAM`, `NEXT_PUBLIC_SOCIAL_GITHUB` *(verified `https://` profile URLs; leave blank to hide)*
- `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` *(optional Search Console token)*
- `POSTGRES_USER="sevenlol"`, `POSTGRES_PASSWORD="<strong-secret>"`, `POSTGRES_DB="sevenlol_cms"`
- `ADMIN_PASSWORD="<strong-admin-password>"`
- `SESSION_SECRET="<64-char-random-hex>"`
- `ADMIN_API_KEY="<64-char-random-hex>"`
- `COOKIE_SECURE="true"`

```bash
# 3. Build and start PostgreSQL, Next.js standalone app, and Caddy HTTPS
docker compose -f docker-compose.prod.yml up -d --build

# 4. Push Drizzle schema and seed initial bilingual guides & solutions
docker compose -f docker-compose.prod.yml --profile tools run --rm migrate npm run db:push
docker compose -f docker-compose.prod.yml --profile tools run --rm migrate npm run db:seed

# 5. Verify health & SEO endpoints
curl -fsS https://7lol.online/api/health
curl -fsS https://7lol.online/robots.txt
curl -fsS https://7lol.online/sitemap.xml | head -n 20
```

### Redeploying Future Code Updates (Docker)

```bash
cd /opt/7lol-online-web
git pull origin main
docker compose -f docker-compose.prod.yml up -d --build web
# Optional: if schema changed
docker compose -f docker-compose.prod.yml --profile tools run --rm migrate npm run db:push
```

### Automated Daily Backups (Database + Uploaded WebP Media)

```bash
chmod +x /opt/7lol-online-web/scripts/backup-db.sh
# Test backup once
/opt/7lol-online-web/scripts/backup-db.sh

# Schedule daily at 03:15 UTC via crontab -e
15 3 * * * /opt/7lol-online-web/scripts/backup-db.sh >> /var/log/7lol-backup.log 2>&1
```

---

## 3. Option 2 — Bare-Metal Node 24 + PM2 + PostgreSQL

If your VPS already runs PM2 + Nginx/Caddy natively:

```bash
cd /var/www/7lol-online-web
git pull origin main
cp .env.example .env   # Edit once with production secrets + DATABASE_URL
npm ci
npm run build
npm run db:push
npm run db:seed

# Start or reload PM2 process
pm2 start ecosystem.config.cjs --update-env || pm2 reload 7lol-online-web --update-env
pm2 save
```

Point your reverse proxy (Caddy/Nginx) for `7lol.online` to `http://127.0.0.1:3000` with `X-Forwarded-Proto $scheme` forwarded so `Secure` session cookies work properly.

---

## 4. REST API Automation Reference (Create, Update, Upsert, Delete via `x-api-key`)

Every admin endpoint accepts **either** the `/admin` browser cookie **or** your `ADMIN_API_KEY` header:

- `x-api-key: <YOUR_ADMIN_API_KEY>`
- *(or)* `Authorization: Bearer <YOUR_ADMIN_API_KEY>`

Every create, update, upsert, or delete call **automatically revalidates** Arabic (`/`), English (`/en`), `/guides`, `/en/guides`, `/solutions`, `/en/solutions`, `/sitemap.xml`, and `/feed.xml` immediately.

### Endpoints Summary

| Resource | Method & Path | Purpose |
| --- | --- | --- |
| **Health** | `GET /api/health` | Public liveness + PostgreSQL ping latency (`200` / `503`) |
| **Media Upload** | `POST /api/admin/media` | `multipart/form-data` (`file`, `altAr`, `altEn`) → Sharp WebP (`≤1600px`) |
| **Media List / Delete** | `GET /api/admin/media` · `DELETE /api/admin/media/:id` | List all media assets or remove from DB + disk |
| **Posts List / Create** | `GET /api/admin/posts` · `POST /api/admin/posts` | List all drafts+published posts or create a new post |
| **Posts Upsert (Idempotent)** | `PUT /api/admin/posts` | Create if `slug` does not exist, or update if it does |
| **Post Read / Update / Delete** | `GET` / `PATCH` / `DELETE /api/admin/posts/:idOrSlug` | Works with **either UUID `id` OR human-readable `slug`** |
| **Solutions List / Create / Upsert** | `GET` / `POST` / `PUT /api/admin/solutions` | Manage portfolio systems & case studies |
| **Solution Read / Update / Delete** | `GET` / `PATCH` / `DELETE /api/admin/solutions/:idOrSlug` | Works with **either UUID `id` OR `slug`** |
| **Leads Inbox** | `GET /api/admin/leads` · `PATCH /api/admin/leads/:id` | List `/start` leads or update status (`new`/`contacted`/`qualified`/`archived`) |

### Copy-Paste `curl` Examples

#### A. Upload an Image (Auto-Converted to WebP)
```bash
curl -X POST https://7lol.online/api/admin/media \
  -H "x-api-key: $ADMIN_API_KEY" \
  -F "file=@./diagram.png" \
  -F "altAr=مخطط معمارية النظام" \
  -F "altEn=System architecture diagram"
# Returns: { "asset": { "id": "...", "url": "/api/uploads/2026/11/diagram-a1b2c3d4.webp", ... } }
```

#### B. Create or Update a Post by Slug (Idempotent `PUT` Upsert — Best for n8n)
```bash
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
    "bodyAr": "## الخطوات\n\n![المعمارية](/api/uploads/2026/11/diagram-a1b2c3d4.webp)\n\n## الأسئلة الشائعة\n\n### هل يعمل عبر API رسمي؟\nنعم عبر WhatsApp Cloud API الرسمي.",
    "bodyEn": "## Architecture\n\n![Diagram](/api/uploads/2026/11/diagram-a1b2c3d4.webp)\n\n## Frequently Asked Questions\n\n### Does it use the official API?\nYes, Meta WhatsApp Cloud API.",
    "coverImageUrl": "/api/uploads/2026/11/diagram-a1b2c3d4.webp",
    "keyTakeawaysAr": ["تحويل فوري للطلبات"],
    "keyTakeawaysEn": ["Instant order sync"],
    "status": "published"
  }'
```

#### C. Partially Update an Existing Post by Slug (`PATCH`)
Update ONLY the fields you want to change (for example, changing the cover image, switching `draft` → `published`, or updating `bodyAr`) without resending the full article:
```bash
curl -X PATCH https://7lol.online/api/admin/posts/whatsapp-ai-order-automation \
  -H "Content-Type: application/json" \
  -H "x-api-key: $ADMIN_API_KEY" \
  -d '{
    "coverImageUrl": "/api/uploads/2026/11/new-cover.webp",
    "status": "published"
  }'
```

#### D. Delete a Post by Slug (`DELETE`)
```bash
curl -X DELETE https://7lol.online/api/admin/posts/whatsapp-ai-order-automation \
  -H "x-api-key: $ADMIN_API_KEY"
```

#### E. Update a Solution Case Study by Slug (`PATCH`)
```bash
curl -X PATCH https://7lol.online/api/admin/solutions/restaurant-pos-kitchen-os \
  -H "Content-Type: application/json" \
  -H "x-api-key: $ADMIN_API_KEY" \
  -d '{
    "coverImageUrl": "/api/uploads/2026/11/pos-dashboard.webp",
    "galleryUrls": ["/api/uploads/2026/11/kitchen-board.webp"]
  }'
```

---

## 5. Post-Launch SEO Checklist

1. Confirm `https://7lol.online/robots.txt`, `https://7lol.online/sitemap.xml`, and `https://7lol.online/feed.xml` return HTTP `200`.
2. Confirm `https://www.7lol.online` returns `301` redirect to `https://7lol.online`.
3. Add `https://7lol.online` in **Google Search Console**, verify via `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, and submit `https://7lol.online/sitemap.xml`.
4. Test rich results on any guide URL in [Google Rich Results Test](https://search.google.com/test/rich-results) to confirm `TechArticle`, `BreadcrumbList`, and `FAQPage` schemas validate cleanly.
