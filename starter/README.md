# Astro Business Website Template

A production-ready Astro website skeleton for local businesses. Built with Astro, Tailwind CSS v4, and TypeScript. Optimized for SEO, accessibility, and performance.

## Gates

```bash
npm run build
npm run check:platform   # headers, max-image-preview, colour-scheme, hero priority, dimensions, h1, tabindex, budgets
npm run qa               # every page at 390 / 768 / 1440: full-page screenshots, horizontal overflow,
                         # console + page errors, axe-core a11y → qa/index.html contact sheet
npm run lighthouse       # mobile Lighthouse on dist/: perf / accessibility / best-practices / SEO
```

`check:platform` asserts what Lighthouse still scores 100: the things that ship broken and silent.
`qa` and `lighthouse` need Chromium once per machine: `npm run qa:setup` (installs Playwright's
Chromium; no separate Chrome download, Lighthouse reuses the same binary).
Rules behind the platform gate: `BROCHURE-SITE-RULES.md` §9, §9.7, §18. QA tooling contract: §7.17.11.

`npm run qa` fails (exit 1) on: HTTP != 200, horizontal overflow (`scrollWidth > innerWidth`, with the
offending elements named), console/page errors, HTTP 4xx/5xx subresources, or axe violations at
`serious`/`critical` impact. `qa/` is gitignored. Useful env vars: `BASE` (test a running server instead
of `dist/`), `QA_VIEWPORTS=390,1440`, `QA_PAGES=/about/,/contact/`, `QA_NO_AXE=1`, `QA_MAX_A11Y=moderate`.
Lighthouse thresholds: `LH_PAGES=/`, `LH_MIN_PERF=0.85 LH_MIN_A11Y=0.95 LH_MIN_BP=0.90 LH_MIN_SEO=0.95`
(accessibility and SEO fail the gate; performance and best-practices print a warning).

## Design direction before sections

Before writing section code, pick 2–3 reference lenses and a shortlist of 6–8 real sites from the free
galleries in `../docs/REFERENCES.md`; put screenshots and a one-line "what to take" per reference on
`docs/reference-sheet.html`, let the owner pick 2, and write the result into `DESIGN-SYSTEM.md`. Take
systems (composition, type, rhythm), never markup, copy or brand.

## Scroll reveal

The house canon scroll-reveal layer ships in `src/layouts/Layout.astro` + `src/styles/global.css`:
an inline `<head>` script adds `html.js`, an inline script right after `<main>` tags headings,
paragraphs, `[data-motion]` / `[data-animate]` elements, `.grid > *` and `figure` with `data-reveal`
(70 ms per-parent stagger, capped at 280 ms; an existing `--motion-delay` is honoured), and one
`IntersectionObserver` adds `.is-in` once (opacity + 18 px translate, 600–700 ms). Reduced motion tags
nothing; no JS stays visible (`html.js` gates the CSS); `@media print` forces visible.

- Add motion to a new component with `data-motion` or `data-motion style="--motion-delay:120ms"`.
- Opt a block out with `data-no-reveal` (fixed/sticky, hidden, `[data-slider-track]` and `#mobile-menu`
  descendants are skipped automatically).
- Keep the tagger inline: a bundled module runs after first paint and the content flashes.

## Quick Start — Using This Template for a New Project

```bash
# 1. Copy the template
cp -r "path/to/this/template" my-new-project
cd my-new-project

# 2. Install dependencies
npm install
```

## Customizing for Your Business

### Step 1: Business Info & SEO — `src/data/site.config.ts`

Edit the single source of truth for ALL site data:

```ts
{
  name: "Your Business Name",
  url: "https://yourdomain.com",
  business: {
    legalName: "Your Business — Owner Name",
    address: { street, locality, region, postalCode, country },
    contact: { phone, email, whatsappUrl },
    social: { facebook, instagram, twitter },
    hours: { display, schema },
    // ...
  },
  nav: { main: [...], footer: [...] },
  seo: { themeColor, author, twitterHandle, ... },
  rating: { value, count },
  reviews: [...],
}
```

### Step 2: Page Content — `src/data/content/*.ts`

| File | Content |
|---|---|
| `testimonials.ts` | Customer reviews and ratings |
| `faq.ts` | FAQ questions and answers |
| `delivery-areas.ts` | Service/delivery area descriptions |
| `gallery.ts` | Gallery images and alt text |
| `services.ts` | Product/service categories |

### Step 3: Brand Colors & Fonts — `src/styles/theme.css`

- Replace `--color-brand-50` through `--color-brand-950` with your palette
- Swap font files in `/public/fonts/` and update `@font-face` declarations
- Change `--font-family-sans` if using a different font

### Step 4: Replace Static Assets

| File | What to replace |
|---|---|
| `public/logo.svg` | Your logo SVG |
| `public/favicon-*.png` | Your favicons |
| `public/apple-touch-icon.png` | Apple touch icon |
| `public/manifest.json` | Update `name`, `short_name`, `description` |
| `public/sitemap.xml` | Replace all domain URLs and image captions |
| `public/robots.txt` | Update sitemap URL if domain changes |
| `Images/` directory | Replace with your own images |

### Step 5: Run & Deploy

```bash
npm run dev           # Start dev server on localhost:4321
npm run build         # Build production site to ./dist/
npm run preview       # Preview the production build
```

## Project Structure

```
src/
├── data/
│   ├── site.config.ts          ★ Single source of truth for all business data
│   └── content/                ★ Page content separated by type
│       ├── testimonials.ts
│       ├── faq.ts
│       ├── delivery-areas.ts
│       ├── gallery.ts
│       └── services.ts
├── components/                  Reusable Astro components
│   ├── Layout.astro            HTML shell, SEO metadata, structured data
│   ├── Header.astro            Sticky navigation (reads from config)
│   ├── Footer.astro            Multi-column footer (reads from config)
│   ├── Hero.astro              Full-screen hero section
│   ├── CTA.astro               Call-to-action component
│   ├── Features.astro          Feature cards grid
│   ├── TestimonialsSlider.astro
│   ├── DeliveryAreasSlider.astro
│   ├── FAQ.astro (inline)
│   ├── Lightbox.astro
│   ├── Breadcrumbs.astro
│   └── ...
├── pages/                       Route files (one .astro per URL)
│   ├── index.astro
│   ├── about.astro
│   ├── services.astro
│   ├── contact.astro
│   ├── faq.astro
│   ├── gallery.astro
│   └── 404.astro
├── styles/
│   ├── theme.css               ★ Brand colors, fonts, border-radius
│   └── global.css               Structural CSS (animations, components, layout)
└── utils/
    └── images.ts                Responsive image helpers (srcset/sizes)
```

## Key Features

- **Single-source configuration** — Change business info, SEO, and content in 3 files
- **JSON-LD structured data** — `LocalBusiness`, `WebSite`, `FAQPage`, `ContactPoint`, `ItemList`, `BreadcrumbList` schemas auto-generated from config
- **Self-hosted fonts** — No Google Fonts request chain; Manrope variable with Latin + Greek subsets
- **Responsive images** — `srcset`/`sizes` with WebP for all display contexts
- **Scroll animations** — canon scroll-reveal layer (IntersectionObserver, staggered, `html.js` gated, reduced-motion and no-JS safe; see Scroll reveal above)
- **Production-ready SEO** — Open Graph, Twitter Cards, canonical, hreflang, robots, Google verification
- **PWA-ready** — Manifest, favicons, apple-touch-icon
- **Accessible** — Skip-to-content link, ARIA labels, semantic HTML
- **Performance** — Static site generation, font preloads, hero image preload, lazy loading

## Tech Stack

| Layer | Tech |
|---|---|
| Framework | Astro (static generation) |
| CSS | Tailwind CSS v4 |
| Icons | astro-icon + Lucide |
| Images | srcset/sizes WebP |
| TypeScript | Strict mode |

## License

MIT — Use freely for your own projects.
