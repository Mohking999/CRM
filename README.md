# CRM

A clean, modular React + TypeScript + Vite + Tailwind CSS CRM application ready to edit and deploy from zero.

## Run From Zero

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`, or the next free port).

## Scripts

- `npm run dev` — Start Vite development server with HMR
- `npm run build` — Typecheck (`tsc -b`) and build production bundle to `dist/`
- `npm run preview` — Preview the production `dist/` bundle locally
- `npm run typecheck` — Run TypeScript typechecking
- `npm run lint` — Run Oxlint checks
- `npm run check` — Run typecheck, lint, and production build together
- `npm run clean` — Remove `dist/` and Vite/TypeScript caches

## Configuration (`.env`)

Copy `.env.example` to `.env` to customize workspace defaults without touching source code:

```bash
cp .env.example .env
```

Available variables:
- `VITE_APP_NAME` — Brand title in the sidebar (default: `CRM`)
- `VITE_USER_NAME` — Default profile display name (default: `Workspace Admin`)
- `VITE_USER_SHORT_NAME` — Greeting name used on Home and Flow (default: `there`)
- `VITE_USER_EMAIL` — Default profile email (default: `admin@example.com`)

You can also edit your profile, import `.csv` / `.json` data, export JSON backups, or clear workspace data directly inside **Settings** (click your profile in the bottom-left sidebar).

## Project Structure (Where to Edit)

- `src/config/appConfig.ts` — App name, environment variable defaults, `localStorage` key
- `src/types/crm.ts` — TypeScript interfaces for Leads, Deals, Contacts, Organizations, Notes, Tasks, Call Logs, and Notifications
- `src/data/initialData.ts` — Clean empty initial workspace state (`createEmptyState`)
- `src/index.css` — Tailwind CSS v4 import and design tokens (`--crm-*`, `--sds-*`, shadows)
- `src/components/` — Reusable shell & UI (`Sidebar`, `TopHeader`, `FilterToolbar`, `DataTable`, `KanbanView`, `EntityModals`, `SearchCommandModal`, `NotificationsDrawer`, `FlowDrawer`)
- `src/views/` — Page views (`HomeView`, `DashboardView`, `EntityListView`)
- `src/assets/figma/` — Local SVG icons and index map (`index.ts`)

## Deploy From Zero

### Static Hosting (Any CDN / Nginx / S3 / GitHub Pages)

```bash
npm install
npm run build
```

Upload the generated `dist/` folder and route unknown paths to `index.html`.

### Vercel

`vercel.json` is preconfigured with SPA rewrites:

```bash
npx vercel --prod
```

### Netlify

`netlify.toml` is preconfigured with build command, `dist` publish directory, and SPA redirect:

```bash
npx netlify-cli deploy --prod
```
