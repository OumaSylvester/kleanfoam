# Architecture notes

## Application boundaries

The frontend is a Vite-hosted React application. It owns presentation, navigation, form state and customer-facing request flows. It calls the versioned Django REST API and stores short-lived JWT access and refresh tokens in browser local storage.

The backend owns data validation, authentication, permissions, workflow transitions, email dispatch, media metadata and persistence. PostgreSQL is the recommended shared database; SQLite is enabled for local quick-start.

## Django domain apps

- `auth` (Django app label `kleanfoam_accounts`): customer profile and registration. Django's built-in User remains the identity model.
- `booking` (`kleanfoam_booking`): service categories, services, booking requests, booking status history and quotation requests.
- `website` (`kleanfoam_website`): configurable company settings, service areas, testimonials and contact messages.
- `blog` (`kleanfoam_blog`): categories and publishing-state-managed articles.

The custom app labels avoid colliding with Django's built-in `auth` application label.

## Key workflow invariants

1. A public booking request is created as `pending`; it is never auto-confirmed.
2. Staff change booking status. Status changes are recorded in `BookingStatusHistory` through the staff API and Django Admin edit form.
3. Non-staff users can only list and retrieve their own account-linked bookings and quotations. Guest submissions remain visible to staff in Django Admin.
4. Customers cannot write booking status or update/delete booking records through the customer API.
5. Quotations are prepared by staff. A customer can accept or decline only when the quotation status is `prepared` or `sent`.
6. Public services, areas, testimonials and articles expose only active/published records.
7. No live payment processing is enabled. `payment_status` is only a future integration placeholder.

## Integrations

- Simple JWT provides access/refresh tokens when installed from `backend/requirements.txt`.
- SMTP is configured through environment variables; console email is the development default.
- WhatsApp uses a configurable business number and click-to-chat links. No WhatsApp API token is exposed in the browser.
- PostgreSQL is provided by the root Docker Compose file.

## Known implementation boundaries

The current build is an initial integrated release, not the full acceptance scope in the master brief. Remaining product work includes staff roles and a separate staff portal, password reset, customer address management, attachment handling, quotation PDFs and downloadable documents, a rich text editor and scheduling, notification preferences, audit log, analytics/Meta Pixel events, end-to-end tests, SSR/prerendering for SEO, and production infrastructure/monitoring.
