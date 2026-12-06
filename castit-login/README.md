# CastIt (React + Vite + Bootstrap via CDN)

    npm install
    npm run dev

## Routes
- `/` Login · `/register` Register
- `/admin` Overview · `/admin/elections` · `/admin/elections/new` · `/admin/candidates` · `/admin/candidates/new` · `/admin/voters` · `/admin/results` · `/admin/results/:slug`
- `/voter` Dashboard · `/voter/elections` · `/voter/results` · `/voter/results/:slug` · `/voter/profile` · `/voter/help`

Login is mocked: an email starting with "admin" opens the admin side, anything else opens the voter side.

## Where things live
- `src/data/mockData.js` – all sample data (swap for API calls)
- `src/Layout/` – sidebar shell + list pages, theme in `Layout.css`
- `src/Pages/` – forms and result detail screens
- `src/components/Shared/` – StatusBadge, PageHeader, BackLink, ElectionsTable
