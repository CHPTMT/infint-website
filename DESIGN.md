# DESIGN.md: Infint revamp

Direction: a printed proof sheet. A paper page, photographs set square with no frames or glow, and large flat amber panels taken from the logo colour. The old "after dark" direction is retired.

## Colour
| Token | Value | Use |
|---|---|---|
| `--paper` | `#EEEEE9` | Page |
| `--paper-2` | `#E3E3DC` | Photo placeholders, scrollbar |
| `--ink` | `#0E1115` | Text, rules, buttons, footer, price panel |
| `--soft` | `#3A3F47` | Secondary text |
| `--amber` | `#FFA000` | Hero, menu, estimator, call to action, featured package, hover fill |

## Type
Anybody, weight 850 to 900, width 58 to 80%, uppercase, for titles and prices. Hanken Grotesk 420 to 700 for reading text and controls. Titles top out at 6rem.

## Components
- Buttons: square, 2px ink border, ink fill; outline version; hover fills amber.
- Hero: amber panel, headline left, intro and actions right, five photo frames below that overhang onto the paper. On a laptop the hovered frame widens; on a phone they scroll sideways.
- Category list: one row per kind of work, big title, one line of text. On a laptop a photo follows the pointer; on a phone a small photo sits at the left.
- Rows with a thick ink rule on top and thin rules between replace cards everywhere (packages, rates, steps, FAQ, contact).
- Photo tiles: no radius, caption sits under the photo, slow zoom inside the frame on hover.
- Menu: full amber sheet that wipes down.

## Avoided on purpose
Stat banner, pill badge above a headline, numbered 1 2 3 steps, gradients, glow, glass, purple, always dark with grey text, an FAQ accordion, a templated display font.
