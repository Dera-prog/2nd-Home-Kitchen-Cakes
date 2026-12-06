# 2nd Home Kitchen & Cakes — website

Marketing site for **2nd Home Kitchen & Cakes**, a Lagos-based catering and food services business. The site presents the company's services, full menu, sample corporate packages, prepared and frozen meal options, operating capacity and CAC registration. A dedicated ordering page lets customers pick dishes and quantities and send the order to the kitchen on WhatsApp, and a menu-planner page collects a catering brief and hands it off the same way.

Built from the company's corporate profile. Static HTML, CSS and JavaScript — no build step, no package manager, no JavaScript dependencies. The only external runtime assets are the Fraunces and Instrument Sans web fonts loaded from Google Fonts.

---

## Live deployments

| Environment | URL | Trigger |
| --- | --- | --- |
| Production (GitHub Pages) | https://dera-prog.github.io/2nd-Home-Kitchen-Cakes/ | Push to `main` |
| Mirror (Vercel) | https://2nd-home-kitchen-cakes.vercel.app | Push to `main` |
| Staging (Vercel preview) | A new preview URL per push to `staging` (see the Vercel project dashboard) | Push to `staging` |

- **GitHub Pages** is the address to share. It is deployed through `.github/workflows/pages.yml` using the official Pages actions, publishing the `web/` artifact, and it hosts the complete site including every image.
- **Vercel** mirrors the same `web/` directory. The project has no framework and no build command; Vercel serves the files as-is.
- Both production targets read from `main`, so a single push ships the same files everywhere.

Repository: https://github.com/Dera-prog/2nd-Home-Kitchen-Cakes

---

## What's on the site

The site has ten pages. The home page is an overview; the primary navigation opens a dedicated page for each area.

| Page | File | Content |
| --- | --- | --- |
| Home | `index.html` | Hero with quick stats, about summary, six services, menu summary, packages, frozen meals, capacity and commitment, customer reviews and review form, quote panel and contact details |
| Services | `services.html` | The six services in detail: who each suits, what is planned (headcount, menu, portions, delivery, budget), a cakes/small chops/meat pie delivery note and a link to the planner |
| Menu | `menu.html` | Full menu — breakfast, lunch packages, Nigerian cuisine, dinner (the four lists load from Supabase `menu_items`), small chops, pastries, cakes and desserts — a photo gallery, plus the printed menu lightbox |
| Packages | `packages.html` | Five sample corporate packages, plus the six inputs that shape every quotation |
| Frozen meals | `frozen-meals.html` | Portioned ready-to-heat meals, who they suit, and how ordering and storage guidance work |
| About | `about.html` | Company story and philosophy, capacity and coverage, service commitment and the CAC registration card |
| Contact | `contact.html` | Phone, WhatsApp, email, address with Google Maps link, chief executive, CAC card and "three details that speed up a quote" |
| Menu planner | `quote.html` | The form visitors fill in to build and send a catering brief |
| Order | `order.html` | Pick dishes and quantities, add delivery details, and send a formal order to the kitchen |
| Receipt | `receipt.html` | Read-only order receipt built from the link in the order message: customer details, items with quantities, total, notes, Print and Reply on WhatsApp |

Every page shares the same header, navigation and footer. The current page is marked with `aria-current="page"` in the navigation.

The header button on every page except the planner reads **"Order now"** and opens **`order.html`**. There the visitor selects dishes from the full menu, sets a quantity for each, adds name, phone, delivery address and optional date, time and notes, then sends the order via WhatsApp or email:

| Section | Content |
| --- | --- |
| Dishes | Tappable dish cards across breakfast, rice and mains, soups and swallow, dinner, small chops and pastries, cakes and desserts. Every card shows its unit and minimum under the name ("Minimum 20 pcs"). Combo dishes are split into their parts under the original name (Nigerian breakfast → Pap, Akara, Yam, Egg sauce; fried rice with assorted protein → Fried rice plus eight assorted proteins), each card with its own editable quantity (1–99). Chicken is in pieces (minimum 10); Asu and Nkwobi only in litres (minimum 1). Protein dishes and the chicken wrap switch between **Pcs** (minimum 10) and **Tray** (minimum 1), and both units can be ordered as separate lines. The celebration cake is built by **shape** (round, square or sheet), **size** and **layers** (2 or 3; sheet has no layers), with a serving guide per size; each chosen size is its own line with a −/+ stepper and editable number, shown as "2 cakes". The custom-request box carries a **Pcs / Litres / Tray** selector; a protein word in the name switches it to pcs (minimum 10) and asu/nkwobi to litres (minimum 1), and a unit the customer picks is kept |
| Delivery | Organisation or name, phone, email, address (required), date needed, preferred time |
| Summary | Live list of selected dishes and a mixed total such as "1 litre + 30 pcs + 1 tray + 2 cakes"; price is confirmed by the kitchen before payment |
| Notes | Free-text dietary needs or instructions |

Each order gets a client-side reference (`2HK-YYMMDD-XXXX`) written into the message subject and body, so the kitchen can quote against it. The WhatsApp message is a monospace receipt in triple backticks: business name, "NEW ORDER", reference, date and time placed, customer name, phone, address, date and time needed, a QTY/ITEM list where each line carries its own unit ("20 pcs Akara"), a CUSTOM REQUESTS section when there are any, notes, "TOTAL:" with each unit listed separately ("1 litre, 30 pcs, 2 trays, 3 cakes"), and "Price and delivery to be confirmed". Email uses the same text. After sending, the page offers an "Open printable receipt" link to `receipt.html`, which rebuilds the order from the URL hash. Each order is also written to the insert-only `orders` table in Supabase (ref, customer and delivery fields, items/customs JSON, total units, status `new`) before WhatsApp or email opens; a failed save is logged to the console and never shown to the customer. No payment is taken on the site; the visitor presses send inside WhatsApp or their email client.

Every dish's unit and minimum lives in one table, `MENU_LIMITS`, at the top of `web/assets/app.js` (`{ dish, unit, min }`, one line per unit); the custom-request words and minimums sit beside it in `CUSTOM_UNITS`. Edit those to change a rule — no markup change needed.

The **"Plan your menu"** button on the planner itself stays on **`quote.html`**, where the visitor builds a detailed catering brief and sends it via WhatsApp or email:

| Section | Content |
| --- | --- |
| Your brief | Organisation or name, phone, email |
| The service | Service type, people to serve, date needed, frequency (one-off / daily / weekly / monthly), delivery area |
| Menu preferences | Cuisine (Nigerian, Continental, mix of both) and menu interests (breakfast, lunch packages, dinner, soups and swallow, small chops, pastries and desserts) |
| Notes | Free-text menu ideas and dietary requirements |

The planner repeats the header, navigation, footer, phone and email, and links back to the main page.

Every page begins with a skip-to-content link. A floating WhatsApp button appears on the home page and the four service pages; the planner and contact pages leave it out because their direct phone, WhatsApp and email links are already on screen.

---

## Repository structure

```
.
├── supabase/
│   └── schema.sql                # tables, constraints, RLS policies and menu seed
├── web/                          # the published site — this is the deployable output
│   ├── index.html                # home page: markup, metadata, JSON-LD
│   ├── services.html             # services detail page
│   ├── menu.html                 # full menu + printed menu lightbox
│   ├── packages.html             # sample corporate packages
│   ├── frozen-meals.html         # prepared & frozen meals
│   ├── about.html                # company story, capacity, CAC registration
│   ├── contact.html              # direct contact details and address
│   ├── quote.html                # menu planner page with the brief form
│   ├── order.html                # ordering page with dish picker and quantities
│   ├── receipt.html              # order receipt read from the URL hash
│   └── assets/
│       ├── styles.css            # design tokens + all component styles
│       ├── app.js                # Supabase config + data calls, header, nav, reveal, lightbox, order, receipt, review and quote forms
│       ├── favicon.svg           # burgundy/gold "2" mark
│       └── img/
│           ├── hero-portrait.jpg     # 1200×1400 — hero arch image
│           ├── corporate-meals.jpg   # 1200×900  — about section
│           ├── frozen-meals.jpg      # 900×900   — frozen meals band
│           ├── menu-card.jpg         # 1100×1650 — printed menu (card + lightbox)
│           ├── fried-rice.jpg         # 1127×637 — menu page gallery
│           ├── pepper-soup.jpg        # 946×612  — menu page gallery
│           ├── chicken-wrap.jpg       # 420×580  — menu page gallery
│           ├── birthday-cake.jpg      # 468×637  — menu page gallery
│           ├── small-chops-box.jpg   # 633×625   — menu page gallery
│           ├── small-chops-platter.jpg # 502×617 — menu page gallery
│           ├── celebration-cake.jpg  # 489×611   — menu page gallery
│           └── og-image.jpg          # 1200×630  — social sharing card
├── .github/workflows/pages.yml   # GitHub Pages deployment
├── .gitignore                    # ignores Qoder preview descriptor, .vercel, OS files
└── README.md
```

Everything the browser needs lives inside `web/`. Keeping it in a single folder is what lets Vercel (root directory `web`) and GitHub Pages (artifact path `web`) publish identical content.

---

## Running locally

Serve the `web` folder over HTTP. Opening `index.html` directly with `file://` mostly works, but a local server matches production behaviour for paths and fonts.

```bash
python -m http.server 4173 --directory web
# then open http://127.0.0.1:4173/
```

Or with Node:

```bash
npx serve web -l 4173
```

No install, no compile, no watch mode. Edit a file and refresh.

### Docker Desktop / WSL Ubuntu

The site also ships as an image: `Dockerfile` copies `web/` into nginx, and `docker-compose.yml` publishes it on port **8090**.

```bash
docker compose up -d --build     # build and start
# open http://127.0.0.1:8090/
docker compose down              # stop
```

The same commands work inside WSL Ubuntu when Docker Desktop integration is enabled for that distro — Docker sees the project through `/mnt/c/...`. Port 8090 is used because 8080 is occupied by another local container.

---

## Editing guide

### Content

Copy is plain markup in each page file — `index.html` for the overview, one file per detail page. The form copy lives in `web/quote.html`. There is no CMS and no data file; edit the HTML and commit.

Each page repeats the header and footer by hand, so a navigation change must be made on every page. There is no templating step by design (the site has no build).

### Contact details appear in several places

Change these **together**, or the site will show inconsistent information:

| Detail | Locations |
| --- | --- |
| Phone / WhatsApp | the number appears in the header CTA label area only as a link, the home contact list, quote panel, planner page, contact page, footer of every page, WhatsApp FAB (`wa.me` link), JSON-LD `telephone`, and `PHONE` in `web/assets/app.js` |
| Email | home contact list, quote panel, planner and contact pages, footer of every page, JSON-LD `email`, and `EMAIL` in `web/assets/app.js` |
| Address | home contact section, contact page, about page, footer of every page, JSON-LD `address` |

Find them all at once with:

```bash
grep -rn "8025239338\|nwogucynthia24\|Akindele" web/
```

### Brand and design tokens

Colours, fonts, radius, shadow and easing are custom properties at the top of `web/assets/styles.css`:

```css
:root{
  --cream:#FBF6EC; --parch:#F4EADA;
  --burgundy:#56140F; --wine:#7B241C; --wine-deep:#400D09;
  --gold:#C08B2E; --gold-lt:#E3BA6E;
  --ink:#24140F; --muted:#6E5A4E;
  --font-display:"Fraunces",…; --font-body:"Instrument Sans",…;
  --wrap:1180px; --r:16px; --shadow:…;
}
```

Change a token once and it propagates through every section. Layout breakpoints are at **1080px**, **900px** (navigation switches to the mobile menu) and **620px** (single-column cards, stacked stats).

### Images

Photography was extracted from the company profile PDF. Each `<img>` carries `width`/`height` attributes that must match the real aspect ratio to prevent layout shift — update them if you replace a file. Keep the OG image at 1200×630.

### Menu planner form

The form on `quote.html` (fields `qName`, `qPhone`, `qEmail`, `qService`, `qPeople`, `qDate`, `qFrequency`, `qArea`, cuisine radio group, interests checkboxes, `qNotes`) **stores nothing and posts nowhere**. On submit it:

1. Validates name and phone as required, and checks email format only if one is entered.
2. Composes a plain-text brief from the filled fields — headcount, date, frequency, delivery area, cuisine, menu interests and notes.
3. **Send on WhatsApp** opens `https://wa.me/<PHONE>?text=<message>` in a new tab.
4. **Send by email** opens a `mailto:` link with a subject and body pre-filled.

The visitor still has to press send inside WhatsApp or their email client. The message builder is `buildMessage()` in `web/assets/app.js`; the two click handlers sit at the bottom of the same file. To switch to a real form endpoint, replace those handlers and remove the "nothing is stored" note in the form markup.

The menu interests and cuisine controls are plain radio buttons and checkboxes styled as chips, so they work without JavaScript and are announced correctly by screen readers. They are added to the message automatically; adding a new chip means adding one `<label class="chip">` pair with a shared `name`.

### Order form

The form on `order.html` (`#orderForm`) **stores nothing itself and charges nothing**. It has two steps:

- **Dishes.** Each dish is a tappable `.dish-card`; selecting one reveals a −/editable number/+ stepper. Units and minimums come from `MENU_LIMITS`, and the minimum is printed under every dish name. Protein and chicken-wrap cards (`data-protein`) also offer a Pcs/Tray switch and can hold one line per unit. The cake card builds a line per shape + size + layers. The custom-request box has its own name field, Pcs/Litres/Tray selector and quantity, and adds a line to the order.
- **Review and send.** `oName`, `oPhone` and `oAddress` are required; `oEmail` is validated only if filled; `oDate`, `oTime` and `oNotes` are optional.

A live summary (`#orderSummaryList`, `#orderCount`, the mobile bar and the review list) updates on every change and totals each unit separately. On send it:

1. Validates name, phone, address, optional email and at least one unit selected.
2. Generates an order reference, `2HK-` + date (YYMMDD) + four random characters.
3. Encodes the whole order as compact JSON — keys `n` reference, `c` name, `p` phone, `e` email, `a` address, `d` date, `t` time, `o` notes, `i` `[dish, qty, unit]` items, `x` `[name, qty, unit]` custom requests — into base64url for the on-page printable receipt link.
4. Writes the order to Supabase and then **Send order on WhatsApp** opens `https://wa.me/<PHONE>?text=<receipt message>`; **Send order by email** opens a `mailto:` with subject `Order <ref> — 2nd Home Kitchen & Cakes` and the same text.

`receipt.html` never posts anywhere: it decodes the hash locally, shows the receipt card and a plain 404-style message if the link is incomplete. It is marked `noindex`. The link is built from the page the order was placed on, so it stays on whichever host the customer used.

The price is deliberately left out: the kitchen confirms the total and payment in the conversation. The order logic is an IIFE in `web/assets/app.js` placed **before** the quote block, because the quote block ends with `if (!form) return;`. To add a dish, copy one `.dish-card` block and add its name to `MENU_LIMITS`; a dish missing from that table falls back to 1 litre, minimum 1.

### Receipt page

`receipt.html` is the document the kitchen opens from WhatsApp. It reads the hash once, renders the receipt card and leaves the URL alone, so a reload or a re-share shows the same order.

- **Print** calls `window.print()`. The `@media print` block at the end of `styles.css` hides the site header, footer and buttons, drops the burgundy header to black on white, and keeps each item row from breaking across pages.
- **Reply to customer** normalises the customer's number to international form (`0…` → `234…`) and opens `https://wa.me/<their number>` with a short greeting.
- If the hash is missing or malformed, the page shows "No order to show" with a link to `order.html`; it never renders an empty card.

The page sets `noindex, nofollow` and has no canonical link, because each link holds one customer's details.

### Reviews section

The home page carries a `#reviews` section between capacity and the quote panel. It has two parts:

- **Review cards.** A `.review-rail` is a horizontal flex row inside a `role="region"` with a `tabindex="0"` so it can be scrolled from the keyboard. Cards use `scroll-snap-align:start` with `scroll-snap-type:x mandatory`. The rail renders from the `reviews` table on load (latest 12, newest first). If the table is empty it shows one "No reviews yet" card; if the request fails, the three bracketed placeholder cards in `index.html` stay on screen. Stars are plain `★` characters in a `.is-off` span for the unfilled ones, and each row carries an `aria-label` such as `4 out of 5 stars`; cards are built with `textContent`, so a review can never inject markup.
- **Leave a review.** The card contains `#rName`, a five-radio rating group (`name="rating"`, default 5) and `#rComment`. The radios are visually hidden and their `★` labels are the 44 px targets; the current value is mirrored in `#ratingValue` with `aria-live`. On submit the script validates name and comment and inserts `{ name, rating, comment }` into the `reviews` table, then prepends the new card and shows "Thank you — your review is posted." If the insert fails (offline, or row-level security blocks it) it falls back to opening `https://wa.me/2348025239338?text=New review from <name>, <stars> stars: <comment>` so the review is not lost.

The second button, `#reviewGoogle`, is a link with `href="#"`. Replace it with the Google Business Profile review URL; until then a click shows "The Google review link is not set yet." The review logic is an IIFE in `web/assets/app.js` placed **before** the quote block, for the same `if (!form) return;` reason as the order block.

### Supabase data

The site reads and writes two tables through the Supabase REST API — no SDK, just `fetch`:

| Table | Used by | Access |
| --- | --- | --- |
| `reviews` | Home reviews rail and review form | Public `select`; `insert` for visitors, restricted by a `with check` policy and length/rating constraints; no update or delete |
| `menu_items` | The four lists on `menu.html` (`data-menu-section`) | Public `select` of active rows only |

The project URL and publishable key sit in the clearly marked `SUPABASE` object at the top of `web/assets/app.js`. A publishable key is public by design, so the row-level security policies — not the key — protect the data. Nothing else in the site hardcodes them.

`supabase/schema.sql` creates `menu_items`, seeds it with the current menu, adds constraints and policies to the existing `reviews` table, and is safe to run more than once. Paste it into **Supabase → SQL Editor → Run**. To add or reorder a dish, edit the `menu_items` rows in the Table Editor (`sort_order` controls position, `is_active = false` hides it); the menu page picks the change up on reload.

Only `menu.html` is data-driven. The order page's dish cards and `MENU_LIMITS` are hand-written, so a dish added to `menu_items` must also be added to both to be orderable.

---

## Deployment

### Vercel

| Setting | Value |
| --- | --- |
| Project | `2nd-home-kitchen-cakes` (owner `dera19`) |
| Root directory | `web` |
| Framework | None |
| Build command | None |
| Production branch | `main` |
| Deployment protection | Off (public site) |

Vercel is Git-connected: pushing to `main` creates a production deployment, and pushing any other branch (including `staging`) creates a preview deployment. The current preview URL is listed on the project's Deployments page; it changes with every build.

### GitHub Pages

`.github/workflows/pages.yml` runs on every push to `main` (and on manual dispatch):

1. Checks out the repo.
2. Configures Pages (`configure-pages@v5`).
3. Uploads `web/` as the Pages artifact (`upload-pages-artifact@v3`).
4. Deploys it (`deploy-pages@v4`).

Page source is **GitHub Actions** (not "deploy from a branch"). If the workflow fails, check that *Settings → Pages → Build and deployment → Source* is set to **GitHub Actions**.

### Branches

| Branch | Purpose | Deploys |
| --- | --- | --- |
| `main` | Production-ready code | Vercel production + GitHub Pages |
| `staging` | Pre-release review | Vercel preview |

Promote work by merging `staging` into `main`; both branches currently track the same commit.

---

## Accessibility and SEO

- Semantic landmarks (`header`, `nav`, `main`, `footer`), a skip link on every page, labelled form controls, `aria-live` status messages, an accessible `<dialog>` lightbox and a mobile menu with `aria-expanded` state. The current page is marked with `aria-current="page"` in both the desktop and mobile navigation.
- Visible focus rings (`:focus-visible`) and a `prefers-reduced-motion` path that disables smooth scrolling; animation is CSS-only and reveal effects also work with JavaScript disabled.
- Colour pairs (burgundy on cream, cream on burgundy) are chosen for contrast; muted body text is darker than the background by a wide margin.
- Metadata: descriptive `<title>` and meta description, Open Graph and Twitter card tags, theme colour, SVG favicon, and a `FoodEstablishment` JSON-LD block with telephone, email, founder, address, cuisines and CAC credential.
- Every page has its own canonical link and Open Graph tags; the canonical link, `og:url` and social image use absolute URLs pointing at the GitHub Pages address (for example `/services.html`). Update them together if the primary domain changes.
- Images use descriptive alt text; the ticker and decorative SVG icons are hidden from assistive technology.

---

## Browser support

Modern evergreen browsers (Chrome, Edge, Firefox, Safari). The site uses CSS custom properties, `clamp()`, `min()`/`max()`, grid, `IntersectionObserver`, `<dialog>` and `backdrop-filter`. In browsers without `<dialog>` support the printed-menu button simply does nothing; all essential content remains reachable by scrolling.

JavaScript powers the mobile menu, scroll-reveal animation, the printed-menu lightbox and the quote handoff. The page still renders without it, but scroll-revealed sections stay hidden, so JavaScript should remain enabled for the full experience.

---

## Content provenance

All copy, figures, photography and the printed menu come from the company's corporate profile. Claims are limited to what the profile states:

- 18+ years of cooking experience; business name registered **22 October 2024**.
- CAC registration **8021855**; business activity: catering services.
- Stated production capacity of **up to 1,000 meals per day**, explicitly qualified as depending on menu, portions, schedule and logistics.
- No prices, testimonials, client logos, opening hours or delivery guarantees are published, because none were provided.

Update this README and the site if the company supplies those details.

---

## Business contact

**2nd Home Kitchen & Cakes**
7 Akindele Coker Street, off Liasu Road, Egbe-Ikotun, Alimosho, Lagos State, Nigeria
+234 802 523 9338 · nwogucynthia24@gmail.com
Chief Executive: Nwogu Cynthia · CAC 8021855

The site, imagery and written content are the property of the business and are published here for 2nd Home Kitchen & Cakes.
