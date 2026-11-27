# ⚡ Voltix — Intelligent EV Charging Network & Platform

<div align="center">

![Voltix Hero Banner](https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1200&q=80)

**A clean, high-performance web platform for electric vehicle drivers and charging station operators.**
Featuring real-time telemetry, interactive geospatial station locator, live charging session simulation, intelligent EV route planning, and multi-tier role management.

[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React_18-20232A?style=flat-square&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-43853D?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=flat-square&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Leaflet](https://img.shields.io/badge/Leaflet-199900?style=flat-square&logo=leaflet&logoColor=white)](https://leafletjs.com/)

</div>

---

## 🌟 Key Highlights & Special Features

### 1. 🗺️ High-Contrast Dark CartoDB Interactive Map
- Custom glowing SVG map pins color-coded by real-time status:
  - 🟢 **Available** (Neon Emerald `#10B981`)
  - 🟡 **Busy / High Demand** (Amber `#F59E0B`)
  - 🔴 **Offline / Maintenance** (Slate Red)
- 1-click **"Locate Me"** geolocation to sort stations by exact road distance.
- Interactive fly-to animations and slide-over station inspectors.

### 2. ⚡ Live Interactive Charging Session Simulator
- Plug into any compatible connector (**CCS2, Tesla Supercharger, Type 2, CHAdeMO**).
- Dynamic SVG circular battery dial showing state-of-charge percentage (**SOC %**).
- Real-time energy transfer animation:
  - Live kW charging speed counter (up to 350 kW Ultra-DC)
  - Live delivered energy counter (**kWh**)
  - Dynamic billing cost calculation (**$/kWh**)
  - Real-time **CO₂ emissions prevented** tally (**kg CO₂**)
- Turnkey **Digital Charge Invoice Receipt** with celebratory completion animation.

### 3. 🛣️ Intelligent Intercity EV Route & Charging Planner
- Calculates highway energy consumption, battery capacity, and buffer margins.
- Preconfigured routes:
  - *Riyadh ➔ Qassim Corridor*
  - *Riyadh ➔ Dammam Highway*
  - *Riyadh ➔ Jeddah Coastline*
  - *Dubai ➔ Abu Dhabi Fastway*
- Recommends required liquid-cooled 350kW charging stops along the travel corridor, estimated arrival battery percentage, and turnaround charge time.

### 4. 🌿 Environmental Impact Dividend
- Personal driver garage dashboard tracking:
  - Total clean energy charged (kWh)
  - Net tailpipe greenhouse gas emissions eliminated (kg CO₂)
  - Equivalent trees planted calculation
  - Historical charging invoices

### 5. 👥 Triple Role-Based Access Hierarchy
- **👑 Super Admin**: Platform-wide master governance, global MWh delivered, network revenue, user role promotions/demotions, account suspension, and live audit trails.
- **🛠️ Station Admin (Manager)**: Operator telemetry console, live charger occupancy percentage, station creation/editing with coordinate presets, status toggles, and driver review reply desk.
- **🚗 Car Owner (Driver)**: Full interactive station locator, nearest station distance sorting, live charging session simulator, route planner, and review submissions.

---

## 🚀 Quick Start (Zero-Config Setup)

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher)
- [npm](https://www.npmjs.com/)

### 1. Installation
Run from the project root:
```bash
# Install root, backend, and frontend dependencies
npm run install:all
```

### 2. Database Initialization & Seeding
```bash
# Initialize SQLite database and seed with preconfigured stations and users
cd server
npm run prisma:push
npm run seed
cd ..
```

### 3. Run Development Environment
```bash
# Starts both Express API (:5000) and Vite React Frontend (:5173) concurrently
npm run dev
```

Visit **`http://localhost:5173`** in your browser!

---

## 🔑 Pre-Seeded Demo Accounts

To test and evaluate any persona immediately, use the **1-Click Quick Role Switcher** in the top navigation bar or log in with these credentials:

| Role | Email | Password | Pre-configured Vehicle |
| :--- | :--- | :--- | :--- |
| **👑 Super Admin** | `superadmin@voltix.io` | `password123` | Lucid Air Sapphire (118 kWh) |
| **🛠️ Station Admin** | `admin.riyadh@voltix.io` | `password123` | Porsche Taycan GTS (93.4 kWh) |
| **🚗 Car Owner** | `fahad@tesla.io` | `password123` | Tesla Model 3 LR (75 kWh) |
| **🚗 Car Owner** | `sarah@porsche.io` | `password123` | Hyundai Ioniq 5 AWD (77.4 kWh) |

---

## 🏗️ Architecture & Technology Stack

```
SE-project/
├── client/                     # React 18 + TypeScript + Vite Frontend
│   ├── src/
│   │   ├── components/         # Modular UI Components
│   │   │   ├── charging/       # Live Charging Session Modal & Circular Gauge
│   │   │   ├── layout/         # Sleek Glassmorphic Navbar & Footer
│   │   │   ├── map/            # Leaflet Map & Custom SVG Status Pins
│   │   │   ├── station/        # Dribbble-style Cards & Inspector Modals
│   │   │   └── trip/           # AI Route & Highway Corridor Planner
│   │   ├── pages/              # Route Pages (Home, Explore, Stations, Eco, Admin, SuperAdmin, Auth)
│   │   ├── services/           # Axios API Client with JWT Bearer Interceptors
│   │   ├── store/              # Zustand Stores (AuthStore, ChargingStore)
│   │   └── types/              # Full TypeScript Data Interfaces
│   └── package.json
│
├── server/                     # Node.js + Express + TypeScript Backend
│   ├── prisma/
│   │   ├── schema.prisma       # Prisma ORM Schema (SQLite / PostgreSQL ready)
│   │   └── dev.db              # Portable Local Database
│   ├── src/
│   │   ├── controllers/        # Business Logic Controllers
│   │   ├── middleware/         # Auth JWT verification & Role guards
│   │   ├── routes/             # RESTful API Endpoints
│   │   ├── seed/               # High-fidelity realistic seed data
│   │   ├── utils/              # Haversine distance, crypto, JWT
│   │   └── index.ts            # Express App Bootstrap & Health Checks
│   └── package.json
│
├── package.json                # Root Concurrently Runner
└── README.md                   # Complete Platform Documentation
```

---

## 📡 Core API Endpoints

### Authentication & Roles (`/api/v1/auth`)
- `POST /register` — Register new EV driver
- `POST /login` — Standard JWT authentication
- `GET /demo/:role` — 1-click instant demo login (`superadmin`, `admin`, `user`)
- `GET /profile` — Authenticated user profile and garage telemetry
- `PUT /profile` — Update driver parameters (battery kWh, range, vehicle model)

### Charging Stations (`/api/v1/stations`)
- `GET /` — List stations with filter support (`city`, `connectorType`, `minPower`, `userLat`, `userLng`)
- `GET /nearest` — Geolocation proximity search (returns nearest stations sorted by km)
- `GET /:id` — Detailed station specifications, connectors, and driver reviews
- `POST /` — Provision new charging hub *(Admin / Super Admin)*
- `PUT /:id` — Update station specifications *(Admin / Super Admin)*
- `PATCH /:id/status` — Live status toggle: AVAILABLE, BUSY, OFFLINE, MAINTENANCE *(Admin)*
- `DELETE /:id` — Decommission station (blocked while sessions are active) *(Admin / Super Admin)*
- `PATCH /:id/maintenance` — Maintenance mode toggle `{ enabled, reason }` (Active ⇄ Out of Service) *(Admin)*
- `PUT /:id/operations` — Operating schedule & session thresholds (hours, days, max concurrent sessions, max duration, max kWh) *(Admin)*
- `PUT /:id/pricing` — Per-kWh tariffs: `{ flatPricePerKwh }` and/or per-connector prices *(Admin)*
- `PATCH /:id/connectors/:connectorId/availability` — Charger availability override (`OUT_OF_SERVICE` / free plug count) *(Admin)*

All write endpoints validate input (see `server/src/validation/station.schema.ts`) and return `400` with `errors: [{ field, message }]`.

### Charging Sessions & Telemetry (`/api/v1/sessions`)
- `POST /start` — Connect vehicle and begin charging session
- `PATCH /:id/telemetry` — Live telemetry sync (SOC %, kWh delivered, cost, CO₂ saved)
- `POST /:id/stop` — Disconnect and generate digital invoice receipt
- `GET /active` — Retrieve driver's currently active charging session
- `GET /history` — Historical charging session ledger

### Smart EV Route Planner (`/api/v1/trip`)
- `POST /plan` — Calculates highway route, consumption, and optimal fast-charge stops

### Administration Portals
- `GET /api/v1/admin/dashboard` — Station manager telemetry, occupancy, and revenue
- `GET /api/v1/admin/analytics` — Live KPIs, peak-hour utilisation, station occupancy, performance summary and outage/incident alerts
- `GET /api/v1/admin/reports?period=daily|weekly|monthly&format=json|csv` — Periodic report export
- `GET /api/v1/superadmin/overview` — Platform-wide macro KPIs and energy counters
- `GET /api/v1/superadmin/users` — User management directory
- `PATCH /api/v1/superadmin/users/:id/role` — Update role permissions (`USER`, `ADMIN`, `SUPER_ADMIN`)
- `PATCH /api/v1/superadmin/users/:id/status` — Suspend or activate driver accounts

### Running the backend tests
```bash
cd server
npm test   # vitest — unit tests + API integration tests on a throw-away SQLite DB
```

---

## 🎨 Design Philosophy
Inspired by modern Dribbble electric vehicle dashboards:
- Deep obsidian backdrop (`#080C14`) with glassmorphic cards (`#0F1626`).
- Vibrant energy accents: **Neon Emerald** (`#10B981`) and **Electric Cyan** (`#06B6D4`).
- Subtle micro-interactions, smooth rounded cards, and responsive controls designed for desktop, tablet, and mobile screens.

---

## 📄 License
This project was developed for Software Engineering (SE-project). All rights reserved.
