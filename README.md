# boydotdev.github.io

The studio showcase for **[boy.dev](https://boy.dev)**, live at **https://boydotdev.github.io**.

- `/` is the catalogue: a hero, the Finboy spotlight, and all 25 `boydotdev` repositories with category filters and a screenshot viewer.
- `/finboy/` is Finboy's page: the full screenshot gallery, features, and the friend setup guide.

## How it's built

It's plain static HTML, CSS and JS served by GitHub Pages from `main`. No framework, and nothing to install.

| Path | What it holds |
|---|---|
| `data/projects.json` | Every project: category, pitch, stack, license, live link, screenshots and captions |
| `scripts/build.mjs` | Builds `index.html` and `finboy/index.html` from the data (Node 18+, zero dependencies) |
| `assets/css/site.css`, `assets/js/site.js` | The stylesheet, and the filter, viewer and theme switch |
| `assets/screenshots/<repo>/` | WebP copies of each repo's `docs/screenshots/*.png` |
| `assets/fonts/` | Self-hosted Anybody, Instrument Sans, Instrument Serif and Martian Mono (SIL OFL) |

To change something, edit `data/projects.json` or the build script, run `node scripts/build.mjs`, and commit the regenerated HTML.

To add a screenshot, export it from the source repo as WebP: up to 1600 px wide for landscape shots or 1400 px tall for phone shots, quality about 80. A project's first shot also needs a `-card.webp` copy at 760 px wide.

Fonts are licensed under the SIL Open Font License. Screenshots belong to their respective projects.
