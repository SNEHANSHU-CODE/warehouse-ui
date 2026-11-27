# AI Usage & Verification Summary (`AI_USAGE.md`)

## Tools Used

- **Antigravity / Gemini AI coding assistant** was used to plan architecture, scaffold the Django REST Framework API and React + Vite + TypeScript frontend, draft Playwright end-to-end tests, and organize documentation.

## Tasks Supported

1. **Architecture & Schema Design:** Mapped the 5×5 warehouse grid (`A1` transfer point + 24 storage slots), role permissions, atomic load/unload transactions, and versioned JWT authentication.
2. **Backend Implementation (`warehouse-api`):** Implemented `accounts` and `warehouse` Django apps, `seed_demo` management command, SQLite (`SQLITE_PATH`) + PostgreSQL (`DATABASE_URL`) configuration, `evaluation.json`, and Django API tests.
3. **Frontend Implementation (`warehouse-ui`):** Implemented React + TypeScript views (`LoginPage`, `WarehouseMapPage`, `ShuttleStatusPage`, `AuditorDashboardPage`, `UserAdminPage`), 3-second cross-session polling, responsive grid layout, custom SVG 7-day occupancy chart, and Vite env mapping (`VITE_API_BASE_URL`, `API_BASE_URL`, `REACT_APP_API_BASE_URL`).
4. **End-to-End Testing & Docs:** Authored Playwright Chromium tests covering all roles, load/unload, cross-session updates within 5 seconds, 7-day auditor chart, user administration lifecycle, and mobile layout.

## Verification & Concrete Checks Performed

- Executed Django migrations (`makemigrations`, `migrate`) and Django unit/integration test suite (`python manage.py test warehouse --verbosity=2`) against SQLite to verify RBAC (`403` enforcement), `A1` rejection (`400`), double-occupancy / duplicate pallet conflicts (`409`), token invalidation on password reset/deletion (`401`), and `seed_demo` idempotency.
- Verified TypeScript type-checking and Vite production bundle build (`npm run build`).
- Executed the Playwright end-to-end suite (`npm test`) against live local Django API (`runserver --noreload` with `SQLITE_PATH`) and live Vite dev server (`npm start` with `HOST`/`PORT`) and reviewed the JSON reporter output.
- Fixed environment-handling details identified during verification, including PowerShell/Vite environment variable forwarding (`API_BASE_URL` / `REACT_APP_API_BASE_URL` in `vite.config.ts`), `127.0.0.1` vs `localhost` CORS origin matching, and silencing WhiteNoise missing `staticfiles` directory startup warning.

## Remaining Uncertainty

- Hosted free-tier infrastructure behavior (cold starts on backend hosting and Supabase free-tier auto-pause after 7 days of inactivity) depends on the external provider's live runtime environment after deployment.
