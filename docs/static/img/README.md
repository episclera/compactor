# Brand assets

- `logo.svg` — the Circuit mark: two printed-circuit traces bent into a "C", with copper pads at
  the ends and a pin entering the opening. 40×40 viewBox, scales cleanly to any size.
- `favicon.svg` — the same mark, used as the browser tab icon.
- `social-card.svg` — the 1200×630 Open Graph / Twitter card (logo, name, tagline, install line).
- `social-card.png` — the same card rasterised (social sites need a bitmap). Regenerate after editing
  the SVG: `rsvg-convert -w 1200 -h 630 social-card.svg -o social-card.png`.

Colours, clear space and do/don't rules are on the Brandbook docs page
(`docs/docs/brandbook.mdx`). Edit the SVGs by hand — they are small and commented.
