# System Design & Engineering Decisions (`DESIGN.md`)

## 1. Brief Interpretation

The warehouse is modelled as a **5×5 coordinate floor (`A1`–`E5`)**:

- **`A1` is the transient transfer point** where pallets arrive before loading and exit warehouse stock upon unloading. It never stores pallets persistently and cannot be selected as a load destination or unload source.
- **The remaining 24 cells (`A2`–`E5`) are single-pallet storage locations.** Each cell is either `FREE` (green) or `OCCUPIED` (red), rendered with both colour and explicit text/icon indicators so state never relies on colour alone.
- **One database-backed shuttle (`SH-01`)** executes transfers between `A1` and storage cells immediately within the transaction, recording the latest transfer route (`A1 -> B2`, `B2 -> A1`) alongside persisted status and battery percentage.

---

## 2. Architecture & Data Relationships

```
[ React + Vite + TypeScript SPA ]
               │  HTTPS / JSON + Bearer JWT
               ▼
[ Django REST Framework API ]
   ├── accounts (Custom User, Role, token_version, VersionedJWTAuthentication)
   └── warehouse (StorageLocation, Pallet, Shuttle, MovementLog, DailyOccupancySnapshot)
               │
               ├── Local / Evaluation: SQLite (SQLITE_PATH)
               └── Hosted Deployment:  Supabase PostgreSQL (DATABASE_URL)
```

### Relational Data Model

- **`accounts.User`**: Extends `AbstractUser` with `role` (`admin` | `auditor` | `technician`) and `token_version` (`PositiveIntegerField`).
- **`warehouse.StorageLocation`**: 25 deterministic rows (`code` unique `A1`–`E5`, `col`, `row`, `is_transfer_point`).
- **`warehouse.Pallet`**: Active inventory currently stored in the warehouse. Linked via `OneToOneField(StorageLocation, on_delete=models.PROTECT)` and `pallet_number` (`unique=True`). When a pallet is unloaded, its row is removed from `Pallet` (freeing the slot) while an immutable audit record remains in `MovementLog`.
- **`warehouse.MovementLog`**: Append-only history of `LOAD` and `UNLOAD` operations storing pallet metadata snapshot, location code, timestamp, and `performed_by_username` (preserved even if the operator user is later deleted).
- **`warehouse.Shuttle`**: Database-backed telemetry record (`identifier`, `name`, `status`, `battery_percentage`, `current_location`, `last_operation`).
- **`warehouse.DailyOccupancySnapshot`**: Daily capacity records (`date` unique, `occupied_count`, `free_count`, `total_capacity = 24`) backing the 7-day trend chart.

---

## 3. Workflows & Role-Based Access Control (RBAC)

Permissions are enforced on **both** the Django REST API (`accounts/permissions.py`) and React UI (`ProtectedRoute`, conditional controls):

| Capability | Admin | Auditor | Technician |
| --- | :---: | :---: | :---: |
| View Warehouse Map, Pallet Details, Shuttle Status | Yes | Yes | Yes |
| Load & Unload Pallets | Yes | No (`403`) | Yes |
| View Auditor Dashboard & 7-Day Chart | Yes | Yes | No (`403`) |
| Create/Edit/Disable/Remove Users & Reset Passwords | Yes | No (`403`) | No (`403`) |

### Session & Access Revocation Safeguard

Standard stateless JWTs remain valid until expiry even after a user is disabled or has their password reset. To avoid stale privilege windows, every issued token carries a `token_version` claim checked by `VersionedJWTAuthentication` on every request alongside `user.is_active`. Resetting a password, changing a role, or disabling an account increments `token_version`, immediately invalidating prior access and refresh tokens.

---

## 4. Key Engineering Decisions, Validation & Failure Handling

1. **Atomic Slot & Pallet Uniqueness (`409 Conflict` vs `400 Bad Request`)**
   - `load_pallet` and `unload_pallet` execute inside `transaction.atomic()` using `select_for_update()` on the target `StorageLocation`.
   - Loading into `A1` or an out-of-grid code returns `400 Bad Request`.
   - Loading into an occupied slot or reusing an already-active `pallet_number` returns `409 Conflict`.
   - Multiple active pallets may share the same SKU `barcode` (e.g., two pallets of the same product), whereas `pallet_number` uniquely identifies each active pallet in stock.
   - Quantity must be a positive integer (`>= 1`).

2. **Cross-Session Synchronization within 5 Seconds**
   - `WarehouseMapPage` polls `GET /api/warehouse/state/` every **3 seconds** (while the tab is visible, plus immediate refresh on visibility regain and after mutations).
   - Polling was chosen over WebSockets/Django Channels so the backend runs reliably as a standard stateless WSGI application on free hosting tiers without requiring Redis or ASGI workers, while consistently meeting the 5-second synchronization target.

3. **Tab-Isolated Session Storage**
   - Authentication state is stored in `sessionStorage` rather than `localStorage` so two browser tabs on the same host can stay signed into different roles simultaneously (e.g., Technician in Tab 1 and Auditor in Tab 2) without overwriting each other.

4. **User Administration Safeguards**
   - Admins cannot delete, demote, or deactivate their own active account, nor remove/demote the last remaining active Admin in the database.

5. **Idempotent Setup (`seed_demo`)**
   - `python manage.py seed_demo` creates/syncs the three demo users from `EVAL_*` environment variables, creates the 25 grid locations and shuttle `SH-01` if absent, and seeds the 9 initial synthetic pallets only when both `Pallet` and `MovementLog` are empty. Re-running `seed_demo` preserves custom users and inventory changes.

---

## 5. Historical Chart Definition (7-Day Occupancy)

- **Denominator:** Total storage capacity is **24 slots** (`A2`–`E5`, excluding transfer point `A1`).
- **Past 6 Days (`T-6` through `T-1`):** Seeded deterministically by `seed_demo` (`[7, 10, 12, 8, 13, 11]` occupied slots; `free = 24 - occupied`), representing daily closing occupancy snapshots.
- **Today (`T-0`):** Always computed directly from the live `Pallet` count in the database and synced into `DailyOccupancySnapshot`. Every `Load` or `Unload` immediately updates Today's bar on the Auditor Dashboard (`occupied + free = 24`).
- If days elapse without stock changes in a deployed instance, missing prior days gracefully carry forward the previous day's closing snapshot.

---

## 6. Trade-offs & Deferred Work

- **Polling vs. Push:** 3-second polling introduces up to ~3s latency for passive observers instead of sub-second WebSocket updates, trading slight request overhead for much simpler free-tier WSGI deployment.
- **Single-Shuttle Model:** `Shuttle` supports a single `SH-01` unit with persisted status/battery as specified; multi-shuttle scheduling and battery drain simulation were intentionally omitted.
- **No Destructive Reset Endpoint:** No unguarded destructive reset API is exposed in production; database state resets are left to explicit database administration.
