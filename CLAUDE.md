# store-admin — Admin dashboard of the clothing store

Online clothing store for the Algerian market. The system is split into **three independent repositories**, all in **TypeScript**:

| Repo | Role |
|---|---|
| `store-api` | Server: database, business rules, payments, delivery company |
| `store-web` | Customer storefront (Next.js) |
| `store-admin` (this one) | Admin dashboard (Next.js), for the owner and staff only |

The owner speaks Arabic — reply to him in Arabic. Code, comments and commit messages in English.

## How the repos are connected
- This app **never touches the database**. It talks only to `store-api` (`/admin/*` endpoints) over HTTPS (`NEXT_PUBLIC_API_URL`).
- API types are **generated** from the API's `/openapi.json` (`npm run gen:api`, using `openapi-typescript`). Never hand-write API types.
- **While `store-api` is not ready**, build against a typed mock adapter (`src/lib/api/mock.ts`) switched by `NEXT_PUBLIC_USE_MOCK=true`.
- Login through Supabase Auth via the API; only users with role `admin` get in. Every page is protected (middleware redirects to `/login`). Secure cookie, no token in localStorage.

## Stack
- **Next.js** (App Router, TypeScript strict), **Tailwind CSS** + **shadcn/ui** (tables, forms, dialogs), logical CSS properties for RTL.
- **next-intl**: `ar` (default, RTL) and `fr`. No hard-coded UI strings.
- Currency **DZD (دج)**.
- Deploy on **Vercel** from GitHub `main` (GitHub Actions only checks pull requests), on its own domain/subdomain (e.g. `admin.…`). Add `noindex` everywhere.
- Works well on a **phone** (the owner will often use it from his phone): responsive tables → cards on small screens.

## Design
Dark frosted glass: warm charcoal background with an orange glow, translucent blurred cards, orange accent and pill buttons, floating icon sidebar, Poppins headings (`src/config/brand.ts` + tokens in `globals.css`; placeholder name "Store"). Mobile-first.

## Features
- **Overview:** new orders today, revenue (today / week / month), top products, low-stock alerts, orders by status.
- **Orders:** list with filters (status, date, wilaya, payment) and search; order page with items, totals, payment status, status change; **confirm order** (sends it to the delivery company through the API, which then removes the customer's personal data from our DB); button to open the parcel in the delivery company's dashboard by tracking number; print invoice / delivery slip; `wa.me` button to contact the customer on WhatsApp while the order is still pending.
- **New-order alert:** live badge + sound (Supabase Realtime via the API's event channel), notifications list.
- **Products:** create / edit / delete, variants (size, color, stock, price, compare-at price), multi-image upload with drag-to-reorder, publish/unpublish, bulk price/stock update.
- **Catalog:** categories, collections, brands.
- **Storefront content:** hero slides, banners, announcement bar text.
- **Shipping:** fee per wilaya (table editable in place), home vs desk fee.
- **Discount codes**, **customers list** (orders count only, no personal data beyond what the API exposes).
- **Settings:** admins list (invite / remove), store info.

## Build order (commit after each phase)
1. Setup: Next.js + Tailwind + shadcn/ui + next-intl, brand config, login page, protected layout, sidebar (bottom bar on mobile), mock API adapter, `gen:api` script.
2. Overview page + orders list/detail (against mock).
3. Products CRUD with variants and image upload.
4. Catalog, shipping fees, slides/banners, discount codes.
5. Connect everything to the real API; order confirmation → delivery company; new-order alerts.
6. Invoices / delivery slips, customers, settings.
7. Polish: loading/empty/error states, accessibility, performance.

## Things the owner must do himself (ask step by step)
- Connect this repo to **Vercel** once and set `NEXT_PUBLIC_API_URL`.
- Create the first admin user (the API repo will document how).

## Everything editable (owner's rule)
Whatever the storefront shows must be editable here. When `store-web` gets a new element, add: the API fields/endpoints (write them under `## Needs from API`), and a screen in this dashboard (nav entry, list + edit form, preview when it helps). Reuse `src/components/form/*` (I18nFields ar/fr/en, ImageField, DateTimeField, SwitchField, FormSheet).

## Rules
- Run `npm run build` and `npm run lint` before every push; fix all errors.
- Small, clear commits on `main` unless the owner asks for branches.
- Keep `## Progress` up to date. If the API is missing something the dashboard needs, write it under `## Needs from API` so the owner can pass it to the `store-api` session.

## Progress
- [x] Phase 1 — setup: Next.js 16 + Tailwind 4 + shadcn/ui (button, input, label, card, badge, sheet, skeleton — written by hand, `components.json` ready) + next-intl (ar/fr via cookie), brand identity shared with the storefront (wordmark + black ADMIN tag), login page (server action, httpOnly cookie), protected layout (`src/proxy.ts` + `requireSession`), sidebar (desktop) / bottom bar + "More" sheet (mobile), mock API adapter, `gen:api`, noindex
- [x] Storefront content screens (mock, in-memory): **Brands** (add/edit/delete/hide/reorder brands + brands-strip settings: show, animation on/off, speed, pause on hover, title; live preview), **Offers & sales** (banners with ar/fr/en texts, image, dark/light, button + link, schedule, countdown, status), **Content** (announcement bar text with preview)
- [x] **Connected to the real API** (2026-11-26): generated types (`npm run gen:api`), brands / strip / offers / sale page / announcement / uploads all work against store-api; the overview page shows a notice until `/admin/stats/overview` exists. Use `NEXT_PUBLIC_API_URL` + `NEXT_PUBLIC_USE_MOCK=false`. Local demo login with the API's `npm run dev:local`: `admin@store.test` / `admin1234`.
- [x] **Orders** (2026-11-26): list with status tabs, search (order/tracking number) and paging; detail page with items/totals/payment, customer contact only while pending (call + WhatsApp), **confirm** (tracking number; personal data erased), status flow (shipped → delivered / returned), cancel (stock restored), print slip; live **new-order bell** (polls every 20 s, badge + beep); overview now uses the real statistics endpoint. Mock mode has in-memory sample orders.
- [x] **Catalog management** (2026-11-27): products (list, search, publish/hide, create/edit/delete with ar/fr/en texts, category, brand, several photos resized in the browser, reorder + cover, variants table with quick size sets), inventory (bulk price / compare-at / stock, % discount tool, low-stock filter), categories and collections (CRUD, reorder, product picker). Mock mode has an in-memory sample catalog.
- [x] **Phase 5b screens** (2026-11-27): shipping (`/shipping`: 58-wilaya table edited in place with search, same-fee tool, free-delivery threshold), discount codes (`/discounts`: CRUD, kind/value/min/limit/schedule, duplicate → clear error), hero slides (section on `/content`: image, ar/fr/en text, collection or custom link, reorder, schedule). Mock mode has sample data for all three.
- [x] **Phase 6 screens** (2026-11-28): delivery company picker on `/shipping` (manual / Yalidine, chosen from the API's list); with a company selected, "Confirm order" has no tracking field — the server creates the parcel; order page shows delivery status + "refresh parcel status"; card payment status already shown.
- [x] **Home sections screens** (2026-11-29) on `/content`: category cards (image, ar/fr/en text, link, reorder, hide), "why us" (6 slots, icon + title + text, show/hide), newsletter block texts + subscribers list (delete on request).
- [x] **Pages & contact** (2026-11-30) `/pages`: edit the 5 legal pages (title + text in ar/fr/en, published / draft flags) and the store contact details (phone, WhatsApp, email, address, opening hours).
- [x] **Women's page** (2026-12-01): product field "who is this for" (women / men / all) in the product form and a one-tap select on each product row; "Women's page" section on `/content` (show/hide, title + subtitle ar/fr/en, cover image).
- [x] **Men's page** (2026-12-02): "Men's page" section on `/content` next to the Women's page (same form: show/hide, title + subtitle ar/fr/en, cover image).
- [x] **SEO texts** (2026-12-03): shop title and description for Google / social cards (ar/fr/en) in the "Pages & contact" screen.
- [x] **Color swatches** (2026-12-05): in the product form each variant has a round color picker (20 common colors + any exact color; one color = one dot for all its sizes) and each photo can be linked to a color ("Color of this photo").
- [x] **New visual identity** (2026-12-05): dark frosted-glass look from the owner's reference — warm charcoal background with an orange glow, translucent blurred cards, orange accent (active items, primary buttons), floating icon-only pill sidebar (floating pill bar on mobile), Poppins headings. Tokens live in `src/app/globals.css` + `src/config/brand.ts` (`--ink` is the orange accent, `--paper` the dark base); a **dark/light toggle** in the top bar (and on the login page) switches to the light black-and-white look (`data-theme` on `<html>`, cookie `theme`, `ThemeToggle`; light overrides live in `globals.css`, `light:` Tailwind variant for the few hard-coded colors); behaviour unchanged. The dashboard no longer shares the storefront's black/white look.
- [x] **Net profit** (2026-12-05) `/profit`: period picker (this month / last month / 7 / 30 days / custom), big net-profit card, step-by-step calculation (sales, delivery fees collected, product cost, delivery cost, card fees, return losses, ads, other expenses), warnings (items without cost, wilayas without delivery cost), expenses list (add / edit / delete; ads with platform) and calculation settings (return fee, returned goods lost, card commission). Cost price per variant in the product form and inventory; delivery cost per wilaya in `/shipping`. **Profit per product** section (sold / returned / sales / cost / delivery / return loss / profit; the return cost stays with the product even when resold). Returned parcels go back to stock (API 0.16.1).
- [x] **Sold-out sizes per color** (2026-11-28): the products list shows, under each product, which color + size combinations are out of stock ("Sold out: brown 40, 42"), and the overview low-stock list now shows the color too (API 0.17.0).
- [x] **WhatsApp confirmation** (2026-11-28): the pending order has an "Ask on WhatsApp: do you confirm?" button (ready text with name, number, total); after approving, a one-time "Send the tracking number on WhatsApp" button (the customer's phone is erased right after); editable texts (ar/fr/en) in `/pages` → "WhatsApp messages" (API 0.18.0). `/shipping` → "Tracking link at the delivery company" (one https link per company with `{tracking}` where the parcel code goes); the order page then has "Open the parcel on the carrier's site" (API 0.18.1).
- [x] **Ads** (2026-11-28) `/ads`: link builder (platform + campaign + creative → a tagged link to put in the ad, with copy button) and the campaign results table (orders, delivered / returned, ad spend, sales, profit before and after ads, return on ad spend, cost per order; period picker); each order page shows the ad it came from; expenses of category ads take a campaign name so spend matches results (API 0.19.0).
- [x] **Settings + Customers** (2026-11-28): `/settings` = my account (signed-in email, language, dark/light, log out), team (list, invite by email, remove; not yourself or the last admin) and shortcuts to the store settings; `/customers` = customers with an account (search, sort by spending / recent / orders / new, orders, spending, return warning, private note, call + WhatsApp) and a summary of guest orders (guests cannot be listed: their personal data is erased after confirmation). The language switch is now also in the phone top bar (API 0.20.0).
- [x] **Repeat buyers and refused parcels** (2026-11-28): each order shows a buyer history card (code, previous orders delivered / returned / cancelled, advice, "same connection" hint) and a badge (loyal / returned one parcel / returns parcels) in the orders list and on the order page; `/customers` gets two tabs, "Repeat" and "Return parcels", listing buyers by short code with their orders. Based on one-way fingerprints of the phone number (API 0.21.0): no number is kept.

- [x] Store name + logo, own delivery companies (2026-12-02): `/settings` has a "Store name and logo" card (`GET/PUT /admin/brand`, shown on the storefront); `/shipping` lets the owner add other delivery companies by name with their tracking links (`customCompanies`, API 0.23.0) and the order confirm form suggests them (datalist). The dashboard header, sidebar mark and browser title also use the store name (read from the public `GET /catalog/site`, so the login page shows it too). The same card also takes the square **app icon** (`iconUrl`): the storefront turns it into the browser-tab, iPhone home-screen and manifest icons; the dashboard's own tab uses it too.

- [x] Footer legal notice (2026-12-04): `/content` → the announcement-bar form also edits the "legal notice" (ar/fr/en, `GET/PUT /admin/site` `disclaimer`, API 0.25.0) shown in the footer of every storefront page; it starts with the owner's "independent store, not affiliated" text.

- [x] **Dashboard reorganization, phase 1** (2026-12-04): six groups — Overview; Sales (orders, customers, discounts); Catalog (products, categories & collections, brands); Storefront (`/storefront/{home,audiences,offers,pages}` with tabs); Marketing & finance (`/ads`, `/profit`); Settings (`/settings` = index of cards → `identity`, `store`, `shipping`, `whatsapp`, `team`, `account`). Grouped, foldable desktop sidebar; grouped "More" sheet on phones (`src/config/nav.ts` drives both). Old addresses `/content`, `/offers`, `/pages`, `/shipping` redirect. Orders show three separate badges (order / shipping / payment). Nothing removed, no API change.

- [x] **Dashboard reorganization, phase 2** (2026-12-04): the overview gains an "estimated net profit" card (this month / last 7 / last 30 days, from `GET /admin/profit`, links to Finance); it is hidden if the report fails. No API change.

- [x] **Lazy sections** (2026-12-04): long screens show their sections closed AND load nothing until opened — `LazySection` (`src/components/ui/lazy-section.tsx`): tapping a title goes to `?open=<id>` and only then renders (and fetches) that section, so the dashboard is short and the API/database are not queried for sections nobody looks at. Used on Storefront → Home (announcement + legal notice, slides, category cards, why us, newsletter), Women & Men, Offers → sale page, Settings → Shipping (fees table, free delivery, delivery company). Pass section content as an element of an async server component. `Collapsible` (`<details>`) also exists for small, already-loaded sections. No API change.

- [x] **Looks** (2026-12-04): Storefront → Home → "Looks" section (lazy): add / edit / reorder / hide / delete outfit photos, optional collection (also shown on its page), products picked in order (first opens when tapped, ≤12); `ProductPicker` takes `legend` / `hint` / `max` (API 0.26.0).

- [x] **Overview on demand** (2026-12-06): "Best sellers" and "Low stock" on the overview are `LazySection`s (closed, nothing fetched until opened; `getOverview(token, locale, "")` skips both lists). Low stock lists product names only (one row each, sold-out / low count); tapping a product (`?open=stock&product=<id>`) fetches and shows its stock left per color and size (API 0.29.0). `LazySection` now accepts a `basePath` that already has a query string.

- [x] **Delete an order** (2026-12-06): order page → "Delete order" card (any status, confirmation dialog with the order number); pending/confirmed orders give their stock back, the parcel at the delivery company is not cancelled (the hint says so); back to the list after deleting (API 0.27.0).

- [x] **Shop sales** (2026-12-06) `/store-sales` (Sales group): tap a product in a grid of photos (24 per page, `listProducts`; the chosen one is loaded with `getProduct`, `?product=<id>`) or search by name, pick color + size (stock left shown), quantity, price (default = variant price), time (Algeria time) and note → "Sold in the shop" (stock goes down at once); the day's list (time, product, color/size, qty × price, total; day picker, totals) with delete (stock back). Profit page shows "Shop sales" and their cost (API 0.30.0).

- [x] **Color name follows the dot** (2026-12-06): in the product form, picking a common color on a variant renames it when its name is empty or is a common color ("black" → "red", that row only); a name the owner typed himself is kept and the new shade goes to every row of that color. Typing a common color name moves the dot unless an exact custom shade was chosen. No API change.

- [x] **Color names in the dashboard language** (2026-12-06): common colors are still stored by their English key (`black`, `red`…, the storefront translates them per visitor), but the product form shows them in the dashboard language and recognises a common color typed in Arabic, French or English with common spellings (`src/lib/color-lookup.ts`: "أحمر" / "احمر" / "rouge" / "red" → `red`, "bleu marine" → `navy`, "kaki" → `olive`…; the dot follows; the field keeps the typed text until it loses focus); photo-color select, inventory and order lines show translated names too (`colorName`). Names the owner types himself stay as typed. No API change.

- [x] **Category tree + kids** (2026-12-07): Catalog → each category can sit under another one ("Under which category?" in its form; ≤4 levels; the list is shown as an indented tree, arrows reorder among sister categories; deleting a category with sub-categories is refused with a clear message). Product form category list is indented; "Who is this for?" (form + one-tap select on each row) gains Kids: Garçon / Fille / both. Storefront → "Women, Men, Kids" gets a Kids' page section (show/hide, title, subtitle, cover). The storefront builds the breadcrumbs (Accueil › Homme › Vestes › Doudounes) from this (API 0.31.0).

- [x] **Shop the look + look price** (2026-12-08): Storefront → Home → Looks: each look gets a name (ar/fr/en), the color of each piece as worn in the photo (typed in any language, stored by its common key like products) and a "discount when every piece is bought" percent with a live preview (pieces total → look price → customer saves); the list shows the name and "-10% · look price". The order page shows the look discount line apart from the promo code (API 0.32.0). `ProductPicker` gains `onChange`; `LookPieces` (client) holds the pieces, colors and percent.

- [x] **Automatic background removal for looks** (2026-12-09): the look photo field has "Remove the background automatically" (on by default). The photo is cut out in the owner's browser with MODNet (human matting, Apache-2.0, ~7 MB, loaded once then cached by the browser) through `@huggingface/transformers` (`src/lib/remove-background.ts`), trimmed around the person and saved as a transparent WebP (PNG on Safari, `optimizeImage({keepAlpha})`), so models stand cleanly on the storefront's look stage. Unticking redoes the photo without cutting; if it fails (no connection, no person found) the photo is kept as it was. `ImageField` gains `cutout`. No API change.

- [x] **Background removal for product photos — removed** (2026-12-09): MODNet (made for people) punched holes into a jacket photographed alone, so the option was taken out of the product form; product photos are uploaded as they are. Looks keep the cut-out. A general cut-out model (BiRefNet) may come later.

- [x] **Precise cut-out (BiRefNet)** (2026-12-09): `removeBackground(file, {engine, trim})` has two engines: `fast` = MODNet (people only, phone-friendly) and `precise` = BiRefNet lite 512 (`studioludens/birefnet-lite-512`, MIT, fp16 ~100 MB, revision pinned; any foreground object: garment alone, bag, shoes). Precise uses WebGPU when the GPU supports fp16 (`shader-f16`), else WASM (~15–35 s per photo on a CPU). Look photo field: "Fast / Precise" choice under "Remove the background" (fast by default; switching redoes the photo). Product form: "Remove the background of new photos (precise)" back, off by default, keeps the photo's framing (`trim: false`). Failures keep the original photo and log a console warning. No API change.

- [x] **Cut-out on every image upload** (2026-12-09): `CutoutChoice` (`src/components/form/CutoutChoice.tsx`: "Remove the background" + Fast / Precise) is in every `ImageField` (logo, app icon, slides, offers, category cards, page covers, looks…) and in the product photos card. Off by default everywhere except looks; looks start on Fast and are trimmed (`trim`), other fields start on Precise and keep their framing. No API change.

- [x] **Look color versions** (2026-12-10): Storefront → Home → Looks → "The same look in other colors": extra photos of the same model (cut-out like the main photo) with the color of each piece in that photo (typed in any language; empty = as in the main photo). The storefront swaps the model photo when the customer picks those colors (API 0.33.0 `versions`). Server-action body limit raised to 4 MB (Vercel's limit is 4.5 MB) so a few photos fit in one save.

- [x] **Size guides + ad pixels** (2026-12-10): Catalog → **Size guides** (`/size-guides`, `/size-guides/{id|new}`): list (sizes, measures, used by, "find my size"), reorder, delete; editor with ready-made starting points (men's tops, women, trousers, shoes, kids), measures as columns (common ones translated by the API, or a custom name in ar/fr/en), one row per size, optional height (cm) / weight (kg) ranges for "find my size", how to measure + diagram + fit note (ar/fr/en), cm or inches. Category form: "Size guide" (inherited by sub-categories); product form: "Size guide" (default = the category's). Marketing → **Facebook & TikTok pixels** (`/tracking`): pixel IDs, server sending status (env tokens in store-api), test event code + "send a test purchase", when a purchase counts (placed / confirmed — recommended / delivered), cookie consent bar (on by default, text ar/fr/en), privacy note. Order page shows whether the purchase reached Meta / TikTok (API 0.34.0).

- [x] **Back-in-stock requests** (2026-12-10) `/stock-alerts` (Sales group, BellRing): stats (waiting / ready / told in 30 days), tabs "back in stock" and "still sold out", one card per size (photo, color, size, stock, people), each customer with masked phone, WhatsApp button (ready text in his language) and "Sent" (erases the phone), "all sent", delete; WhatsApp messages settings gain "4) The size is back" (API 0.35.0).

- [x] **Reviews** (2026-12-10) `/reviews` (Catalog group, Star): tabs pending / published / hidden with counts (opens on pending when some wait), one card per review (product photo + link, stars, name, verified buyer, text, photos, order number), publish / hide / delete, public reply; settings (reviews on the storefront on/off, publish without checking) (API 0.36.0).

- [x] **Team permissions** (2026-12-11): `/settings/team` — each member shows their role and parts; "Access" sheet (`AccessPicker`: ready-made roles owner / orders / catalog / marketing that tick their parts, ticking by hand turns into the matching role or custom) for everyone but yourself; the add form picks the role too and has two ways: "create the account with a password" (default; the owner hands over email + password, no email sent, "Propose" makes a 10-character password; 409 `email_taken` → use the invitation) or "send an invitation email"; each member (not yourself) has a "Password" sheet to set a new one (`setPasswordAction`, `PUT /admin/admins/{id}/password`). The layout reads `GET /admin/me` (`getAccess` in `src/lib/access.ts`, owner if the API is older), shows only the allowed screens in the sidebar / bottom bar / settings hub (`navFor`, each nav item has `perm`) and shows "no access" for a blocked screen (path from the `x-pathname` header set in `src/proxy.ts`; `/` goes to the first allowed screen). Without finance: no cost column in the product form, inventory and shipping, no profit card on the overview; without delete: no delete button on orders/products. `src/lib/roles.ts` mirrors the API presets (API 0.37.0).

- [x] **Forgot / reset password** (2026-12-12): "Forgot your password?" on the sign-in page → `/forgot-password` (email link, API `app: "admin"`) and `/reset-password` (reads the recovery session from the link, clears it from the address bar, new password twice, then signs in; members only). Both pages are public in `src/proxy.ts` (`PUBLIC`) and use `AuthShell`. Sign-in shows "too many attempts" on 429 (API 0.38.0).

- [x] **Delete a customer** (2026-12-12): customer page → "Delete customer" card (only with the delete permission; confirmation; `DeleteCustomer` + `deleteCustomerAction`) removes the account, profile, favorites and note for good; orders stay as guest orders; a team member's account shows "remove from the team first" (API 0.40.0).

- [x] **Delivery company timeout** (2026-12-12): confirming an order shows a clear message when the company did not answer in 15 s (504 `delivery_timeout`: check its dashboard before retrying; the order stays pending) (API 0.41.0).

- [x] Error monitoring (2026-12-13): Sentry (EU, project `store-admin`): `src/instrumentation-client.ts`, `src/instrumentation.ts` (+ `src/sentry.server.config.ts`, `src/sentry.edge.config.ts`), `src/app/global-error.tsx`, `withSentryConfig` in `next.config.ts` (source maps only when `SENTRY_AUTH_TOKEN` is set). Privacy rules in `src/lib/sentry-privacy.ts`: no user/IP, cookies, headers, bodies, query strings or `#…` parts (order tokens, sign-in links), no session replay, phones/emails masked; 10 % of page loads traced. Env `NEXT_PUBLIC_SENTRY_DSN` (set in Vercel); off without it.

- [x] **Visitors** (2026-12-13) `/analytics` (Marketing & finance group, BarChart3, permission `analytics`): period picker (default last 30 days), visitors (with change vs the previous period), pages opened, orders, conversion rate, day-by-day bars, purchase funnel (visited → product → cart → checkout → ordered, % of the previous step), most viewed products with pieces ordered (amber when much viewed, rarely ordered), sources, top pages, devices, languages, searches; privacy note. New permission `analytics` in `src/config/nav.ts` / `src/lib/roles.ts` (marketing role includes it) and the team screen texts (API 0.42.0).

- [x] **Security hardening** (2026-12-13): `safeNext` (`src/lib/auth.ts`) refuses backslashes, control characters, encoded `//` and other origins after sign-in (no open redirect to another site); `next.config.ts` adds CSP `frame-ancestors 'none'; base-uri 'self'; object-src 'none'`, `X-Content-Type-Options: nosniff`, `Permissions-Policy`, HSTS; `overrides.sharp` ^0.35.5 (libvips fixes in the background-removal library's copy). `tar` (install time only, pulled by `onnxruntime-node`) waits for a `@huggingface/transformers` update.

- [x] **Security re-check** (2026-12-13): `poweredByHeader: false` (no `x-powered-by`); build tools updated (`cross-spawn`, `minimatch`). Only `tar` is left (install time, waits for `@huggingface/transformers`). The store logo / icon fields now refuse images from other sites (API 0.42.3, 422 `not_uploaded`); `ImageField` already uploads, so nothing changes for the owner.

- [x] **Leaked passwords** (2026-12-14): reset page (`password.errors.pwned`), add-member form (`settings.errors.pwned`) and the member's "Password" sheet (`team.errors.pwned`) show a clear message when the API refuses a password found in known data leaks (`pwned_password`, API 0.43.0).

- [x] **CI** (2026-12-14): GitHub Actions on every pull request to `main` and every push to `main` — `.github/workflows/ci.yml` (type check, lint, build; `npm audit --audit-level=high`; gitleaks secret scan) and `codeql.yml` (CodeQL `security-extended`, also weekly); `.github/dependabot.yml` (npm + actions, weekly, grouped). Read-only tokens, actions pinned to full commit SHAs, Node 26 like Vercel.
  `tar` is overridden to ^8.1.8 (no known vulnerability left) and `.npmrc` sets `onnxruntime-node-install-cuda=skip`: the onnxruntime-node install script would otherwise download CUDA files on every Linux install (Vercel, CI) and is the only code that calls `tar` (its tar 7 API breaks with tar 8). Removing the `.npmrc` line requires removing the `tar` override too.

- [x] **WhatsApp messages on demand** (2026-12-15): Settings → WhatsApp shows the four messages as closed `LazySection`s (ask, confirm, tracking, back in stock); only the opened one is loaded, and its form saves that message alone (`saveWhatsappMessageAction` reads the others back and sends them unchanged). Keys in `settings/whatsapp/keys.ts`. No API change.

- [x] **Order waiting time** (2026-12-15) `/settings/orders` (Settings group, Timer, permission settings): how many hours a pending order waits before the API cancels it by itself (1–720, default 12; quick choices 6 h / 12 h / 1–3 days; `GET/PUT /admin/order-settings`); the order page of a pending order shows "cancelled automatically if not confirmed before …" (`AdminOrderDetail.autoCancelAt`, Algeria time) with a link to change it (API 0.45.0).

- [x] **Barcodes** (2026-12-15): Catalog → **Receive goods** (`/products/receive`: scan each piece with a USB/Bluetooth scanner (keyboard + Enter) or the phone camera (`CameraScanner`, `@zxing/browser`; `Permissions-Policy camera=(self)`), lines kept in this browser until "Add to stock" → `POST /admin/variants/receive`; an unknown code is linked to the right color/size on the spot); **Barcode labels** (`/products/labels`, also from the product page: choose sizes + copies, 50×30 mm thermal roll or A4 sheet of 24, name/price optional; variants without a code get the store's own EAN-13 `200…` when printing; bars drawn by `src/lib/barcode-bars.ts` = EAN-13 or Code 128, checked by decoding); product form: barcode field + camera per variant (409 `barcode_taken`, 422 `invalid_barcode`); shop sales: scan box opens the scanned color/size ready to sell (lookup also allowed with the orders permission). Menu highlight now picks the most specific item (API 0.46.0).

## Upgrade notes
Things to do when a dependency changes version.
- **Sentry SDK major upgrade:** in `next.config.ts`, `withSentryConfig({ sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN } })` is deprecated since `@sentry/nextjs` 11.x (build warning). When moving to the next major version, replace it with `sourcemaps: { upload: Boolean(process.env.SENTRY_AUTH_TOKEN) }` (check the new docs), then run lint + build and confirm the Vercel build log still says "Successfully uploaded source maps to Sentry".

## Needs from API
Temporary shapes are in `src/lib/api/types.ts`.
- `GET/POST /admin/brands`, `PUT/DELETE /admin/brands/{id}`, `POST /admin/brands/{id}/move` `{ direction: -1|1 }` — `AdminBrand { id, name, logoUrl, href, isActive }`
- `GET/PUT /admin/brands-strip` — `{ enabled, animated, speed (5–120 s per loop), pauseOnHover, title: {ar,fr,en} }`
- `GET/POST /admin/offers`, `PUT/DELETE /admin/offers/{id}` — `AdminOffer { id, label, title, subtitle, ctaLabel: {ar,fr,en}, href, imageUrl, theme: "dark"|"light", showCountdown, startsAt, endsAt (ISO), isActive }` (DB table `offers` already exists; countdown requires `endsAt`)
- `GET/PUT /admin/site` — `{ announcement: {ar,fr,en} }` (empty hides the bar)
- `GET/PUT /admin/sale-page` — `{ enabled, title: {ar,fr,en}, subtitle: {ar,fr,en} }` (**done**, screen on the Offers page)
- `POST /admin/uploads` (multipart `file`; PNG/JPEG/WebP/GIF ≤ 3 MB, **no SVG**) → `{ url }` (Cloudflare R2). The dashboard resizes and converts every picked image to WebP in the browser first (`src/lib/image-optimize.ts`, used by `ImageField`): logos ≤ 600 px, offer/banner ≤ 1400 px, product photos ≤ 1600 px.
- `POST /auth/login` `{ email, password }` → `{ accessToken, expiresIn, user: { id, email, role } }`; 401 on bad credentials, 403 if role ≠ `admin` (or return the role and the dashboard refuses).
- **done in API 0.3.0:** `GET /admin/orders`, `GET /admin/orders/{id}`, `POST /admin/orders/{id}/confirm`, `POST /admin/orders/{id}/status`, `GET /admin/events`, `POST /admin/events/read`.
- `GET /admin/stats/overview` (**done**) → `{ newOrdersToday, revenue: { today, week, month }, revenueLast7Days: number[7], ordersByStatus: { pending, confirmed, shipped, delivered, cancelled, returned }, topProducts: [{ id, name, image, unitsSold, revenue }], lowStock: [{ variantId, productName, size, stock, image }] }` (integer DZD).
