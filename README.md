# 7lol.online («حلول أونلاين») Web Platform, Bilingual SEO & CMS

Production Next.js `16.4.6` + React `19.3.0` + Tailwind CSS `4.3.3` + Drizzle ORM + PostgreSQL 16 + Sharp WebP CMS platform for **7lol.online**.

- **Zero Gradients Design System** — Flat architectural Light & Dark UI (`next-themes`)
- **Crawlable Bilingual AR (`/` RTL) + EN (`/en` LTR)** with self-referencing canonicals, bidirectional `hreflang`, 5-minute ISR + on-demand `revalidatePath`, `robots.txt`, dynamic `sitemap.xml`, `/feed.xml` RSS, and dynamic zero-gradient OpenGraph cards (`/api/og/site`, `/api/og/guide`)
- **Full Schema.org JSON-LD** (`Organization`/`ProfessionalService`, `WebSite`, `CollectionPage`, `TechArticle`, auto-extracted `FAQPage`, `Service`, `ContactPage`, `AboutPage`, `BreadcrumbList`)
- **Built-in Private `/admin` Studio CMS + Full `x-api-key` REST API** for Guides/Posts, Solutions, Sharp WebP Media Library, and `/start` Lead Inbox (create, read, partial `PATCH`, idempotent `PUT` upsert, and `DELETE` by UUID or `slug`)
- **Production VPS Ready** — Standalone `Dockerfile`, `docker-compose.prod.yml` (Next.js + Postgres 16 + Caddy auto-HTTPS), `ecosystem.config.cjs` (PM2), `/api/health`, and daily backup script

---

## Quick Start (Local Development — Zero DB Setup Required)

```bash
npm install
npm run dev
```

- Arabic site: `http://localhost:3000`
- English site: `http://localhost:3000/en`
- Private CMS: `http://localhost:3000/admin` *(default local password `7lol-admin-2026` when `ADMIN_PASSWORD` is unset)*

---

## Local PostgreSQL Setup

```bash
cp .env.example .env
docker compose up -d
npm run db:push
npm run db:seed
```

Use `npm run db:seed:refresh` to update seeded playbooks/covers without touching your custom posts.

---

## Production VPS Deployment & REST API Automation

See the complete step-by-step guide in **[DEPLOYMENT-VPS.md](./DEPLOYMENT-VPS.md)** for:
- One-command **Docker Compose + PostgreSQL 16 + Caddy Automatic HTTPS** deployment
- Bare-metal **Node 24 + PM2** deployment
- Automated daily PostgreSQL + `/public/uploads` backups
- Full **`x-api-key` REST API** examples (`POST`, `PUT` upsert, `PATCH` by slug, `DELETE` by slug, and Sharp WebP media upload) for n8n & external automation scripts.
