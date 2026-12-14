# Botanical Journals

Botanical Journals is a provisional market for Mandy Lebides's drawings, canvases, binding samplers and small books. The four visible categories and twenty-four approved studio presentation images are checked into this repository. Where source photos are available, gallery entries link to them. Botanical bookmarks remain hidden until ready.

Individual prices, stock and delivery terms have not been confirmed. The public site therefore shows the galleries without taking orders. Checkout and studio administration are disabled until a future host and a durable inventory, order and payment system are selected. No database, object-storage bucket or migration is needed to build and display the current site.

## Current setup

- Vinext, React and TypeScript build the site. Cloudflare Workers hosts the current preview; the repository's public images and category data do not require a Cloudflare storage service.
- Category names and visibility live in [`lib/market.ts`](lib/market.ts). Image paths, captions and approved titles live in [`lib/studio-photos.ts`](lib/studio-photos.ts), with the files under `public/images/`.
- The catalogue and journal data modules return no priced listings or published entries yet. The checkout page remains a coming-soon page even if an old public checkout flag is set. Payment callbacks, admin writes and image uploads are absent.
- Brevo double opt-in newsletter and transactional contact delivery are optional. Both server routes are off by default. Contact also requires Cloudflare Turnstile.
- The Worker adds response security headers, a report-only content security policy and approximate rate limits on enabled forms. A future host will need its own equivalent of those Worker controls.

## Local development

Requires Node.js 22.13+ and npm.

1. Run `npm ci` in `dori-site`.
2. Copy `.env.example` to `.dev.vars`. Set `SITE_URL` to your local URL if you test contact or newsletter; leave those forms disabled until their providers are configured.
3. Run `npm run dev` and open the printed URL.
4. Run `npm run build` before a Workers deployment.

There is no database setup step. Current Cloudflare Workers Builds settings are build root `/dori-site`, build command `npm run build`, and deploy command `npx wrangler deploy`. The generated config is `dist/server/wrangler.json`.

## Adding content

Edit the checked-in category and photo data and add images under `public/images/`. Keep user-supplied artwork titles exactly as approved. Do not publish prices, stock counts or a purchase button until the future host has a durable order store that can verify prices and reserve stock atomically.

## Forms

Brevo newsletter subscriptions require an API key, list ID, double opt-in template ID and confirmation redirect URL. Set `NEWSLETTER_ENABLED=true` and `NEXT_PUBLIC_NEWSLETTER_ENABLED=true` only after those are configured. Contact requires a verified Brevo sender and destination plus Cloudflare Turnstile keys; set `CONTACT_ENABLED=true` and `NEXT_PUBLIC_CONTACT_ENABLED=true` only after both providers are configured. Server flags authorize the routes; public flags only show the forms. See [NEWSLETTER.md](NEWSLETTER.md) for the campaign template and account workflow.

## Future commerce host

Before taking payment, choose durable inventory and order storage, implement an authenticated admin workflow, and wire the payment provider to server-side order verification and idempotent callbacks. Validate stock reservations, delayed and duplicate payments, refunds, shipping rates and merchant policies in the payment provider's sandbox. The current repository does not process payments or store customer orders.

## Checks

Run `npx tsc --noEmit`, `npm run test:security`, `npm run build` and `npm audit --audit-level=high`. Check the public pages on desktop and mobile after changing imagery or styles. The full lint command currently reports pre-existing page rules and is not used as the security workflow gate.

## Launch checklist

- [ ] Confirm brand name, logo, editorial copy, artwork descriptions and approved photography.
- [ ] Confirm prices, inventory, editions, shipping, merchant contact details and policies.
- [ ] Choose the future host, storage and authentication system before enabling purchases.
- [ ] Complete payment sandbox tests and set server secrets in the host, never in this repository.
- [ ] Configure Brevo and Turnstile if the forms are to be enabled.
- [ ] Review Privacy, Terms, Shipping and Returns pages with South African legal advice.
- [ ] Set the approved domain and `SITE_URL`, replace draft no-index robots settings, and verify HTTPS.
