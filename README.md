# VelvetPaw

**VelvetPaw** is a tactile, warm feline health, medication, preventive care, and weight trend log built with an interactive two-stage card-deck experience.

## Features

- **Stage 1 — Interactive Paw Splash Gate (`/`)**: Sculptural cat paw on a warm oat cream canvas with ambient dust/whisker motes, idle breathing pulse, 3D cursor-tracking tilt, toe-bean hover lift, ripple rings, radial portal unlock transition, and synthesized meow/purr sound effects.
- **Post-Gate Multi-Pet Hub & `Others +` Support**: Every visitor starts fresh in their own browser `localStorage` (`velvetpaw_store_v1`) with no forced default pet. Add and switch between multiple pets of any kind (`Cat`, `Dog`, `Rabbit`, `Bird`, `Hamster`, `Reptile`, `Guinea Pig`, or **`Others +`** custom pet input).
- **Procedural Sound Effects Engine**: Tactile Web Audio API sound effects (animal chirps/meows, purr rumble, card-swiping whoosh, tap pops, and success chimes) with a persisted **Sound On / Muted** toggle.
- **Stage 2 — 5-Page Stacked Card Deck**: Full-viewport (`100dvh`) vertical `scroll-snap-type: y mandatory` deck with Framer Motion depth scaling, floating **Paw Navigation Dock**, **Return to Paw Gate** button, **Pet Switcher**, and **`+ Quick Log`** speed-dial:
  1. **Pet Identity & Daily Pulse**: Circular portrait with wiggling SVG cat ears, auto-calculated age, click-to-copy microchip ID toast, and interactive KPI pills.
  2. **Weight Trend & Feline Health Drift Radar**: Recharts weight curve with sage target band, custom paw-shaped markers, timeframe tabs (`1M`, `3M`, `6M`, `1Y`, `ALL`), >= 5% rolling 30-day drift alert banner, and inline edit/delete history.
  3. **Preventive Care & Vaccine Countdown**: 2-column care cards with animated progress rings, urgency badges, corner paw watermark, and one-click **Mark Done & Roll Forward**.
  4. **Medication, Diet & Symptom Journal**: Active medication dose tracker with spring checkmark morph, filterable timeline (`All`, `Medications`, `Symptoms`, `Diet`), and interactive **Before / After Photo Compare Slider**.
  5. **Vet Visit Command Center & Print Report**: Live clinical preview with toggleable sections, `@media print` ink-friendly **Print / Save PDF** sheet, and **Export / Restore JSON Backup**.
- **Per-User `localStorage` + Offline Cache**: All pets, weight logs, care events, medications, doses, photos, and preferences persist in each user's `localStorage` (plus Dexie.js IndexedDB mirror) so progress is never lost across refreshes.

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
