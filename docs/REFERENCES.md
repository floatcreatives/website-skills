# Design references — choosing a direction before building

Free galleries of real, shipped websites. They are **art-direction and
structure references, not templates**: we look at how a site is composed, typeset
and paced, never copy its markup, brand or copy. No logins, no subscriptions.

## The galleries

| Site | Best for | Notes |
|---|---|---|
| [SiteInspire](https://www.siteinspire.com/websites) | Composition and art direction | ~8,400 sites filtered by *look*, not industry: Unusual Layout, Art & Art Direction, Typographic, Photography, Minimal, Grid Layout |
| [Land-book](https://land-book.com) | Section-level answers | Has a **Sections** library (hero, gallery, pricing, CTA blocks in isolation) plus website categories |
| [Refero](https://refero.design/sites) | Site styles + real app screens | Worlds of real sites by style; also web/iOS apps. Paid MCP/plugin exists, browsing is free |
| [Godly](https://godly.website) | Fast, curated feed | A handful of new high-quality sites a day — best hit rate per minute |
| [One Page Love](https://onepagelove.com) | One-pagers | Single-page business/portfolio sites; closest to a small brochure site |
| [Awwwards](https://www.awwwards.com/websites/) | Motion and craft ideas | Skews showreel; use sparingly, most entries are too heavy for a local business |
| [Httpster](https://www.httpster.co) | Clean, typographic sites | Small curated feed; sometimes blocks automated browsers — open it by hand |

## The direction loop

Do this **before writing any section code** (it feeds `DESIGN-SYSTEM.md`, see the
house canon §7.17).

1. **Brief in hand.** Business type, the one thing the site must sell, the
   client's real photos, and any owner constraints.
2. **Pick 2–3 lenses**, not a blank search. E.g. a boat rental: *SiteInspire →
   Unusual Layout + Photography*; *Land-book → gallery / booking sections*;
   *Godly → today's feed*. A restaurant: *Typographic + One Page Love*.
3. **Shortlist 6–8 references.** Screenshot each one (full page, and the one
   section that matters), name them `01-<gallery>-<slug>.png` in
   `mockups/refs/`.
4. **Fill the contact sheet** — copy `docs/reference-sheet.html` into the
   project, add each reference with a one-line **"what to take"**: composition,
   type pairing, section rhythm, motion. Never "copy this site".
5. **The owner picks 2.** Two minutes of their time, one page to look at.
6. **Write the direction**: palette roles, type pairing, layout rules, motion,
   and which reference each choice came from. Put it at the top of
   `DESIGN-SYSTEM.md` / `design-direction.md`.
7. **Build the smallest proof first**: the hero and one mobile screen. Cheap to
   reject before the rest of the site exists.

Skipping straight to full-page builds is what costs the review rounds.

## Rules

- **Take systems, not pixels.** Spacing rhythm, type scale, section order,
  how a gallery behaves — not another company's layout pasted onto ours.
- **Never copy markup, brand names, images, logos or copy** from a reference.
  Real client photography always wins over any reference image.
- **A SaaS landing page is not a brochure site.** Analytics dashboards, pricing
  toggles and gradient mesh heroes are usually the wrong reference for a
  Skiathos tourism business, and copying them is the fastest way to the
  "looks like AI" verdict.
- **One sentence per reference** saying why it is on the sheet. A sheet with no
  reasoning gets ignored.
- References are for the **start** of a site. Once the direction is locked, the
  canon and the design system decide the rest.

## Optional: mockup → markup

[abi/screenshot-to-code](https://github.com/abi/screenshot-to-code) (MIT, open
source) turns a chosen mockup or reference screenshot into HTML/Tailwind.

- Use it **only after** a direction is locked, to get a first hero/section out
  of the mockup faster — never as the decision-maker, and never on a raw gallery
  screenshot you intend to clone.
- Treat its output as a draft: port the structure into the starter's Astro
  components (`src/components/*.astro`), rewrite every string as client copy,
  replace every image with the client's own photo or asset crop.
- Variable quality (breaks on complex layouts, invents fonts and colours).
  Run `npm run qa` and compare against the mockup at 390 and 1440 before keeping
  anything.

## Checking your own result

The same QA loop replaces "does it look right?" guesses:

```bash
npm run build && npm run qa          # screenshots at 390 / 768 / 1440 + overflow, console errors, axe a11y
npm run lighthouse                   # mobile Lighthouse against dist (perf / a11y / best-practices / SEO)
```

`qa/index.html` is the contact sheet of **your own build** — look at it at phone
width before showing anyone.
