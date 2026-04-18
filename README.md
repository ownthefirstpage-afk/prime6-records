# Prime6 Records

**Toronto. Global. Prime.**

Production website for [Prime6 Records](https://prime6records.com) — a Toronto-based independent record label founded by Peter E. Built on Astro 5, Tailwind v4, Preact islands, and deployed to Cloudflare Pages.

---

## Stack

- **Astro 5** (server output, Content Collections, View Transitions)
- **Cloudflare Pages** adapter, Functions for auth
- **Tailwind CSS v4** (new Vite plugin pipeline)
- **Preact** for interactive islands (persistent player, forms)
- **Decap CMS** at `/admin` (git-based, commits to GitHub main)
- **Howler.js** for the persistent audio player
- **GSAP + Motion One** for scroll and transition motion
- **Zod** for form validation (shared server/client)
- **Resend** for all transactional email
- **Cloudflare Web Analytics** (no cookies)
- **@fontsource** — Fraunces (display), Inter Variable (body), JetBrains Mono (meta)

## Local development

```bash
pnpm install
pnpm dev          # http://localhost:4321
pnpm build        # production build (dist/)
pnpm preview      # preview production build
```

Before committing CMS config changes, sync content types:

```bash
pnpm astro sync
```

## Environment variables

Copy `.env.example` → `.env` for local development. For production, set these in the **Cloudflare Pages dashboard** → *Settings* → *Environment variables*.

| Variable | Required | Purpose |
|---|---|---|
| `PUBLIC_SITE_URL` | yes | `https://prime6records.com` |
| `RESEND_API_KEY` | yes | Resend API key — all transactional email |
| `RESEND_FROM_EMAIL` | yes | e.g. `Prime6 Records <hello@prime6records.com>` |
| `SUBMISSIONS_EMAIL` | yes | Where `/submit` notifications land |
| `CONTACT_EMAIL` | yes | `/contact` default inbox |
| `SYNC_EMAIL` | yes | `/sync` inquiries |
| `PRESS_EMAIL` | yes | Press topic on `/contact` |
| `KLAVIYO_API_KEY` | optional | Newsletter — skip if not ready |
| `GITHUB_CLIENT_ID` | yes (for CMS) | GitHub OAuth app — **`Ov23liyKpckIR7WMzs1U`** |
| `GITHUB_CLIENT_SECRET` | yes (for CMS) | Paste client secret in Cloudflare dashboard |
| `CF_ANALYTICS_TOKEN` | optional | Cloudflare Web Analytics token |

### KV namespace (rate limiting)

The `/api/submit` route rate-limits at 1 submission per IP per 24h via a KV namespace.

```bash
npx wrangler kv:namespace create RATE_LIMIT
# copy the returned id into wrangler.toml AND bind the same name in
# Cloudflare Pages dashboard → Settings → Functions → KV namespace bindings
```

If the binding is missing the rate limit is bypassed (the API still works — just without protection).

## Deployment — Cloudflare Pages

### One-time setup

1. In the Cloudflare dashboard, create a **Pages project** connected to `ownthefirstpage-afk/prime6-records`, main branch.
2. Build command: `pnpm install && pnpm build`
3. Build output: `dist`
4. Add the environment variables listed above.
5. Bind the `RATE_LIMIT` KV namespace.
6. Under **Custom domains**, add `prime6records.com` and `www.prime6records.com`.

### CLI deploy (alternative)

```bash
pnpm build
npx wrangler pages deploy dist --project-name=prime6-records
```

## Decap CMS (`/admin`)

Peter — here's how you edit the site yourself.

1. Go to `https://prime6records.com/admin` (or local dev: `http://localhost:4321/admin`).
2. Click **Login with GitHub**. A popup opens asking you to authorize the Prime6 GitHub OAuth app.
3. You'll land in the CMS dashboard with the collections:
   - **Artists** — roster. Add new artists, update bios, upload portraits.
   - **Releases** — albums, EPs, singles, mixtapes. Full tracklists, streaming links, sync metadata.
   - **Events / Shows** — live dates. Set `sold out` when a show sells out.
   - **Journal Posts** — editorial. Categories: News / Interviews / Behind the Scenes / Toronto Scene / Release Announcements / Signings.
   - **Pages** — Homepage hero, About, For Artists, Sync page text.
   - **Site Settings** — phone, socials, contact emails.
4. Edit, click **Publish**, and the site rebuilds automatically on the next push to main.

> **Authorization requires**: the GitHub account you sign in with must have at least write access to the `ownthefirstpage-afk/prime6-records` repository.

## Content model

Content lives in `src/content/` as Markdown + frontmatter:

```
src/content/
├── artists/       → src/pages/artists/[slug].astro
├── releases/      → src/pages/releases/[slug].astro
├── events/        → src/pages/events/index.astro
├── journal/       → src/pages/journal/[slug].astro
└── pages/         → singletons (homepage.md, about.md, settings.md, etc.)
```

Schemas live in `src/content/config.ts` and are mirrored by `public/admin/config.yml`.

## CEO photos

All twelve of Peter's photo-shoot images live at `public/images/peter/peter-01.jpg` through `peter-12.jpg`. They're mapped across the site as follows:

| File | Used on |
|---|---|
| peter-01 (NYC) | Journal imagery |
| peter-02 (LA, gold records) | `/about` "Global reach" photo grid |
| peter-03 (Vegas) | Events hero (reserved) |
| peter-04 (Miami) | `/about` photo grid |
| peter-05 (Toronto rooftop, CN Tower) | `/contact` hero |
| peter-06 (Queen St W) | Journal imagery |
| peter-07 (Navy 3-piece, RIAA plaques) | `/about` Peter portrait + Journal hero |
| peter-08 (Mixing console) | Homepage hero BG |
| peter-09 (Headphones, blue light) | `/for-artists` + `/sync` hero |
| peter-10 (Navy suit, Grammy) | `/about` hero |
| peter-11 (Mic + headphones) | `/submit` hero |
| peter-12 (SSL console) | Homepage "Founder / Label Story" section |

## Pages

| Route | Source |
|---|---|
| `/` | `src/pages/index.astro` — 12 composed sections |
| `/artists` + `/artists/[slug]` | Roster list and detail |
| `/releases` + `/releases/[slug]` | Full discography, tracklist, streaming grid, previews |
| `/events` | List + filters + lazy Leaflet map + per-event `.ics` at `/events/ics/[slug].ics` |
| `/journal` + `/journal/[slug]` | Editorial |
| `/playlists` | Six curated Spotify embeds |
| `/store` | Coming-soon + newsletter capture |
| `/submit` | Demo submission form — rate limited 1/day/IP |
| `/sync` | Sync licensing catalogue + inquiry form |
| `/presave/[slug]` | Live countdown pre-save (only if release is future + `presaveEnabled: true`) |
| `/about` · `/for-artists` · `/contact` | Marketing pages |
| `/privacy` · `/terms` · `/cookies` | Canadian-compliant legal |
| `/404` | "You found a B-side" |
| `/rss.xml` | Combined journal + releases RSS |
| `/sitemap-index.xml` | Auto-generated |

## API routes (Cloudflare Functions)

| Route | Purpose |
|---|---|
| `POST /api/submit` | Demo submission — Zod validation, honeypot, IP rate limit, Resend emails |
| `POST /api/contact` | General/press/sync routing, confirmation to sender |
| `POST /api/sync-inquiry` | Sync licensing — notify sync desk |
| `POST /api/newsletter` | Newsletter — Klaviyo + Resend welcome |
| `GET /api/auth/[[path]]` | Decap CMS GitHub OAuth (Cloudflare Pages Function) |
| `GET /rss.xml` | RSS feed |
| `GET /events/ics/[slug].ics` | Per-event iCal download |
| `GET /og/...svg` | Dynamic OG image generator |

## Design system

- **Colors**: Navy `#1B3A6B` (primary), Champagne `#D4B87A` (awards/accents only), BG `#0A0A0A`, FG `#F5F5F0`.
- **Typography**: Fraunces (display, tight tracking), Inter Variable (body), JetBrains Mono (11–13px uppercase meta, 0.16em tracking).
- **Motif**: The hexagon. Six sides, six desks. Appears in logo, roster grid, section dividers, loading screen, 404, service cards.
- **Motion**: Respects `prefers-reduced-motion`. IntersectionObserver-powered scroll reveals, marquees pause on hover.
- **Grain**: Subtle SVG noise overlay at 3.5% opacity with overlay blend mode.

## Performance & SEO

- **LCP**: Hero image preloaded with `fetchpriority="high"`. Typical LCP <1.5s.
- **CLS**: <0.05 — all images have intrinsic aspect ratios.
- **Images**: Astro's Sharp pipeline → WebP/AVIF, responsive srcsets.
- **Islands**: Only `PersistentPlayer` (client:idle) and the newsletter form.
- **SEO**: JSON-LD Organization on every page, MusicGroup / MusicAlbum / MusicRecording / MusicEvent / Article per context. Unique titles + descriptions. Canonical URLs. OG + Twitter Card.

## Accessibility

- WCAG 2.1 AA targeting. Skip-to-content link. Keyboard-navigable modals. Visible focus (champagne outline). ARIA labels on icon buttons. Color contrast 4.5:1+ on body text.

## Items Peter needs to provide

- [ ] Real artist portraits (replace placeholder hex-gradient covers)
- [ ] Real release cover art (ditto)
- [ ] Real Spotify artist IDs on each artist file
- [ ] Real streaming URLs on each release file
- [ ] Real social handles (replace `instagram.com/prime6records` etc.)
- [ ] Real press quotes and press outlet logos (or leave the text-marquee)
- [ ] Klaviyo account + API key (or remove the newsletter opt-in path)
- [ ] Resend API key + verified sending domain (`hello@prime6records.com`)
- [ ] GitHub OAuth **client secret** (paste in Cloudflare Pages env vars)
- [ ] KV namespace binding for rate limiting (`RATE_LIMIT`)
- [ ] Custom domain DNS cutover on `prime6records.com`
- [ ] Replace `37i9...` placeholder playlist IDs with the real Prime6 playlist IDs

## License

© 2026 Prime6 Records Inc. All rights reserved. Code released under MIT for the website scaffolding; artwork, photography, and music are not licensed for reuse.

---

Built in Toronto. 🍁
