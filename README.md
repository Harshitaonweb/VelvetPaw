# VelvetPaw

**VelvetPaw** is a tactile, warm feline health, medication, preventive care, and weight trend log built with an interactive two-stage card-deck experience.

## Features

- **Stage 1 — Interactive Paw Splash Gate (`/`)**: Sculptural cat paw on a warm oat cream canvas with idle toe-bean breathing pulse, 3D cursor-tracking tilt, toe-bean hover lift, ripple rings, and radial portal unlock transition.
- **Stage 2 — 5-Page Stacked Card Deck**: Full-viewport (`100dvh`) vertical `scroll-snap-type: y mandatory` deck with Framer Motion depth scaling, floating **Paw Navigation Dock**, **Return to Paw Gate** button, and **`+` Quick Log** speed-dial:
  1. **Pet Identity & Daily Pulse**: Circular portrait with wiggling SVG cat ears, auto-calculated age, click-to-copy microchip ID toast, and interactive KPI pills.
  2. **Weight Trend & Feline Health Drift Radar**: Recharts weight curve with sage target band, custom paw-shaped markers, timeframe tabs (`1M`, `3M`, `6M`, `1Y`, `ALL`), >= 5% rolling 30-day drift alert banner, and inline edit/delete history.
  3. **Preventive Care & Vaccine Countdown**: 2-column care cards with animated progress rings, urgency badges, corner paw watermark, and one-click **Mark Done & Roll Forward**.
  4. **Medication, Diet & Symptom Journal**: Active medication dose tracker with spring checkmark morph, filterable timeline (`All`, `Medications`, `Symptoms`, `Diet`), and interactive **Before / After Photo Compare Slider**.
  5. **Vet Visit Command Center & Print Report**: Live clinical preview with toggleable sections, `@media print` ink-friendly **Print / Save PDF** sheet, and **Export / Restore JSON Backup**.
- **Offline Cache**: Dexie.js (IndexedDB) caches pet logs locally so records remain viewable offline.

## Local Setup & Startup

### 1. Install Dependencies & Seed Database
```bash
npm run setup
```
This installs root, `server/`, and `client/` packages, pushes the SQLite schema via Prisma, and seeds realistic demo data for **Mochi** (including 6 months of weight logs, drift detection, care events, active medications, and before/after symptom images).

### 2. Run Development Servers
```bash
npm run dev
```
- **Frontend (Vite):** `http://localhost:5173`
- **Backend API (Express + Prisma + SQLite):** `http://localhost:3001`

### 3. Production Build Check
```bash
npm run build
```
