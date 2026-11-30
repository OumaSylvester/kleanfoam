# Kleanfoam frontend

React 19 + Vite customer-facing website and account portal.

## Run

```bash
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_BASE_URL` to the Django API root (default: `http://127.0.0.1:8000/api/v1`).

## Routes

- `/` – conversion-focused homepage
- `/services` and `/services/:slug` – database-driven service catalogue and service detail
- `/book` – guest or signed-in booking request
- `/request-quote` – multi-service quotation request
- `/about`, `/contact`, `/service-areas`, `/blog`, `/blog/:slug`
- `/account/register`, `/account/login`, `/account/dashboard`

Staff content management is provided by Django Admin at the backend `/admin/` route. The separate `/admin-panel` SPA and advanced staff role dashboards remain future work.
