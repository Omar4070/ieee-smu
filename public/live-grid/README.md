# Live Grid

A light finishing layer the chapter owner asked for in December 2026. It adds effects only: no
colour, text, picture, page, menu, layout or main font of the site changes.

| Effect | Where | File |
|---|---|---|
| Faint power-grid lines behind the home hero, with a few light pulses moving along them | Home hero | CSS (grid), JS (pulses) |
| A circuit trace on section edges, a small pad on card corners | Sections after the first; footer tiles, event cards, figure tiles, news and society rows, pager links | JS picks the elements, CSS draws |
| A soft glow on buttons, a border highlight on clickable cards, on hover | Every page (mouse only) | CSS |
| A gentle fade-in for the few sections that had no entrance of their own | Contact map, event pager, footer | JS + CSS |
| JetBrains Mono for large standalone numbers | Home figures and power-story readouts, About years, Events archive years | CSS; JS loads the font after the page |

The home figures already counted up from zero when they appeared (`src/components/home/Stats.astro`),
ending on the exact value; that part is unchanged.

- Colours: only the site's own tokens (`--ink`, `--link`, `--ias`, `--ies`, `--pes`, the element's
  own text colour) and the light society tints the site already uses on dark grounds.
- Everything sits behind the content and ignores the mouse. Nothing is hidden if the script fails
  (without it: the grid stays, the accents, pulses, fade and number font are simply absent).
- Speed: apart from the hero pulses, the script and the font wait until the page has loaded, and
  the font is only fetched on pages that show such a number.
- Reduced motion: no pulses and no fade (the grid and accents stay, still). Phones: one pulse, no
  hover effects, the fade has no rise.
- This layer knowingly breaks three of the house rules in `DESIGN.md` (no monospace, no grid lines,
  no glow), because the owner asked for them; the design inspector will report them.

## Files

- `live-grid.css`: all the styling.
- `live-grid.js`: picks the cards and sections, adds the pulses and the fade.
- `jetbrains-mono-latin-wght-normal.woff2` + `JetBrainsMono-OFL.txt`: the font (SIL Open Font
  Licence 1.1, from the `@fontsource-variable/jetbrains-mono` 6.0.0 package).

## Remove it

1. Delete this folder (`public/live-grid/`).
2. In `src/layouts/BaseLayout.astro`, delete the two lines marked "Live Grid" (one `<link>` in the
   `<head>`, one `<script>` just before `</body>`) and the two comments above them.

Or, while it is still only on the `live-grid` git branch: `git switch main`.
