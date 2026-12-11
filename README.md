# Habit Tracker Studio

A free, installable web app (PWA) for designing printable habit trackers.

- **Monthly trackers** on A4: month title, up to 10 habit lines, a Monday-first date grid with one checkbox per habit on every date, and an "Achievements & learnings" box.
- **Yearly trackers** on A2: all 12 months on one sheet. Each month can also be printed as its own A4 page.
- **Tick off on screen** or on paper. Export **blank or ticked** colour PDFs (vector, true paper size), and **bundle** several trackers into one PDF.
- **Styling**: 8 built-in templates, 20 fonts (including handwriting fonts), colours, checkbox shapes (square, rounded, circle, diamond, hexagon, heart, star), tick styles, grid and layout controls. Save your own templates and export/import them.
- **Background images** (PNG) per date, per month and for the whole year, with opacity and fit.
- **No sign-in**. Everything is stored in your browser. Export a backup, import it elsewhere, or **combine** two backups (ticks are merged).
- Indian date format (DD/MM/YYYY) by default, other formats selectable.

## Development

```bash
npm install
npm run dev      # local dev server
npm run build    # production build in dist/
```

Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`
(set **Settings → Pages → Source** to **GitHub Actions** once).

Fonts are from Google Fonts and are licensed under the SIL Open Font License / Apache 2.0.
