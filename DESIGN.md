---
name: Solis EV Charging Platform
description: Clean daylight electric vehicle charging locator, driver garage, and station operations console
colors:
  primary: "#0D7A52"
  primary-hover: "#0A6242"
  primary-soft: "#E8F5EF"
  canvas: "#F7F8F6"
  sidebar: "#EFF2EE"
  surface: "#FFFFFF"
  surface-hover: "#F3F5F2"
  border: "#E4E7E2"
  border-strong: "#C9D0C7"
  ink: "#11181C"
  ink-muted: "#526067"
  ink-subtle: "#64727A"
  route-blue: "#1D4ED8"
  warning-amber: "#9A4A06"
  danger-red: "#B91C1C"
typography:
  headline:
    fontFamily: "Sora, Public Sans, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Sora, Public Sans, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "-0.02em"
  numeral:
    fontFamily: "Sora, Public Sans, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
  xl: "16px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 14px"
  input:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "16px"
---

# Design System: Voltix EV Charging Platform

## Overview

**Creative North Star: "Daylight Wayfinding Instrument"**

Voltix is designed as a calm, high-legibility daylight workspace for EV drivers and station operators. Rather than mimicking dark neon dashboards, every surface pairs warm alabaster grounds with crisp white panels, hairline borders, and a single forest-emerald action voice so the interactive OpenStreetMap canvas and live operational telemetry lead without distraction.

Each screen enforces strict progressive disclosure: only the primary task sits in the main viewport, while secondary navigation lives in a slim left sidebar and detailed station controls open in a right-hand slide-over inspector drawer.

**Key Characteristics:**
- Daylight neutral palette tuned to harmonize with light OpenStreetMap cartography.
- Single restrained primary accent reserved for primary actions, active navigation, and availability states.
- Hairline `1px` borders and subtle tonal layering instead of glow shadows or decorative blur.
- Tabular numerals (`tabular-nums`) across all kW, kWh, SOC %, pricing, distance, and revenue figures.

## Colors

A restrained daylight palette built from warm-tinted neutrals, one deep forest-emerald brand accent, and state-only semantic hues.

### Primary
- **Forest Emerald** (`#0D7A52`): Primary CTAs, active navigation state, available station pins, charging progress ring, and positive CO₂/availability indicators. Hover deepens to **Deep Forest** (`#0A6242`); soft container fills use **Mint Mist** (`#E8F5EF`).

### Neutral
- **Warm Alabaster** (`#F7F8F6`): Global page canvas and default input fill.
- **Soft Stone** (`#EFF2EE`): Left navigation sidebar, filter bars, tab strips, and subtle pill backgrounds.
- **Pure Surface** (`#FFFFFF`): Cards, tables, drawers, popups, and modals.
- **Hairline Border** (`#E4E7E2`): Default `1px` structural dividers; hover/active borders step to **Strong Border** (`#C9D0C7`).
- **Carbon Slate** (`#11181C`): Primary headings, tabular figures, and active text.
- **Muted Graphite** (`#526067`) & **Subtle Slate** (`#64727A`): Secondary body copy, timestamps, and metadata labels.

### Semantic (State Only)
- **Route Blue** (`#1D4ED8`): OSRM driving route polyline, user location dot, and route action buttons.
- **Warning Amber** (`#9A4A06` on `#FEF3C7`): Busy station status, locked accounts, and warning alerts.
- **Danger Red** (`#B91C1C` on `#FEE2E2`): Offline/closed/out-of-service states, destructive buttons, and critical alerts.

### Named Rules
**The Purposeful Color & Selection Rule (formerly State-Only Color Rule).** Color outside the neutral ramp is earned by primary actions, active navigation and card selection (soft emerald tint `#E3F3EC` / `#EAF6F0`), primary power hierarchy (`kW` readouts), and live operational or plug-availability states (green/amber/red segmented battery bars, Available, Busy, Maintenance/Offline, Route). Soft botanical-tinted neutrals (`#F2F6F3`, `#F4F9F6`) are permitted to ground navigation and filter headers cohesively with `#0D7A52`. Never use neon glows, gradient text, or unmotivated decorative rainbow accents.

## Typography

**Display & Live Numerals Font (`font-display`):** Sora (`500`, `600`, `700`; fallback: `Public Sans, system-ui, sans-serif`)
**Body & UI Font (`font-sans`):** Public Sans (`400`, `500`, `600`, `700`; fallback: `system-ui, -apple-system, BlinkMacSystemFont, sans-serif`)

**Character:** Sora brings crisp, wide-aperture geometric instrument precision to headings, station titles, brand wordmark, and live numeric readouts (`kW`, free plug ratios, pricing, distance, SOC %), while Public Sans keeps addresses, filter controls, navigation labels, and descriptions calm and effortless to scan.

### Hierarchy
- **Headline** (`Sora 700`, `1.125rem–1.5rem`, `1.25` line-height, `-0.025em` tracking, `text-wrap: balance`): Page titles and brand wordmark.
- **Station Card Hierarchy (strict visual order):**
  1. **Station Name** (`Sora 700`, `15px` compact / `16px` grid, `-0.02em`, `#11181C`)
  2. **Max Power (`kW`)** (`Sora 700`, `14px` compact / `15px` grid, `tabular-nums`, `#095C3D`)
  3. **Free Plugs** (5-segment green/amber/red battery meter + `Sora 600`, `12px`, `tabular-nums`)
  4. **Price (`/kWh`)** (`Sora 500`, `11.5px–12px`, `tabular-nums`, `#4B6057`)
  5. **Address** (`Public Sans 400`, `11px–11.5px`, `#64727A` / `#3C6657` on selected tint)
- **Body** (`Public Sans 400`, `0.875rem`, `1.5` line-height, `text-wrap: pretty`): Descriptions, reviews, and helper text.
- **Label / Compact UI** (`Public Sans 500`, `0.75rem`, `1.4` line-height): Table headers, form labels, navigation links, and status badges.

### Named Rules
**The Tabular Data Rule.** Every dynamic figure (kW, kWh, SOC %, distance, price, revenue, counts, timestamps) uses `font-variant-numeric: tabular-nums` so live updates never jitter.

## Layout

- **Desktop App Shell:** Fixed `240px` left sidebar (`#EFF2EE` with `1px` right border `#E4E7E2`) paired with a fluid content canvas. Auth routes (`/login`, `/register`) omit the sidebar and center a `384px` card on `#F7F8F6`.
- **Map Workspace (`/` and `/explore`):** Full-viewport split layout — `370px` compact searchable station list on the left and full-height interactive Leaflet map on the right, with a `512px` right-hand slide-over inspector drawer on station selection.
- **Content & Admin Pages (`/stations`, `/trip-planner`, `/eco-impact`, `/admin`, `/super-admin`):** Fluid container capped at `1280px` with `24px–40px` horizontal padding and consistent `24px` vertical section spacing.
- **Mobile (`< 768px`):** Sidebar collapses behind a `56px` sticky top bar and opens as a left slide-over drawer.

## Elevation & Depth

Surfaces rely primarily on tonal contrast (`#F7F8F6` canvas → `#FFFFFF` panel) and `1px` hairline borders (`#E4E7E2`). Soft, offset shadows appear only on floating overlays (dropdowns, map popups, route HUD, slide-over drawers, and modals).

### Shadow Vocabulary
- **surface-sm** (`0 1px 2px rgba(17, 24, 28, 0.05)`): Active sidebar link and active segmented tab.
- **surface-md** (`0 4px 16px -2px rgba(17, 24, 28, 0.08), 0 1px 3px rgba(17, 24, 28, 0.04)`): Popovers and floating map route card.
- **surface-lg** (`0 16px 40px -8px rgba(17, 24, 28, 0.14), 0 2px 6px rgba(17, 24, 28, 0.06)`): Right slide-over drawer, modals, and map popups.

### Named Rules
**The Flat-At-Rest Rule.** Inline cards and tables carry zero drop shadow at rest; borders and tonal layers establish hierarchy.

## Shapes

Consistent, calm radii across the system: small pills/badges (`6px`), buttons and inputs (`8px`), cards and table containers (`12px`), and drawers/modals (`16px`). No oversized `24px`–`32px` pill cards.

## Components

### Buttons
- **Shape:** `8px` radius (`rounded-lg`), `12px` semibold label, `150ms` color transition.
- **Primary:** `#0D7A52` background, `#FFFFFF` text, hover `#0A6242`.
- **Secondary:** `#FFFFFF` background, `#11181C` text, `1px solid #E4E7E2`, hover `#F3F5F2`.
- **Destructive:** `#B91C1C` background, `#FFFFFF` text (or soft `#FEE2E2` pill for icon actions).

### Station Compact Row & Inspector Drawer
- Compact map-list rows lead with the station's max `kW` power as the boldest, largest figure, paired with status dot/badge, station name, address, min price/kWh, distance, and a 5-segment battery-style plug availability bar colored green, amber, or red alongside `{free}/{total} free`.
- Selected station cards carry a soft emerald tint (`#EAF6F0`) with `#0D7A52` border and emerald-derived secondary text.
- Clicking any row opens the `512px` right-hand slide-over inspector drawer containing Route/Maps/Share actions, charger Plug In controls, site details, and reviews.

### Inputs & Selects
- **Style:** `#F7F8F6` or `#FFFFFF` background transitioning cleanly on focus, `1px` hairline border, `8px` radius, `#0D7A52` focus border and `2px` focus-visible ring.

### Navigation
- Left vertical rail (`240px`) on soft sage-stone (`#F2F6F3`) with `13px` links; the active item uses a soft green tint (`#E3F3EC`) with a `#B7DFCE` border and deep forest `#095C3D` text and `#0D7A52` icon; active charging pill, demo persona switcher, and sign-out stay pinned at the rail footer.

## Do's and Don'ts

### Do:
- **Do** keep each page focused on one primary task and move secondary controls into the left sidebar, tabs, or the slide-over inspector drawer.
- **Do** pair every status color with an icon or explicit text label (`Available`, `Busy`, `Maintenance`, `Offline`, `Closed`).
- **Do** apply `tabular-nums` to every live measurement, price, count, and table column.

### Don't:
- **Don't** add eyebrow kickers or badge pills above page headings.
- **Don't** use neon glow shadows, gradient text, decorative glassmorphism, or emoji icons in place of `lucide-react` icons.
- **Don't** stack multiple full-width action buttons on every station list card.
