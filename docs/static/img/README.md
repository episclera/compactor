# Brand assets

- `logo.svg` — the Compactor mark: two chevrons pressing inward on a stack of three blocks, on the
  brand-green tile. 40×40 viewBox, scales cleanly to any size.
- `favicon.svg` — the same mark, used as the browser tab icon.
- `social-card.svg` — the 1200×630 Open Graph / Twitter card (logo, name, tagline, install line).
- `social-card.png` — the same card rasterised (social sites need a bitmap). Regenerate after editing
  the SVG: `rsvg-convert -w 1200 -h 630 social-card.svg -o social-card.png`.

Colours, clear space and do/don't rules are on the Brandbook docs page
(`docs/docs/brandbook.mdx`). Edit the SVGs by hand — they are small and commented.
