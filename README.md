# 7lol.online («حلول أونلاين») Web Platform, Bilingual SEO & CMS

Production Next.js `16.4.6` + React `19.3.0` + Tailwind CSS `4.3.3` + Drizzle ORM + PostgreSQL 16 + Sharp WebP CMS platform for **7lol.online**.

- **Zero Gradients Design System** — Flat architectural Light & Dark UI (`next-themes`)
- **Crawlable Bilingual AR (`/` RTL) + EN (`/en` LTR)** with self-referencing canonicals, bidirectional `hreflang`, 5-minute ISR + on-demand `revalidatePath`, `robots.txt`, dynamic `sitemap.xml`, `/feed.xml` RSS, and dynamic zero-gradient OpenGraph cards (`/api/og/site`, `/api/og/guide`)
- **Full Schema.org JSON-LD** (`Organization`/`ProfessionalService`, `WebSite`, `CollectionPage`, `TechArticle`, auto-extracted `FAQPage`, `Service`, `ContactPage`, `AboutPage`, `BreadcrumbList`)
- **Built-in Private `/admin` Studio CMS + Full `x-api-key` REST API** for Guides/Posts, Solutions, Sharp WebP Media Library, and `/start` Lead Inbox (create, read, partial `PATCH`, idempotent `PUT` upsert, and `DELETE` by UUID or `slug`)
- **aaPanel + Docker Ready (`/www/wwwroot/7lol-online-website`)** — Single `docker compose up -d --build` runs PostgreSQL 16 (auto-bootstrapped & seeded on first boot) + Next.js standalone on `127.0.0.1:3070` behind aaPanel Nginx & Let's Encrypt SSL

---

## Local Development (Zero DB Setup Required)

```bash
npm install
npm run dev -- -p 3070
```

- Arabic site: `http://localhost:3070`
- English site: `http://localhost:3070/en`
- Private CMS: `http://localhost:3070/admin` *(default local password `7lol-admin-2026` when `ADMIN_PASSWORD` is unset)*

---

## Production VPS Deployment (aaPanel + Docker) & REST API

See **[DEPLOYMENT-VPS.md](./DEPLOYMENT-VPS.md)** for exact `/www/wwwroot/7lol-online-website` install commands, [`nginx/aapanel-reverse-proxy.conf`](./nginx/aapanel-reverse-proxy.conf), backups, and `x-api-key` REST API examples.
