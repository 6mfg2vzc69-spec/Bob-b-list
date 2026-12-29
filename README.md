# Bob’s List — v2026.12.29-4

UK seasonal produce intelligence + practical grocery shopping list. Installable PWA.

## What’s in this release

### v4
- Quick add files known items in the right aisle and keeps what you typed; Enter only takes a suggestion you have highlighted.
- Suggestions no longer cover the Add button.
- One catalogue entry per product; saved lists are migrated.
- List rows have one edit button (aisle, favourite, remove).
- Open produce cards and the Done section stay open.
- 44px touch targets, 16px form controls, source names on cards.
- No reload on first visit; assets are versioned.

**Releasing:** when any asset changes, including `data.js`, bump `?v=` in `index.html`, and `VERSION` and `CACHE_NAME` in `sw.js`.

### Fixes from senior review (v3)
- **Service worker** — navigation offline fallback tries matching the request, then `./index.html`, then `./`; core assets are required on install, icons are best-effort; cache name `bobs-list-v2026.12.29-3`; `controllerchange` toast + reload on update.
- **Nav active state** — Evidence (`sourcesScreen`) no longer leaves a stale bottom-tab highlighted; single `data-screen` listener.
- **List dedupe** — post-migration merge of duplicate produceIds / names (e.g. pear + pears); `aisleMap` now persists aisle overrides.
- **Autocomplete** — ArrowUp / ArrowDown highlight suggestions; Enter selects highlighted or first.
- **CSS** — removed duplicate `background` / `width` declarations on produce cards and paste field.
- **Manifest** — clearer description string.

### Earlier fixes (v2)
- **DOM / CSS / JS alignment** — produce cards, dialogs, list colouring and “hidden” state share one structure.
- **Safe rendering** — `createElement` / `textContent` instead of `innerHTML` templates.
- **Non-mutating produce merge** — canonical `PRODUCE` array; original `BOBS_DATA` untouched.
- **Hide / restore** — per-card hide; restore only when needed.

### Unchanged
- Research dataset (`data.js`) and source register.
- Local-storage migration from v1–v3 keys into v4.
- Autocomplete catalogue, aisle grouping, paste-list flow, organic / origins / evidence screens.

## Files

| File | Role |
|------|------|
| `index.html` | App shell, navigation, dialogs |
| `styles.css` | Mobile-first styles (cards, sheets, list, nav) |
| `app.js` | Behaviour, catalogue, list state |
| `data.js` | 146-item research-backed produce dataset + sources |
| `manifest.json` | PWA manifest |
| `sw.js` | Offline cache |
| `*.png` | Icons (192 / 512 / maskable / apple-touch) |

## Run locally

```bash
python -m http.server 8000
```

Open `http://localhost:8000`. A static server is required so the service worker and relative asset paths work.

## Research guardrails (unchanged)

- Dataset is a research-backed **draft**, not a live retailer feed.
- Import partners are **not** quality or sustainability rankings.
- Month-specific origins marked “unverified” / “draft-origin-lead” must be checked against the pack label.
- Organic priority is a purchasing-budget signal based on multiple-residue prevalence, **not** a food-safety rating.
- Always prefer the labelled origin and production method when shopping.

## Deploy

Upload the entire folder, replacing the previous `index.html`, `styles.css`, `app.js`, `data.js`, `manifest.json` and `sw.js` together. Keep icon paths identical. The new cache name forces a clean asset refresh.
