# UI-01: Colours, fonts, no white flash

| | |
|---|---|
| **Status** | Built on `feature/course-theme`, waiting for merge |
| **Do first** | - |
| **Files** | `client/src/styles/tokens.css`, `client/src/styles/base.css`, `client/public/theme.js`, `client/index.html`, `client/vite.config.js`, `client/src/context/ThemeContext.jsx`, `client/src/components/common/ChartCard.jsx` |

## Problem

The app used the standard blue and grey that many apps have, and the system font. Cards hardly differed from the page. With dark mode on, the page was white for a moment before it became dark.

## Design

All values are in [THEME.md](THEME.md).

- The variables keep their old names, so every page got the new look at once. New ones: `--now`, `--water`, `--contour`, `--flag`, and the chart colours.
- `public/theme.js` sets day or night **before** the first paint. It is a file and not a script in the page, because our security header blocks scripts in the page.
- The fonts are part of the build. Vite may not put small fonts into the CSS (`assetsInlineLimit: 0`), because the same header blocks that.

## Done when

- [x] No page uses a colour that is not in `tokens.css` (the default routine colour is left for UI-10).
- [x] Text has a contrast of 4.5:1 or more, day and night.
- [x] A reload in dark mode shows no white.
- [x] The built site loads its fonts with the real security headers.

## How to test

1. Switch to dark mode, and reload a few times.
2. Run `npm run build` in `client`, and check that `dist/assets` has the font files.
