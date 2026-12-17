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

## Deploying

1. Commit and push your source changes to `main`.
2. Run `npm run deploy`. It builds the site and pushes the contents of `dist/`
   to the **root** of the `gh-pages` branch (with a `.nojekyll` file).
3. The site updates at https://vinayakj009.github.io/habit-tracker/ within a
   minute or two. Hard-refresh (Cmd+Shift+R); the PWA service worker may serve
   the previous version once before picking up the new one.

**Why pushing to `main` doesn't deploy:** the repo has a GitHub Actions workflow
(`.github/workflows/deploy.yml`), but Actions is blocked on this account by a
billing lock, so it never runs. Pages is instead set to
**Settings → Pages → Source: Deploy from a branch → `gh-pages` / (root)**.
Once Actions works again, switch that source back to **GitHub Actions** and
pushes to `main` will deploy on their own (then `npm run deploy` isn't needed).

**Common mistake:** committing the `dist/` folder itself to `gh-pages`. Pages
serves the branch root, so files under `gh-pages/dist/` are never shown and the
old build at the root keeps being served. Always use `npm run deploy`.

Fonts are from Google Fonts and are licensed under the SIL Open Font License / Apache 2.0.
