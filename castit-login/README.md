# CastIt (React + Vite + Bootstrap via CDN)

    npm ci
    copy .env.example .env
    npm run dev

Set `VITE_API_URL` in `.env` to the Django API URL (default: `http://localhost:8000/api/v1`).
Start the backend and configure PostgreSQL and SMTP by following [the backend README](../backend/README.md).

## Routes
- `/` Login · `/register` Register
- `/forgot-password` · `/reset-password` Password recovery
- `/admin` Overview · `/admin/elections` · `/admin/elections/new` · `/admin/candidates` · `/admin/candidates/new` · `/admin/voters` · `/admin/results` · `/admin/results/:slug`
- `/voter` Dashboard · `/voter/elections` · `/voter/elections/:id` · `/voter/elections/:id/vote` · `/voter/results` · `/voter/results/:slug` · `/voter/profile` · `/voter/help` · `/voter/help/contact`

Students can register voter-only accounts and then sign in using the configured backend. Admin accounts
must be created separately with the backend `seed_admin` command. Session tokens and user roles come
from the API; route guards enforce the returned role.

## Where things live
- `src/data/mockData.js` – sample content for help and informational screens
- `src/Layout/` – sidebar shell + list pages, theme in `Layout.css`
- `src/Pages/` – forms and result detail screens
- `src/components/Shared/` – StatusBadge, PageHeader, BackLink, ElectionsTable
