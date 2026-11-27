# 📌 Team Notes — Fares (S1-02 · S2-02 · S3-04)

Read this before starting your next task. It lists what changed in the shared code
and what it means for **your** stories.

Branch: `fares/station-management-operations-analytics`

---

## 1. Everyone — do this after pulling

```bash
cd server
npm install            # new dev tools: vitest, supertest
npx prisma db push     # new columns on Station and ChargingSession
npm test               # 109 tests should pass
```

No Node.js on your machine? Run the whole app with Docker instead:

```bash
docker compose up --build -d     # open http://localhost
docker compose down              # stop (data is kept)
docker compose down -v           # stop and wipe the database
```

Demo logins (password `password123`): `admin.riyadh@voltix.io` (station admin),
`superadmin@voltix.io`, `fahad@tesla.io` (driver).

---

## 2. Database changes (`server/prisma/schema.prisma`)

**Station** — new fields:

| Field | Meaning |
|---|---|
| `contactPhone`, `contactEmail` | Station contact |
| `powerCapacityKw`, `gridConnection` | Technical specs (grid power the site can draw) |
| `openingTime`, `closingTime`, `operatingDays` | Schedule, used when `is24Hours = false`. Times are `"HH:mm"`, days are `"MON,TUE,..."`. Overnight windows (e.g. 22:00–06:00) are supported |
| `maintenanceReason`, `maintenanceSince` | Set when a station is put in maintenance |
| `maxConcurrentSessions` | `null` = only limited by plug count |
| `maxSessionDurationMins`, `maxKwhPerSession` | Session limits (defaults 120 min / 150 kWh) |

**Connector** — `status` is now `AVAILABLE` or `OUT_OF_SERVICE`.
An out-of-service charger always has `availableCount = 0`.

**ChargingSession** — new `pricePerKwh`: the tariff is **locked when the session starts**,
so an admin changing prices does not change bills already in progress.

---

## 3. Notes per teammate

### Abdulmalik — S2-04 (sessions) · S3-05 (revenue reports) · S1-05 (chargers)
- `server/src/controllers/session.controller.ts` was changed:
  - `startSession` now calls `evaluateSessionAdmission()` (in `server/src/services/stationRules.ts`).
    It refuses a session when the station is OFFLINE / MAINTENANCE, closed (outside its
    hours), the charger is out of service, no plug is free, or `maxConcurrentSessions` is reached.
    The response has a `code` field (`STATION_MAINTENANCE`, `CLOSED`, `CAPACITY_REACHED`, …).
  - The session stores `pricePerKwh` at start; telemetry/stop use `session.pricePerKwh ?? connector.pricePerKwh`.
    **Keep using the session price** in your cost calculations.
  - Delivered kWh is capped at the station's `maxKwhPerSession` (`applyEnergyCap()`).
  - `stopSession` now rejects a session that already ended, never pushes `availableCount`
    above `totalCount`, and updates the station's AVAILABLE/BUSY status.
- **S3-05:** `server/src/services/analytics.ts` already has `buildPeriodicReport()` (daily/weekly/monthly
  buckets, local time zone) and `reportToCsv()` (safe CSV escaping, Excel-friendly). They are exposed at
  `GET /api/v1/admin/reports?period=daily|weekly|monthly&format=json|csv`. Please **reuse them**
  instead of writing a second version — extend them if you need more columns.
- Revenue/energy totals **exclude `CANCELLED` sessions** everywhere in the dashboard. Use the same rule
  so our numbers match.
- Chargers can now be edited from the station form (`PUT /stations/:id` with `connectors[]`).
  A charger that has session history **cannot be deleted** (409) — mark it out of service instead.

### Abdulaziz — S1-04 (structure / RBAC) · S3-03 (Docker)
- `server/src/index.ts` was split: the Express app is in **`server/src/app.ts`**, `index.ts` only starts
  the server. Add new routes/middleware in `app.ts` / `routes/`. (Needed so tests can import the app.)
- Docker fixes (already committed):
  - The SQLite file is now at **`/app/data/dev.db`** (volume `voltix-data:/app/data`), not `/app/prisma`.
    The old setup hid `schema.prisma` behind the volume, so schema changes never applied.
  - `server/package-lock.json` was regenerated (new dev dependencies). Run `npm install` after
    changing `package.json` so `npm ci` in Docker doesn't fail.
  - `.gitattributes` forces LF on `*.sh`; on Windows with `autocrlf` the entrypoint would break otherwise.
  - The DB is only marked seeded when the seed succeeds.
- `client/src/components/station/AddStationModal.tsx` was **removed** — use `StationFormModal`
  (it handles both create and edit).

### Faisal — S1-01 / S2-01 (auth, users) · S3-01 (security) · S3-02 (system control, activity log)
- All station write endpoints check that the user is the station's **assigned admin or SUPER_ADMIN**
  (`loadManagedStation()` in `station.controller.ts`). `PATCH /stations/:id/status` was missing this
  check before — now fixed.
- For the **activity log (S3-02)**: the station actions worth logging are create / update / delete,
  status change, maintenance on/off, operations change, pricing change, and charger override
  (all in `station.controller.ts`). Each handler has `req.user` available.
- Validation errors use one format everywhere: `400 { success: false, message, errors: [{ field, message }] }`.
  Please use the same shape for your forms (see `formatZodError()` in `server/src/validation/station.schema.ts`).

### Yazan — maps & routing (S1-03 · S2-03 · S3-04 map tasks)
- `GET /stations`, `GET /stations/nearest` and `GET /stations/:id` now return **`isOpenNow`**.
  You can show "Closed now" on markers / info-windows.
- A station can be `MAINTENANCE` (with `maintenanceReason`) — worth showing in the info-window.
- `/stations/nearest` only excludes `OFFLINE`; stations in `MAINTENANCE` are still returned.
  Consider hiding them or greying them out on the map.
- Connectors can be `OUT_OF_SERVICE`; when counting free plugs, skip those.

---

## 4. New API endpoints (Admin / Super Admin)

| Method | Endpoint | Purpose |
|---|---|---|
| `PATCH` | `/api/v1/stations/:id/maintenance` | `{ enabled, reason? }` — Active ⇄ Out of Service |
| `PUT` | `/api/v1/stations/:id/operations` | Schedule + session limits |
| `PUT` | `/api/v1/stations/:id/pricing` | `{ flatPricePerKwh?, connectors?: [{ id, pricePerKwh }] }` |
| `PATCH` | `/api/v1/stations/:id/connectors/:connectorId/availability` | `{ status?, availableCount? }` override |
| `GET` | `/api/v1/admin/analytics?tzOffset=` | KPIs, hourly utilisation, occupancy, performance, alerts |
| `GET` | `/api/v1/admin/reports?period=&format=` | Daily / weekly / monthly report (JSON or CSV) |

`POST /stations`, `PUT /stations/:id`, `DELETE /stations/:id` and `PATCH /stations/:id/status` now
validate input. Deleting a station is blocked (409) while it has active charging sessions.

---

## 5. Where things live

| Area | File |
|---|---|
| Validation rules | `server/src/validation/station.schema.ts` |
| Operating rules (hours, admission, limits) | `server/src/services/stationRules.ts` |
| Dashboard calculations & reports | `server/src/services/analytics.ts` |
| Tests | `server/tests/*.test.ts` (unit + API tests on a temporary SQLite DB) |
| Station form | `client/src/components/station/StationFormModal.tsx` |
| Inventory / operations UI | `client/src/components/admin/` |
| Dashboard charts & panels | `client/src/components/admin/analytics/` |
| Dashboard page | `client/src/pages/AdminDashboardPage.tsx` |

Questions → ask Fares.
