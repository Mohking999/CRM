# CRM

A clean React + TypeScript CRM application with PostgreSQL persistence through Prisma and role-based accounts.

## Local Setup

```bash
npm install
Copy-Item .env.example .env
```

Edit `.env` and set `DATABASE_URL`, `SUPER_ADMIN_EMAIL`, and a unique `SUPER_ADMIN_PASSWORD` of at least 12 characters. Start a PostgreSQL database, then initialize the schema and run the app:

```bash
npm run db:generate
npm run db:dev
npm run dev
```

Open the Vite URL (normally `http://localhost:5173`). The API runs on port `3001` and Vite proxies `/api` requests to it. The initial Super Admin is created at API startup from the environment variables; passwords are stored as bcrypt hashes.

If this browser had a workspace in the previous localStorage-based version, its CRM records and settings are imported into PostgreSQL on the first sign-in when the database workspace is empty. The browser copy is removed only after the database save succeeds.

## Accounts and Roles

- **Super Admin** — create Admin/Worker accounts, change their roles, and remove accounts.
- **Admin** — create, change, and remove Worker accounts.
- **Worker** — use the CRM but cannot access account management.

Accounts are created with an initial password (minimum 12 characters) from Settings → Users. The account holder can then sign in using email and password. Sessions are stored in PostgreSQL and use an HTTP-only, same-site cookie.

## Algeria Defaults

The workspace is region-locked to Algeria: DZD, `Africa/Algiers`, Algerian number/date defaults, and `Algeria` as the inferred territory. The existing CRM layout and screens are retained.

## Scripts

- `npm run dev` — Start the API and Vite development server
- `npm run build` — Generate Prisma client, typecheck, and build the frontend
- `npm start` — Apply migrations and start the production Node server
- `npm run db:generate` — Generate the Prisma client
- `npm run db:dev` — Apply/create local development migrations
- `npm run preview` — Preview only the frontend bundle; the API must also be running
- `npm run typecheck` — Run TypeScript typechecking
- `npm run lint` — Run Oxlint checks
- `npm run check` — Run typecheck, lint, and production build together
- `npm run clean` — Remove `dist/` and Vite/TypeScript caches

## Configuration (`.env`)

- `DATABASE_URL` — PostgreSQL connection string used by Prisma
- `SUPER_ADMIN_EMAIL` — Email for the first Super Admin account
- `SUPER_ADMIN_PASSWORD` — Initial password for that account (at least 12 characters)
- `SUPER_ADMIN_NAME` — Optional display name for the first Super Admin
- `VITE_APP_NAME` — Optional brand title in the sidebar (default: `CRM`)

You can also edit your profile, import `.csv` / `.json` data, export JSON backups, or clear workspace data directly inside **Settings** (click your profile in the bottom-left sidebar).

## Project Structure (Where to Edit)

- `src/config/appConfig.ts` — App name and environment variable defaults
- `src/types/crm.ts` — TypeScript interfaces for Leads, Deals, Contacts, Organizations, Notes, Tasks, Call Logs, and Notifications
- `src/data/initialData.ts` — Clean empty initial workspace state (`createEmptyState`)
- `prisma/schema.prisma` — PostgreSQL account, session, and CRM workspace schema
- `server/index.mjs` — Authentication, role management, and persisted CRM API
- `src/index.css` — Tailwind CSS v4 import and design tokens (`--crm-*`, `--sds-*`, shadows)
- `src/components/` — Reusable shell & UI (`Sidebar`, `TopHeader`, `FilterToolbar`, `DataTable`, `KanbanView`, `EntityModals`, `SearchCommandModal`, `NotificationsDrawer`, `FlowDrawer`)
- `src/views/` — Page views (`HomeView`, `DashboardView`, `EntityListView`)
- `src/assets/figma/` — Local SVG icons and index map (`index.ts`)

## Deployment

The CRM now requires a Node-capable deployment and a reachable PostgreSQL database; static-only hosting is not sufficient for login or persistence. Set `DATABASE_URL`, `SUPER_ADMIN_EMAIL`, and `SUPER_ADMIN_PASSWORD` in the deployment environment. Vercel and Netlify are configured with API function adapters; the initial Prisma migration must run before serving traffic.

```bash
npm install
npm run build
npm start
```

For a long-running Node host, `npm start` applies pending migrations and serves both the frontend and API. For Vercel/Netlify, apply the migration as a deployment step using `npm run db:migrate` and configure the required environment variables.
