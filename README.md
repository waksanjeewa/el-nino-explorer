# 🌀 El Niño Explorer

An interactive 3D globe for exploring and comparing El Niño (ENSO) events — sea-surface-temperature
patterns, the NOAA "Warm Episode Relationships" teleconnection map, regional impacts, and a live news feed.

**Live site:** _(GitHub Pages URL appears here after publishing)_

## Features
- **Interactive 3D globe** (Three.js) with the equatorial-Pacific warm tongue, drag/zoom/auto-rotate.
- **Historical comparison** — view two events side by side (e.g. **1877 vs 2026**) with linked/synced views.
- **Timeline animation** — watch each event build from onset → peak → decay.
- **NOAA teleconnection map** — soft, overlapping wet/dry/warm impact zones (Warm · Wet · Dry · Dry & Warm ·
  Wet & Cool · Wet & Warm) with toggleable region labels, showing impact is regional, not by country border.
- **Per-event impact markers** with hover details and a contextual "fly to region" focus card
  (incl. Africa detail from ICPAC · IGAD · FEWS NET).
- **"What is El Niño?" panel** — plain-language ENSO explainer with an ONI threshold chart.
- **Live El Niño news feed** with a curated, authoritative fallback.

## Events covered
1877–78 (Great El Niño · reconstructed), 1982–83, 1997–98, 2015–16, 2023–24, and the projected 2026–27 "super" event.

## Data sources
NOAA Climate Prediction Center (Oceanic Niño Index), NOAA Climate.gov, NASA / *Journal of Climate*
(Global Famine of 1876–78), IRI Columbia, WMO, ICPAC, IGAD and FEWS NET.

> The SST tongue and teleconnection zones are an accurate **schematic** of the canonical El Niño pattern,
> driven by published Niño 3.4 / ONI values — for visualization and education, not an operational forecast.

## Run locally
It's a static site. Any static server works:

```bash
node server.mjs      # then open http://localhost:8777
# or:  python3 -m http.server 8777
```

An internet connection is needed on first load (Three.js + Earth texture load from a CDN).

## Tech
Plain HTML/CSS/JS (ES modules) + [Three.js](https://threejs.org). No build step.

🤖 Built with [Claude Code](https://claude.com/claude-code)
