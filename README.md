# Kleanfoam Group platform

Kleanfoam Group's web platform is being developed in this repository using the existing React/Vite frontend and Django backend.

## Repository layout

- `frontend/kleanfoam` — React and Vite application.
- `backend/kleanform` — Django project and domain app packages.
- `docs/architecture.md` — audited current architecture and delivery plan.
- `docs/implementation-checklist.md` — phase-by-phase implementation status.
- `.env.example` — local configuration reference (copy values into your environment; do not commit secrets).

## Current state

The checked-in frontend is still the original Vite starter and the Django domain apps are empty scaffolds. Booking, customer accounts, CMS workflows, API endpoints, SEO rendering and operational tools are not implemented yet. See the checklist before treating any module as available.

## Local development

Frontend:

```sh
cd frontend/kleanfoam
npm install
npm run dev
```

Backend (from `backend/kleanform`):

```sh
python -m venv .venv
. .venv/bin/activate
pip install -r ../requirements.txt
export DJANGO_SECRET_KEY='local-only-secret'
python manage.py migrate
python manage.py runserver
```

The API currently has no product endpoints. Django uses SQLite by default for local development. PostgreSQL can be selected with `DB_ENGINE=postgresql` and the `POSTGRES_*` variables shown in `.env.example`; install/configure a PostgreSQL driver before enabling it. No Docker Compose file exists yet. Production must use a strong secret from a secret manager, `DJANGO_DEBUG=false`, explicit allowed hosts, PostgreSQL and configured email.

## Configuration and business data

Do not place real secrets in `.env.example` or source control. Business contact details, operating hours, service areas, prices, legal content, testimonials, credentials and approved photography have not been supplied and must be verified before publishing.

## Delivery status

The implementation plan and remaining work are tracked in [docs/implementation-checklist.md](docs/implementation-checklist.md). The platform is not production ready.
