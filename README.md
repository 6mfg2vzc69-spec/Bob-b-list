# Bob’s List — updated application

## What is included (v3)
- `index.html` — application structure and navigation
- `styles.css` — responsive mobile-first visual design
- `app.js` — seasonal browsing, search, filters, evidence views and shopping-list behaviour
- `data.js` — active 146-item research-backed produce dataset and 41-source register
- `manifest.json`, `sw.js`, icons — installable PWA assets
- `research/UK_Produce_Buying_Intelligence_Master_v1.xlsx` — supporting research workbook

## Run locally
Serve this folder from a local web server (rather than opening `index.html` as a file) so the service worker and installable-app features work. For example:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Main features
1. Seasonal produce browser with month selector, search and filters.
2. Monthly overview calendar.
3. Organic purchasing-priority view with PAN UK and HSE figures kept distinct.
4. Origin view showing monthly origin notes and common UK import partners.
5. Evidence register with source links and limitations.
6. Shopping list, weekly staples, ticking off and removal.
7. Existing saved shopping-list data is migrated from the previous v1/v2 local-storage keys where available.

## Research and interpretation guardrails
- The dataset is a research-backed draft, not a live retailer feed.
- Import partners are not automatically the best-quality or most sustainable origins.
- Month-specific origin suggestions with draft verification status must not be presented as verified current retailer sourcing.
- Organic priority is not a food-safety rating. Residue detection, multiple residues, MRL exceedance and health risk are distinct.
- Missing evidence is not treated as a zero-impact score.
- Retailer pack labels and production method should be checked when shopping.

## Deployment
Upload the contents of this folder to the same static hosting location as the existing app, replacing the old `index.html`, `styles.css`, `app.js`, `data.js`, `manifest.json` and `sw.js` together. Keep the icon files at the same relative paths. The service-worker cache version has been incremented to force the updated assets to load.
