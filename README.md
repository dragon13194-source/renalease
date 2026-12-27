# RenalEase

A local-first, privacy-respecting Dialysis Companion PWA for **Hemodialysis (HD)** and **Peritoneal Dialysis (PD)** patients. Built with React 18, TypeScript, Vite, Tailwind CSS, Recharts, and jsPDF—with **zero backend calls, zero analytics, and zero hard-coded medical limits**.

> **Important:** RenalEase is a personal tracking logbook only. It does not provide medical advice, diagnosis, or treatment recommendations. Always follow the exact targets from your nephrologist or renal dietitian.

## 1. Quick Start

```bash
npm run dev
```

Additional commands:
- `npm test` — Run the Vitest unit & integration test suite (`npx vitest run`)
- `npm run build` — Type-check (`tsc`) and create a production PWA build

## 2. Test Instantly with Sample Data

1. Start the app with `npm run dev` and open the local URL shown in your terminal.
2. Check the mandatory plain-language disclaimer box and tap **I Understand & Continue**, then tap **Skip for Now** (or enter custom targets).
3. Tap the **Profile** tab in the bottom navigation bar.
4. Scroll to **Sample Data & Reset** and tap **Load Sample Data**.
5. Explore all 4 tabs with realistic 30-day HD & PD logs, daily fluid/nutrient progress bars, 6-month lab trends, medications, and the giant-text **Emergency View** (on the **Labs** tab).
6. Tap **Clear All Data** anytime (or click **UNDO** in the 6-second bottom toast) to reset cleanly.

## 3. Bad Visibility Mode & Doctor Visit PDF Export

- **Toggle Bad Visibility ("Big Text") Mode:** Tap the **Big Text** button (Eye icon) in the top-right header at any time to cycle through:
  1. **Standard** — Calm, readable default theme
  2. **HC Dark** — Pure black (`#000000`) background, white (`#FFFFFF`) text, yellow (`#FFD600`) accents, +35% root text scaling, thick solid borders, single-column layout, and 56px–64px+ touch targets
  3. **HC Light** — Pure white (`#FFFFFF`) background, black (`#000000`) text, high-contrast blue (`#0033CC`) accents, +35% root text scaling, thick borders, and single-column layout
- **Test the 1-Page "Doctor Visit" PDF Export:**
  1. Open the **Profile** tab.
  2. Tap **Export 1-Page "Doctor Visit" PDF** under **Doctor Visit Summary & Backup**.
  3. A single-page `RenalEase-Doctor-Visit-Summary-YYYY-MM-DD.pdf` downloads immediately with 30-day fluid/nutrient averages, weight swings, BP trends, recent sessions, symptoms, latest labs, and active medications.
  4. You can also export a CSV spreadsheet or download/restore a full JSON backup right below it.

## 4. Offline Android APK (Capacitor + Health Connect + Galaxy Watch)

RenalEase v1.1.0 includes a native Capacitor Android app under `android/` with:
- **Google Health Connect** local sync bridging Samsung Health & Galaxy Watch (Weight, Blood Pressure, Heart Rate, Hydration read/write).
- **Interactive Phone & Galaxy Watch Fluid Quick-Log Notifications** with 3 customizable quick-add buttons, pinned shade mode, and optional daytime reminders.
- **Native Downloads saving** for Doctor Visit PDF, CSV, and JSON backups.

```bash
npm run build:apk
```

The signed debug APK outputs to `android/app/build/outputs/apk/debug/app-debug.apk`.


