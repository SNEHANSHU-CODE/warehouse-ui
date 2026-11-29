# GridFlow WMS — Warehouse Management System (UI)

Full-stack 5×5 automated shuttle Warehouse Management System built with **React + Vite + TypeScript** and a **Django REST Framework** API.

## Documentation & Links

- **Design & Engineering Decisions:** [DESIGN.md](./DESIGN.md)
- **AI Usage & Verification Summary:** [AI_USAGE.md](./AI_USAGE.md)
- **Backend Setup README:** [warehouse-api README](https://github.com/SNEHANSHU-CODE/warehouse-api#readme)
- **Repositories & Hosted URLs:**
  - UI Repository: https://github.com/SNEHANSHU-CODE/warehouse-ui
  - API Repository: https://github.com/SNEHANSHU-CODE/warehouse-api
  - Hosted UI URL: https://warehouse-ui-tau.vercel.app
  - Browser Login URL: https://warehouse-ui-tau.vercel.app/login
  - Hosted API URL: https://warehouse-api-rox7.onrender.com

## Supported Runtimes

- **Node.js:** 20.x – 22.x (verified on `v22.12.0`, npm `11.11.0`)
- **Python (API):** 3.11 – 3.14 (verified on `3.14.2`)
- **Playwright Browser:** Chromium

## Local Installation & Startup

### 1. Start the Django API (`warehouse-api`)

```bash
cd ../warehouse-api
python -m venv .venv
# Windows PowerShell: .\.venv\Scripts\Activate.ps1
# Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt

export SQLITE_PATH=./db.sqlite3
export DJANGO_ALLOWED_HOSTS=127.0.0.1,localhost
export CORS_ALLOWED_ORIGINS=http://127.0.0.1:5173
export EVAL_ADMIN_USERNAME=demo_admin
export EVAL_ADMIN_PASSWORD=<disposable-admin-password>
export EVAL_AUDITOR_USERNAME=demo_auditor
export EVAL_AUDITOR_PASSWORD=<disposable-auditor-password>
export EVAL_TECHNICIAN_USERNAME=demo_technician
export EVAL_TECHNICIAN_PASSWORD=<disposable-technician-password>

python manage.py migrate --noinput
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000 --noreload
```

### 2. Start the React UI (`warehouse-ui`)

```bash
npm install
HOST=127.0.0.1 PORT=5173 VITE_API_BASE_URL=http://127.0.0.1:8000 npm start
```

`vite.config.ts` binds `HOST` and `PORT` and maps `VITE_API_BASE_URL`, `API_BASE_URL`, or `REACT_APP_API_BASE_URL` into the frontend configuration.

## Environment Variables

See `.env.example`:

- `VITE_API_URL` / `VITE_API_BASE_URL` / `API_BASE_URL` / `REACT_APP_API_BASE_URL` — API base URL used by the UI
- `HOST`, `PORT` — Dev server host and port for `npm start`
- `UI_BASE_URL` / `BASE_URL` — Target URL for Playwright tests
- `PLAYWRIGHT_JSON_OUTPUT_FILE` — Output path for Playwright JSON test report
- `EVAL_ADMIN_USERNAME`, `EVAL_ADMIN_PASSWORD` — Admin credentials for local setup and Playwright
- `EVAL_AUDITOR_USERNAME`, `EVAL_AUDITOR_PASSWORD` — Auditor credentials for local setup and Playwright
- `EVAL_TECHNICIAN_USERNAME`, `EVAL_TECHNICIAN_PASSWORD` — Technician credentials for local setup and Playwright

## Demo Account Usernames

Hosted and seeded demo usernames (passwords are supplied via environment variables or the submission form and are never committed to source control):

- **Admin:** `demo_admin`
- **Auditor:** `demo_auditor`
- **Technician:** `demo_technician`

## Playwright End-to-End Tests

With both the API (`127.0.0.1:8000`) and UI (`127.0.0.1:5173`) running and `EVAL_*` environment variables exported:

```bash
npx playwright install chromium
npm test
```

Playwright uses Chromium (`playwright.config.ts`), disables competing `webServer` startup, and emits both `list` console output and a full JSON report at `PLAYWRIGHT_JSON_OUTPUT_FILE` (default `playwright-report/results.json`).

### Recorded Local Test Results

- **Backend (`python manage.py test warehouse --verbosity=2`):** `5/5` tests passed (health check, `seed_demo` idempotency, backend RBAC `403` enforcement, atomic Load/Unload `400`/`409` validation, Admin user lifecycle & `token_version` invalidation).
- **Frontend Production Build (`npm run build`):** `tsc -b && vite build` passed with zero errors.
- **Playwright E2E (`npm test` against local Django SQLite API + Vite UI):** `5/5` Chromium tests passed (`31.6s`), covering:
  1. 5×5 warehouse floor map, `A1` transfer point, legend, pallet details, and DB-backed shuttle status (`SH-01`).
  2. Technician `Load` and `Unload` workflow with cross-session live update verified in an independent Auditor browser context within 5 seconds, plus read-only UI enforcement.
  3. Auditor dashboard KPI counts, 7-day occupancy chart, tables, and Technician route block (`Access Restricted`).
  4. Admin user creation, role assignment, password reset, login verification, and user access removal.
  5. Mobile viewport (`390×844`) responsiveness without horizontal overflow.

## Known Limitations

- Cross-session updates use 3-second active-tab polling rather than WebSockets; passive sessions observe changes within ~3 seconds.
- Hosted free-tier infrastructure (e.g., Render free web service and Supabase free-tier Postgres) may experience cold-start latency (~30–50s on wake) or pause after prolonged inactivity.
- Shuttle status and battery percentage are persisted in the database without simulated battery drain or physical hardware communication.
