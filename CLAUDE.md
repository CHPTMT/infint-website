# CLAUDE.md: INFINT website

Read this first, then read HANDOVER.md for the full history and the latest handover note.

## What this is

Portfolio and booking site for INFINT, the Johannesburg photography business of Tshedza Tshiololi.
Plain HTML, CSS and JavaScript with no build step and no framework. Live at https://infint.co.za.

- `index.html` page shell
- `css/style.css` all styling, design tokens in `:root`
- `js/content.js` photos, categories, rates, contact details, FAQ and copy (most edits happen here)
- `js/app.js` router and page logic (`V.home`, `V.work`, `V.rates`, `V.book`, `V.contact`, `V.about`, `V.socials`). Pages have real paths (`/work`, `/rates?s=day`); old `#/` links are swapped for the path on arrival. Cloudflare serves `index.html` for any path without a file, because there is no `404.html` (keep it that way)
- `functions/api/enquiry.js` Cloudflare Pages Function that emails form enquiries through Resend
- `assets/thumbs` (720 px) and `assets/photos` (2000 px), same file name in both
- `tools/` photo resize script, photo list, local preview server
- `ASSETS.md` every photo, its original file and where it appears

## How changes go live

- Pushing to `main` deploys to production (infint.co.za) automatically through Cloudflare Pages, in about a minute.
- infint.co.za tells browsers to keep CSS and JS for 4 hours (a Cloudflare domain setting; preview.infint.pages.dev does not). So whenever `css/` or `js/` changes, change the `?v=` value on the stylesheet and the two scripts in `index.html` (for example to the date), or returning visitors keep the old files for up to 4 hours.
- **Never push to `main` without Tshedza's explicit go-ahead.**
- Work on the `preview` branch. Pushing `preview` publishes it to https://preview.infint.pages.dev for Tshedza to check on any device.
- When he approves, merge `preview` into `main` and push.
- For a quick local look, start the preview server (`.claude/launch.json` is set up; or run `powershell -ExecutionPolicy Bypass -File tools\serve.ps1` and open http://localhost:8000). The forms can't send email locally or on the preview branch; they fall back to the WhatsApp and email buttons, which is expected.
- Git for Windows is installed at `C:\Program Files\Git\cmd`. The remote is `https://github.com/CHPTMT/infint-website.git`.
- Commit messages should be plain and short.

## Rules for any text on the site or in documents written for Tshedza

- Never use em dashes or en dashes. Use commas, full stops or "to" for ranges.
- Plain, direct language. No filler or AI-sounding words (delve, intricate, tapestry, pivotal, robust, seamless, elevate, crucial, foster, testament, landscape, enhance, profound, cutting-edge, world-class).
- No fake testimonials, invented statistics or claims that aren't true.
- No personal pronoun "we" for INFINT; Tshedza is a one-person business and the site speaks as "I".
- Write the brand as "Infint" (capital I, rest lowercase) in all text: the site, page titles, image descriptions, emails and sender names. Only the logo image is uppercase.
- Documents he asks for (Word, PDF): Times New Roman 12 pt, no italics, no comments.

## Design rules (revamp branch)

- Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining.
- Never invent testimonials, logos, user counts or stats. No stat rows, no pill badges above headings, no numbered 1 2 3 steps, no gradients, no glow, no purple, no blurred glass, no FAQ accordion.
- Light page: warm paper `#F4F4ED`, ink `#0E1115`, muted dusty blue `#7E9AB6` (`--accent`) for flat panels (call to action, estimator, menu) and the header button. Text on blue is always ink. Night blue-grey `#222B35` (`--night`) replaces black for dark blocks (marquee band, prices, footer). No grey text: secondary text is `--soft` `#3A3F47`. Reference: landonorris.com (warm paper, dark tinted blocks, one accent, large type band with a photo).
- Fonts: Anybody (variable weight and width) for all big titles, uppercase, condensed; Hanken Grotesk for everything else. Both self-hosted in `assets/fonts`. Tokens `--display` and `--body`. No italics.
- Photos are square, never rounded, never glow. Buttons are rounded 10px with no border. Cards use the same 10px.
- Motion: the hero photo reveals a second photo through a circle that follows the pointer, the type band moves slowly (off for reduced motion), the category list shows a photo that follows the pointer, and one plain fade-up on scroll.
- About photo is black and white with extra contrast; keep it that height.
- The client gallery lives at infint.co.za/gallery. It is a separate project (infint-gallery); the only gallery code in this repo is the forwarder functions/gallery/[[path]].js. Do not change it unless asked, and do not add other galleries, admin pages or databases to this site.
- Within each Work category, photos are ordered so frames from the same shoot never sit next to each other. `node tools/order-photos.js --write` does this. Run it after adding photos.
- No low-res photos: `srcset` widths must be each file's real width. Photos shown big also have 2600 px copies in `assets/hero`.
- The season banner and promo pop-up code in `js/app.js` is dormant and has no styles in the revamp. Restyle it before switching a season on.

## Adding photos

See ASSETS.md. Originals live on Tshedza's PC in `C:\Users\tshed\Pictures\INF JPG\Website Commits\` (sorted into folders). Add rows to `tools/photos.csv`, run `tools\resize-photos.ps1`, then add entries to `PHOTOS` in `js/content.js` using the sizes in `tools/photos-manifest.csv`, then run `node tools/order-photos.js --write`, then `node tools/make-webp.js` (makes the WebP copies in `assets/w` that the site serves, plus each photo's placeholder colour; run `npm --prefix tools install` once first).

## Secrets

Never put keys in the repo. The repo is public. `RESEND_API_KEY` lives only in Cloudflare (Pages project `infint`, Settings, Variables and secrets).

## Handover protocol

Tshedza moves between this Claude Code session and a Claude chat that automates his browser and PC. When he says "export handover" (or similar):
1. Update the "Latest handover" section at the top of HANDOVER.md: date, what changed this session, what's on `preview` vs `main`, open questions, next steps.
2. Commit it (to the current branch) and tell him the file is ready to attach to the chat.
When he pastes or attaches a handover from the chat, read it, then update HANDOVER.md's "Latest handover" with anything new before starting work.
