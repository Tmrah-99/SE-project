---
version: 1
slug: "client-src-app-tsx"
primary_target: "client/src/App.tsx"
related_targets: ["client/src/pages/HomePage.tsx","client/src/pages/AdminDashboardPage.tsx","client/src/pages/SuperAdminPage.tsx"]
---

# Surface Brief — Voltix (ChargeSpot) Web Application

- **Mode:** Operate
- **Scope:** Full web application shell and primary routes (`client/src/App.tsx`, `Navbar.tsx`, `HomePage.tsx`, `ExplorePage.tsx`, `StationsListPage.tsx`, `EcoImpactPage.tsx`, `TripPlannerPage.tsx`, `AdminDashboardPage.tsx`, `SuperAdminPage.tsx`, `LoginPage.tsx`, `RegisterPage.tsx`, and modals/drawers).
- **Audience & Jobs:** EV drivers discovering/routing/charging/managing vehicles; Station Admins managing hubs, tariffs, schedules, analytics & reviews; Super Admins managing accounts, security, settings & audit logs.
- **Constraints:** Preserve 100% of existing API integration, Zustand stores, route paths, RBAC guards, and 117 passing backend tests.

## Direction contract

- **THESIS:** A calm, daylight EV charging workspace where every screen presents only its primary task and hides secondary actions in a slim left navigation rail or right-hand detail drawer — refusing dark neon-glow Dribbble clutter and stacked button walls on cards.
- **OWN-WORLD:** Warm alabaster canvas (`#F7F8F6`), crisp white `1px`-bordered surfaces (`#FFFFFF` / `#E4E7E2`), soft stone left sidebar & toolbars (`#EFF2EE`), deep carbon slate ink (`#11181C`), muted graphite secondary text (`#526067`), and a single restrained forest emerald accent (`#0D7A52`) with state-only semantic pills, `Public Sans` typography with `tabular-nums`, zero neon glows, zero eyebrow kickers, and zero emoji icons.
- **STORY:** Drivers immediately see live stations alongside the daylight map, click any station to inspect plugs/route/share/plug-in from a crisp right slide-over drawer, and manage vehicles & history in My Garage; Admins and Super Admins operate clean tabular consoles with zero visual noise.
- **FIRST VIEWPORT:** Left `240px` stone sidebar (`#EFF2EE`) with role-scoped navigation and compact persona switcher at the bottom; main viewport opens directly into the split station list + full-height OpenStreetMap canvas with a single compact search/filter bar at the top and zero bulky hero banners.
- **FORM:** `seed: none (pinned)` — user pinned: "one seems better, but what are the colers? and i want it to be too clean! put only the needed things in each pages, the other maybe be in side list or other lest." + "ok. do it, then check it and do full test to make sure it's functional."
- **FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
