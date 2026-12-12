# Solis — EV Charging Station Network & Management Platform

<div align="center">

![Solis EV Charging Banner](https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1200&q=80)

**A clean daylight web platform for EV drivers, charging station operators, and network administrators across Saudi Arabia.**  
Live OpenStreetMap wayfinding, 24 pre-seeded charging hubs (23 across Saudi Arabia), real-time charging simulation, intercity corridor trip planning, driver garage management, and multi-tier role-based governance.

[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React_18-20232A?style=flat-square&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-43853D?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=flat-square&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-0D7A52?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Leaflet](https://img.shields.io/badge/Leaflet-199900?style=flat-square&logo=leaflet&logoColor=white)](https://leafletjs.com/)
[![Vitest](https://img.shields.io/badge/Tests-117_Passing-0D7A52?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)

</div>

---

## Key Features

### 1. Daylight Interactive Map & 24 Charging Hubs (23 in Saudi Arabia)
- **Custom Free-Plug Map Pins:** Sculpted teardrop SVG pins display the live number of open plugs directly on the map, color-coded by operational status:
  - **Available** — Forest Emerald (`#0D7A52`)
  - **Busy / High Demand** — Warm Amber (`#D97706`)
  - **Offline / Maintenance / Closed** — Signal Red (`#DC2626`)
  - Selected pins scale up with a subtle pulsing beacon (`prefers-reduced-motion` aware).
- **Real Saudi Network Coverage:** Pre-seeded with **24 hubs** (**23 in Saudi Arabia** from **EVIQ**, **Electromin**, and **SASCO** highway corridors across Riyadh, Jeddah, Dammam, Al Khobar, Makkah, Madinah, Buraidah, Al-Ahsa, Taif, Abha, Al Majma’ah, and Al-Quwayiyah, plus Downtown Dubai).
- **Rich Station Cards & Slide-Over Inspector:** Compact cards show a clear 5-level hierarchy (**station name → kW → 5-segment battery plug meter → price/kWh → address**) and open a `512px` right-hand drawer with plug-in controls, **OSRM driving routes**, shareable links, hours, and driver reviews.
- **Nearest & Multi-Filter Search:** 1-click **Nearest** geolocation sorting, city/plug/150kW+ filters, marker clustering (`leaflet.markercluster`), and a mobile `List | Map` toggle.

### 2. Live Charging Session Simulator
- Start live sessions on any operational plug (**CCS2, Tesla Supercharger, Type 2, CHAdeMO, GB/T**).
- Real-time SOC % progress, delivered energy (**kWh**), live power (**kW**), dynamic tariff billing (**$/kWh**), and **CO₂ emissions avoided** synced continuously to the backend.
- Generates a complete session invoice receipt upon completion and updates plug availability and driver history immediately.

### 3. Intercity Saudi EV Trip Planner
- Calculates trip distance, initial driving range, charging duration, and highway fast-charge stops based on vehicle battery capacity, efficiency, and departure SOC %.
- Verified Saudi highway corridors with real charging stops:
  - **Riyadh → Qassim** (via *Al Majma’ah* Route 65)
  - **Riyadh → Dammam** (via *ROSHN Front* & *SASCO Judah* Hwy 40)
  - **Riyadh → Jeddah** (via *Al-Quwayiyah*, *Halban*, & *Al-Muwayh* Hwy 40)
  - **Dubai → Abu Dhabi Fastway**

### 4. My Garage & Sidebar "Your Car" Card
- Full **Vehicle CRUD** (`/eco-impact`): add, edit, delete, and mark a primary EV (make, model, year, license plate, battery kWh, range km, connector type).
- Compact **"Your car"** card pinned in the left navigation sidebar displaying the driver's primary EV name, plug type, and range (or a quick prompt to add one in My Garage).
- Environmental impact metrics (kWh charged, kg CO₂ avoided, tree equivalent, total spend) and full charging history ledger.

### 5. Triple Role-Based Access & Security Governance
- **Car Owner (`USER`):** Live Map, Station Directory, Trip Planner, My Garage (vehicles + history + CO₂), live charging sessions, favorites, and reviews.
- **Station Admin (`ADMIN`):** Station Console (`/admin`) with live KPIs, peak-hour utilization charts, occupancy & performance tables, outage alerts, station CRUD with technical validation, maintenance mode, operating schedules, session limits, flat/per-connector pricing, availability overrides, review moderation (reply/delete), and **CSV/JSON report exports**.
- **Super Admin (`SUPER_ADMIN`):** Platform Control (`/super-admin`) with global network metrics, user/admin creation & role management, account suspension/activation, failed-login lockout unlock, admin password resets, configurable security & platform settings, and a searchable administrative **Activity Audit Log**.

---

## Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) v18+
- npm

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Initialize & Seed Database
```bash
cd server
npm run prisma:push
npm run seed
cd ..
```

### 3. Run Locally (Dev)
```bash
# Starts Express API (http://localhost:5000) and Vite React app (http://localhost:5173)
npm run dev
```

Open **`http://localhost:5173`** in your browser.

### 4. Build & Test
```bash
# Production build (server + client)
npm run build

# Full Vitest backend unit & integration test suite (117 tests)
cd server && npm test
```

---

## Public Deployment & Security Ready

Solis is configured for public use with zero demo shortcuts and zero hardcoded credentials:
- **No Demo Bypass:** Passwordless `/auth/demo/:role` endpoints, auto-demo sign-in, and sidebar demo role switchers have been removed. Visitors browse the Live Map, Stations, and Trip Planner as guests and sign in or create their own account to charge, save vehicles, or post reviews.
- **Fail-Fast JWT Secret:** `JWT_SECRET` is read strictly from the environment with no hardcoded fallback; the server refuses to start if it is missing (or shorter than 32 characters in production).
- **Strong Seed Credentials:** `npm run seed` reads optional `SEED_SUPERADMIN_PASSWORD`, `SEED_ADMIN_PASSWORD`, and `SEED_DRIVER_PASSWORD` from the environment, or generates cryptographically random strong passwords and prints them once to stdout — no default passwords are stored in code or documentation.
- **Auth Protections:** Password hashing (`bcryptjs`), Zod validation, failed-login lockout policy, IP rate limiting on `/auth/login` and `/auth/register`, and JWT session expiration.
- **HTTP Hardening:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `1 MB` JSON body cap, `x-powered-by` disabled, and configurable `CORS_ORIGIN`.

### Required Production Environment Variables
```bash
# Generate a strong JWT secret (64 hex chars)
openssl rand -hex 32
```
Set `JWT_SECRET` and `CORS_ORIGIN` in `server/.env` (or your hosting provider's secrets) before starting the server. Optionally set `SEED_SUPERADMIN_EMAIL` and `SEED_SUPERADMIN_PASSWORD` before running `npm run seed`.

---

## Project Structure

```text
SE-project/
├── client/                     # React 18 + TypeScript + Vite + Tailwind CSS
│   ├── src/
│   │   ├── components/
│   │   │   ├── admin/          # Analytics charts, inventory, operations & status badges
│   │   │   ├── charging/       # Live Charging Session modal & telemetry gauge
│   │   │   ├── layout/         # Solis BrandMark SVG & daylight left sidebar Navbar
│   │   │   ├── map/            # Leaflet daylight map, free-plug pins & OSRM routes
│   │   │   ├── station/        # Station cards (battery meter), detail drawer & form modal
│   │   │   └── trip/           # Intercity EV route planner modal
│   │   ├── hooks/              # OSRM station routing hook
│   │   ├── pages/              # Home, Explore, Stations, TripPlanner, EcoImpact, Admin, SuperAdmin, Auth
│   │   ├── services/           # Axios API client & routing client
│   │   ├── store/              # Zustand stores (authStore, chargingStore)
│   │   └── types/              # Shared TypeScript interfaces
│   └── package.json
├── server/                     # Node.js + Express + Prisma + TypeScript
│   ├── prisma/
│   │   ├── schema.prisma       # Users, Vehicles, Stations, Connectors, Sessions, Reviews, Settings, ActivityLog
│   │   └── dev.db              # Local SQLite database
│   ├── src/
│   │   ├── controllers/        # Auth, Stations, Sessions, Vehicles, Trip, Reviews, Admin, SuperAdmin
│   │   ├── middleware/         # JWT auth, lockout enforcement & RBAC guards
│   │   ├── routes/             # Versioned /api/v1 REST routes
│   │   ├── services/           # Analytics, activity audit logger & station rules
│   │   ├── validation/         # Zod request schemas (auth, stations)
│   │   └── seed/               # 24 seeded stations (23 Saudi hubs), users, vehicles & sessions
│   └── tests/                  # 6 Vitest suites (117 unit & API integration tests)
├── DESIGN.md                   # Clean Daylight Mobility design system specification
├── PRODUCT.md                  # Product purpose, personas & principles
└── package.json                # Root workspace scripts
```

---

## Core API Endpoints (`/api/v1`)

### Auth & Security (`/auth`)
- `POST /register` · `POST /login` (rate-limited + failed-attempt lockout) · `POST /logout`
- `GET /profile` · `PUT /profile`

### Driver Vehicles (`/vehicles`)
- `GET /` · `POST /` · `PUT /:id` · `DELETE /:id`

### Charging Stations (`/stations`)
- `GET /` (`q`, `city`, `connectorType`, `minPower`, `userLat`, `userLng`) · `GET /nearest` · `GET /:id`
- `POST /` · `PUT /:id` · `DELETE /:id` *(Admin / Super Admin)*
- `PATCH /:id/status` · `PATCH /:id/maintenance` · `PUT /:id/operations` · `PUT /:id/pricing` · `PATCH /:id/connectors/:connectorId/availability` *(Admin)*

### Reviews (`/reviews`)
- `POST /stations/:stationId` · `PATCH /:id/reply` *(Admin)* · `DELETE /:id` *(Owner / Admin)*

### Charging Sessions (`/sessions`)
- `POST /start` · `PATCH /:id/telemetry` · `POST /:id/stop` · `GET /active` · `GET /history`

### Trip Planner (`/trip`)
- `POST /plan` — Intercity range calculation and highway fast-charge stop recommendations

### Admin & Super Admin (`/admin`, `/superadmin`)
- `GET /admin/dashboard` · `GET /admin/analytics` · `GET /admin/reports?period=daily|weekly|monthly&format=json|csv`
- `GET /superadmin/overview` · `GET /superadmin/users` · `POST /superadmin/users`
- `PATCH /superadmin/users/:id/role` · `PATCH /superadmin/users/:id/status` · `POST /superadmin/users/:id/unlock` · `POST /superadmin/users/:id/reset-password` · `DELETE /superadmin/users/:id`
- `GET /superadmin/settings` · `PUT /superadmin/settings` · `GET /superadmin/activity-log`

---

## Design System — Clean Daylight Mobility

Full visual specification is documented in [DESIGN.md](./DESIGN.md):
- **Palette:** Warm Alabaster canvas (`#F7F8F6`), botanical sage sidebar (`#F1F6F3`), crisp white `1px`-bordered cards (`#FFFFFF`), carbon slate ink (`#11181C`), Forest Emerald brand primary (`#0D7A52`), and semantic availability hues (Green / Amber / Red / Route Blue).
- **Typography:** **Sora** for headings, station titles, and live `tabular-nums` measurements (`kW`, free plugs, prices, range); **Public Sans** for addresses, controls, and UI copy.
- **Motion:** Subtle, GPU-composited card entrance stagger, gentle selected-pin pulse, and smooth plug-meter transitions with full `prefers-reduced-motion` support.

---

## License

Developed for Software Engineering (`SE-project`). All rights reserved.
