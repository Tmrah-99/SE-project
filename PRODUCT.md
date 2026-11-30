# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **EV Drivers (Car Owners):** Electric vehicle drivers in Saudi Arabia and the UAE locating nearby fast chargers, checking live plug availability and opening hours, routing to stations, managing their registered EVs, planning intercity trips, and tracking charging sessions & CO₂ impact.
- **Station Admins (Operators):** Charging hub managers responsible for registering and updating stations, configuring connectors/tariffs/operating hours/session limits, toggling maintenance mode, monitoring live KPIs and outage alerts, exporting periodic CSV reports, and moderating driver reviews.
- **Super Admins (Platform Governance):** Network owners managing user and admin accounts, role assignments, account lockouts and password resets, platform-wide security settings, and the administrative activity audit log.

## Product Purpose

ChargeSpot (Voltix) is a centralized Electric Vehicle Charging Station Management System that combines driver station discovery, live charging session management, and trip planning with full operator telemetry, station control, and platform governance in one web application.

## Positioning

Unlike driver-only discovery maps or closed hardware-vendor apps, ChargeSpot (Voltix) unites real-time driver navigation and charging workflows with station-level operational rules (schedules, maintenance, tariff locking, capacity caps) and multi-tier administrative governance.

## Operating Context

- Used on desktop and mobile browsers in daylight and on-the-go driving/office conditions, as well as live academic/stakeholder demonstrations.
- Real-time Leaflet + OpenStreetMap map with OSRM driving routes, live SQLite/Prisma backend API, and 1-click demo persona switching for rapid role evaluation.
- Strict role-based UI separation: Admin and Super Admin views never expose vehicle profiles or driver charging controls; Driver views never expose station management or governance consoles.

## Capabilities and Constraints

- Full-stack React 18 + Vite + Tailwind CSS + TypeScript frontend (`client/`) backed by Express + Prisma + SQLite (`server/`).
- All backend API contracts, Zustand stores (`authStore`, `chargingStore`), routing paths (`/`, `/explore`, `/stations`, `/trip-planner`, `/eco-impact`, `/admin`, `/super-admin`, `/login`, `/register`), and 117 automated backend tests must remain 100% functional without regressions.
- Charging slot reservations (`UC-08`, `UC-09`) and payment gateway processing (`UC-12`) are explicitly marked Planned for a future release and must not be fabricated as active features.

## Brand Commitments

- Brand name in UI: **Voltix** (ChargeSpot EV Network).
- User-pinned visual direction: Ultra-clean **Clean Daylight Mobility** aesthetic — warm alabaster canvas (`#F7F8F6`), crisp white elevated surfaces (`#FFFFFF`) with `1px` `#E4E7E2` hairline borders, soft stone left sidebar (`#EFF2EE`), deep carbon slate ink (`#11181C`), muted graphite secondary ink (`#526067`), refined forest emerald primary accent (`#0D7A52`), zero neon glows, and strict progressive disclosure ("only the needed things on each page, secondary controls in sidebar or slide-over drawers").

## Evidence on Hand

- Seeded realistic stations across Riyadh, Al Majma'ah, Jeddah, and Dubai with connectors, reviews, vehicles, sessions, system settings, and activity logs (`server/src/seed/seed.ts`).
- 117 passing automated Vitest unit and integration tests (`server/tests/*.test.ts`).

## Product Principles

1. **Task clarity over visual noise:** Every page shows only what the user needs for its primary job; secondary actions live in the left sidebar, tabs, or slide-over drawers.
2. **Honest real-time state:** Status indicators (Available, Busy, Maintenance, Offline, Closed) and telemetry numbers must reflect live database state without fabricated fallbacks.
3. **Strict role boundaries:** Drivers, Station Admins, and Super Admins each get focused workspaces tailored to their responsibilities.
4. **Earned familiarity:** Standard web patterns (left rail, hairline tables, crisp forms, clear focus/hover/disabled states) make the tool disappear into the task.

## Accessibility & Inclusion

- Maintain WCAG AA contrast on all text, status badges, inputs, and buttons on light surfaces, plus clear keyboard focus rings and semantic ARIA labels.
