# Vitalis · Medical Reports Tracker

A privacy-first, zero-backend web app that reads your medical documents, categorizes and sorts them, tracks every biomarker over time, summarizes your health trajectory in depth, and builds a personalized lifestyle action plan to bring **RED** parameters back into range.

Runs as a static site on **GitHub Pages** — no server, no account, no build step.

## Features

- **Upload medical documents** — drag & drop or browse: PDF, PNG/JPG/WEBP (OCR), DOCX, TXT, CSV, TSV, MD, JSON, HTML. Multiple files at once, plus a *Paste report text* option and 4 built-in demo reports.
- **Read & understand** — PDF text layer via `pdf.js`, a built-in pure-browser PDF stream parser fallback, `Tesseract.js` OCR for scanned PDFs/images, and a built-in DOCX/ZIP parser. **61 biomarkers** recognized with alias, unit, range and sex-specific reference handling. Lab-printed ranges always override generic adult ranges.
- **Categorize & sort** — automatic classification into 13 body systems (Lipid Panel, Metabolic & Glucose, CBC, Liver, Kidney, Thyroid, Vitamins & Minerals, Inflammation & Heart Risk, Electrolytes, Urinalysis, Vitals, Imaging, Consultations). Sort reports by date, status, category or name; filter by status/category/search.
- **In-depth health trend summary** — overall trajectory narrative, composite Health Trajectory Score (0–100) with history, system-by-system breakdown, RED parameter explanations with deviation percentages, wins/normalized markers, watchlist, and simple 90-day linear projections for worsening markers.
- **Lifestyle action plan for RED parameters** — evidence-based, biomarker-specific protocols (nutrition, movement, sleep, habits, monitoring, medical follow-up), de-duplicated into a checkable habit list with saved progress and re-test guidance.
- **Track your trajectory** — interactive SVG trend charts with reference-range bands, per-marker monthly slope, sparklines, reading history linked back to source reports, 90-day projection, and JSON/CSV export + printable summary.
- **Optional AI enhancement** — bring your own Gemini or OpenAI-compatible API key to extract results from messy/unstructured reports. Off by default; the deterministic engine works 100% offline.

## Privacy & safety

Everything runs in your browser and is saved in `localStorage` on your device. No analytics, no third-party upload of your files. The only external requests are optional CDN scripts for `pdf.js` / `Tesseract.js` (document reading) and the AI endpoint **only if you enable it and supply a key**.

Educational tracking tool only — not a diagnosis or a substitute for medical advice. Always discuss abnormal results and medication changes with a qualified clinician.

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Click **Load Demo Data** to see a full 18-month health trajectory immediately, or upload one of the sample reports in `samples/`.

## Test

```bash
bun test        # 23 test groups: parser, extractors, analytics, store, AI, UI, DOM wiring
```

## Deploy to GitHub Pages

1. Push to `main` of your repository.
2. In repo **Settings → Pages → Build and deployment**, choose **Deploy from a branch** → `main` / `/ (root)` (or **GitHub Actions** to use `.github/workflows/deploy.yml`, which runs tests before deploying).
3. Your site is live at `https://<username>.github.io/<repo>/`.

Alternatively via GitHub CLI:

```bash
gh repo create medical-reports-tracker --public --source=. --remote=origin --push
gh api -X POST repos/<username>/medical-reports-tracker/pages \
  -f 'source[branch]=main' -f 'source[path]=/'
```

## Project layout

```
index.html                  # SPA shell
css/styles.css              # responsive clinical dashboard styling
js/knowledge.js             # 61 biomarkers, ranges, categories, lifestyle protocols
js/parser.js                # text -> structured lab findings
js/extractors.js            # PDF / DOCX / OCR / plain-text extraction
js/analytics.js             # trends, score, narrative, action plan
js/store.js                 # localStorage, demo data, JSON/CSV import/export
js/ai.js                    # optional Gemini / OpenAI-compatible enhancer
js/ui.js                    # view renderers & SVG charts
js/app.js                   # app wiring
samples/                    # 4 longitudinal sample lab reports
tests/                      # bun test suite + DOM smoke harness
.github/workflows/deploy.yml
```

## License

MIT
