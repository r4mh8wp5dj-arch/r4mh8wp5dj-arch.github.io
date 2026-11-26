# Block Pit site

Static landing page for the Block Pit iOS game, served by GitHub Pages from `main`. No framework and no build step on the server: HTML, `styles.css`, `mobile.css` and plain scripts in `js/`.

## Standing rules

- No comments in code: HTML, CSS or JS.
- Phone-only styles live in `mobile.css`, which every page links with `media="(max-width: 700px), (max-height: 500px) and (orientation: landscape)"` (portrait phones and phones turned sideways). Put phone changes there, inside the matching `@media` block, so they never reach desktop or tablet; `styles.css` keeps the shared and wider layouts.
- Verify every change in WebKit (Safari) first, then Chromium: `npm run capture`.
- No screen shake, and no motion that moves the page layout. Effects stay inside the canvas they belong to.
- No layout shift: reserve space for anything that appears late (canvases, forms, messages).
- Respect `prefers-reduced-motion` in every new animation.
- American spelling in all copy and code (color, not colour).
- Keep visuals faithful to the game in `~/Desktop/projects/kule dikme` (colors, block look, pit plate, light channel, popups). Read the Swift source instead of guessing.
- Reports end with a bulleted `Report:` section.

## Workflow

- `npm install` once (dev tools only; nothing ships from `node_modules`).
- `npm run config` applies `site.config.json` (base URL, emails, App Store and social links) to every page.
- `npm run stamp` writes the current commit hash into asset URLs (`?v=`) so browsers never mix old and new files.
- `npm run build` runs both. Run it before committing a change that touches `js/`, `styles.css`, `mobile.css` or the config.
- `npm run serve` starts a server on `0.0.0.0:8765` for testing from a phone on the same Wi-Fi.
- `npm run capture` saves desktop, mobile and Safari screenshots to `tools/out/`.

## Languages

- English pages in the repo root are the source. `npm run build` runs `tools/i18n.js`, which writes the other languages into folders (`tr/`) and fills the header language menu, `hreflang` links and `og:locale` tags. Never edit `tr/` by hand; it is regenerated.
- Every visible string and every `aria-label`/`alt`/meta text in a source page carries `data-i18n="key"` (inner HTML) or `data-i18n-attr="attr:key;attr2:key2"`. Add the key to `i18n/<code>/strings.json` for every language; the build lists missing and unused keys.
- The privacy policy body and its contents list live as whole fragments in `i18n/<code>/privacy.article.html` and `privacy.toc.html`. Keep section ids identical to English.
- To add a language: add it to `i18n/langs.json`, copy `i18n/tr` to `i18n/<code>`, translate, run `npm run build`. The menu (a scrolling dropdown, so many languages fit), sitemap and `hreflang` pick it up. Do not add language links to the footer. Check that `Nippo` has the glyphs.
- Brand name elements carry `lang="en"` so `text-transform: uppercase` never turns "Pit" into "PİT". Banner strings in the demo come from `data-t-*` attributes on `<body>`.
- `js/lang.js` remembers the choice in `localStorage` (`bpLang`) and, on a first visit to an English page, follows the browser language. A saved choice wins everywhere.
- Write each language natively, never as a sentence-by-sentence translation of the English. Turkish: keep "pit" (the play area) and "Block Pit" untranslated, wrapping "Pit" in `lang="en"` where it can be uppercased; "drop" in counts is "hamle"; the last sky is "Uzay".
- The 404 page and the share image (`share.jpg`) stay English for now.

## Game rules the site must match

- A match is two or more same-colored blocks touching; never write "three or more".
- No level number, progress bar, next-piece preview, trophy or lives anywhere on the site.
- The demo is autoplay; the streak multiplier is `min(2.4, 2.4 - 1.5 * 0.8^streak)`.

## Pending (do later, owner will provide the details)

- The site shows the official "Download on the App Store" badge (`assets/img/badges/app-store-black.svg`) in the header, the hero and the closing section, all with `data-appstore`, so `npm run config` fills the link from `site.config.json`. There is no separate Download button (owner: the badge is the download link). `[APP_ID]` is still a placeholder: fill it before the site goes live, or the links lead nowhere. The Turkish pages use the English badge until a Turkish Apple badge is added. `share.jpg` still shows the old design and needs regenerating.
- Design (November 26, 2026, round 9): built from the game, but the owner does not want every game element copied. Backdrop = `js/rise.js` (helpers from `js/sky.js`). Top: a wide space backdrop rendered by the game's own code at the game's res 2 (`assets/img/space/bg-wide.webp` 1300x900 for wide screens, `bg-narrow.webp` 300x1000 for phones: deepspace gradient, dust, milky band, stars, gas clouds with the game's ramps spread to both sides, calm centre), plus game objects drawn with transparency (black hole at 0.6 scale via the same drawing code, blue ringed giant, rust planet, moons, twilight crescent). Pixel density matches the game: one canvas pixel = viewport height / 520. Never draw the art at res 1 (dither looks dotty) and never scale sprites up. Below the space art the page sky runs dusk -> the menu sunset (sun on the left so panels never hide it) -> cloud sea at the bottom. Subpages and 404 use `data-rise="fixed"` (space only). Desktop and phone place objects differently (`LAYOUT` in rise.js); check both. The space art comes from a scratchpad swiftc harness built on `output/tema-harness/h/build.sh` (SkyArtMetrics width/height made mutable, JourneyBlackHole copy with a size factor); never use the wormhole. Home: hero (title, "Drop · Match · Chain" line with gem squares, one-sentence pitch, badge), show section like playbalatro.com (demo pit left, one paragraph right; stacked on phones), then one sheet panel (FAQ, then icon + "Free on the App Store." + badge) with the footer bar attached as its bottom part; subpage panels also end in the attached footer. No mascot on the site for now. Panels copy the header bar look (#13245A face, navy border, inset highlight). No mesh, bevel, close X, sunken trays, pixel-art icons or menu tower. The 404 page is full screen: sky, "404", one line, one "Back to the pit" key. One email only: support@playblockpit.com. About names the developer as "rime" (the privacy policy keeps the legal name). App Store badge: at least 40 px tall with clear space of a quarter of its height (Apple rule).
- Demo: the self-playing pit is back in the tour section. Pit floor, light ring and score follow the game: floor texture = `pitFillImage` levels with the deepspace floor tint, ring = `PitRingShader` (12 segments, 4-tone palettes rest/cyan/lime/fire, rest brightness 0.75), score = HUD glyph row.
- Logos: the app icon comes from `kule dikme/BLOCK PIT LOGO/IMG_0594.PNG`, shown with iOS-style rounded corners, no border or shadow. Footer social icons are the official files from `~/Desktop/projects/logos` (Instagram gradient glyph, TikTok circle icon, Facebook primary logo) and the X brand-kit logo (white version, as the brand kit allows) from `x-logo/`, resized only (no reshape), shown at 26-30 px inside the dark footer panel.
- Privacy policy (`privacy.html`, `i18n/tr/privacy.article.html`, `i18n/tr/privacy.toc.html`): rewritten on October 13, 2026 in a plain single-developer voice (no "we"; "Block Pit" or "the developer"), 15 sections, describing only what is verified: the game has no network code, no SDKs, local saves and notifications; the website has no cookies, scripts or forms; email via Google Workspace; Firebase only as planned. Before Firebase goes live, update Sections 3, 4, 8, 9 and 10 with what the real configuration collects. Keep section ids identical in both languages; `#contact-and-data-requests` is linked from the contact page.
- No forms and no beta: the closed beta signup form (Formspree) was live October 12-13, 2026, received no visitor signups (owner confirmed), and was removed on purpose; the closed beta and TestFlight test plan were dropped too. Do not add a form, email signup or any other data collection, and do not mention TestFlight in the privacy policy unless the owner starts using it. Privacy Section 7 ("Former beta signup form") is a short note about the old form.
- Transfers abroad (privacy Section 9): only support email involves the developer's own processing abroad (Google Workspace). GitHub collects visitor IP logs itself under its own statement, not for the developer. Google's Cloud Data Processing Addendum has a Turkey section (optional Turkish SCCs for Turkish billing addresses; the customer notifies the KVKK Authority within 5 business days of signing). Whether the CDPA and any Turkish SCCs are in place on the owner's account is unconfirmed; Section 9 says so. Update it once the owner checks the Admin console (Account > Account settings > Legal and compliance). The 12-month email retention is the owner's own choice, done by hand.
- Turkish copy and the Turkish privacy policy (`i18n/tr`) were machine-drafted: have a native reviewer, and for the policy a lawyer, read them before launch.
- No Terms page: the game has no purchases or accounts, so Apple's standard license applies.
- The project folder sits in iCloud Drive; `node_modules` files can be evicted and time out on read. Run the npm tools from a copy outside iCloud or keep the folder downloaded.
