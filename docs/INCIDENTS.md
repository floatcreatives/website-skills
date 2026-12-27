# Incident log

Every real defect, obstacle and correction from a client build, written down while it is still
annoying. This is the raw material for the rules: nothing goes into
`BROCHURE-SITE-RULES.md` until it has an entry here.

**Why this file exists.** The rules are only as good as the failures behind them. A rule invented at a
desk gets ignored; a rule with a real build behind it gets followed, because the next person can see
what it cost when it was missing.

---

## How to use it

**During a build** — when something takes more than one attempt, add an entry. One entry per defect,
not per build. Do not clean it up, do not summarise the whole project, do not wait until the end: the
mechanism is forgotten within the hour.

**At a review** — go through the open entries and give each one a status:

| Status | Means |
|---|---|
| `open` | Not yet decided. It is a real defect, we have not chosen a home for it. |
| `codifying` | Someone is writing it into `docs/PROPOSED-UPDATES.md` (with the verbatim rule text). |
| `codified` | It is in `BROCHURE-SITE-RULES.md` (§ number) or the local QA skill, and `VERSION` was bumped. |
| `rejected` | Not a rule: one-off client preference, environment quirk, or a tool that should be replaced. Say why in one line. |

**The pipeline is one way:** entry here → `PROPOSED-UPDATES.md` (verbatim text + target §) →
`BROCHURE-SITE-RULES.md` + `VERSION` bump → mark this entry `codified` with the § number. An entry
that never leaves `open` twice in a row gets a decision at the third review, even if the decision is
"rejected".

**Writing standard for an entry**

- **Symptom** — in the client's/owner's words, not ours. "The map defaulted to Russian", not
  "tile label locale mismatch".
- **Mechanism** — the actual cause in HTML/CSS/JS terms. This is the part that becomes a rule.
- **Cost** — what it cost: extra passes, a rebuild, a day. Without a cost, no rule.
- **Fix** — the minimum change that removed it.
- **Candidate rule** — one sentence, imperative, that could go straight into the rules.

---

## Entries

### 1. Content taken from the wrong site

**Project:** Enduro Tours (Albania) · 2026-12 · **status: codified** (QA skill v1.2.0, "Order of work")
**Symptom:** "The content of the website is based on the website in Greece, this is super wrong. I gave
you an example link with content from Albania."
**Mechanism:** the audit of the live client site was treated as the content source, while the brief's
reference link carried the content the client actually wanted. Both were real businesses; nobody had
named which one the build was for.
**Cost:** the entire content pass — 20 pages of tour copy, pricing, contacts, imagery — built, then
replaced with 4 tours and 2 rentals from the other site. Every asset had to be swapped after that.
**Fix:** content source confirmed in one line before layout work; content model rebuilt from the
reference.
**Candidate rule:** *Before the first layout pass, ask which business the site is for and which link
supplies its content. Audit and content source are different things; never infer one from the other.*

---

### 2. Another real business's assets shipped

**Project:** Enduro Tours · **status: codified** (QA skill v1.2.0)
**Symptom:** "In case you use logos and info from the Greek website please remove them all, they are a
real business and we might have legal problems."
**Mechanism:** photography, badge logo, phone, email, address, crew names and deposit terms were
harvested from the audited site and left in place after the content swap.
**Cost:** a full asset audit, a logo removal, regenerating favicon / apple-touch / OG, and a manual grep
of the built output to prove nothing survived.
**Fix:** every client-identifying asset replaced wholesale; text wordmark kept only as a placeholder,
then replaced by the client logo.
**Candidate rule:** *When the reference business is not the client, no asset of theirs survives the
swap — images, logo, NAP, names, prices. Regenerate the derived files (favicon, apple-touch, OG) in
the same commit and grep the built output for the old name.*

---

### 3. Included-list rows 250px tall

**Project:** Enduro Tours · **status: codified** (QA skill v1.2.0 catalogue)
**Symptom:** "Look, many spacing padding and spacing problems" — with a screenshot of the included
list where the bold term sat against the right edge and the description on its own row.
**Mechanism:** `<li>` held three children (`::before` check + `<b>` term + `<span>` copy) but declared
`grid-template-columns: auto minmax(0,1fr)`; the third child wrapped to a new row and the term was
pushed by the `1fr` column.
**Cost:** one round of "spacing" fixes that changed nothing, then a screenshot, then the real fix.
**Fix:** icon absolutely positioned in a padded gutter, term and copy flowing inline.
**Candidate rule:** *A list item with an icon pseudo-element and two text children is not a two-column
grid. Position the icon, let the text flow.*

---

### 4. Contact form 185px wide on a phone

**Project:** Enduro Tours · **status: codified** (QA skill v1.2.0 catalogue)
**Symptom:** "many UI UX problems in mobile".
**Mechanism:** `.contact` declared a two-column grid and no breakpoint; at 390px the form column was
185px and every input 104px.
**Cost:** one mobile pass; the defect is invisible in a full-page screenshot, so it was found by
measuring `getBoundingClientRect().width` on the inputs.
**Fix:** the section collapses at its own breakpoint; form 353px at 390; field rows stack under 520.
**Candidate rule:** *Every two-column section owns its breakpoint. Assert the measured width of the
narrowest child at 390px, not that the page "looks fine".*

---

### 5. Form fields invisible on a dark section

**Project:** Enduro Tours · **status: codified** (QA skill v1.2.0 catalogue)
**Symptom:** screenshot of the enquiry form: no labels, no borders, no text.
**Mechanism:** field colours came from the light theme (`color: var(--ink)`) while the section was
`band--dark`; the fields rendered near-black on near-black.
**Cost:** one bug report, one inspection; the form had shipped invisible on the whole contact page.
**Fix:** dark-band field overrides (light text, `--line-dark` border, 3% fill, readable placeholder).
**Candidate rule:** *A component styled for the light theme must be re-stated on the dark band. Check
the computed `color` and `background-color` of inputs on every dark section.*

---

### 6. Hero stats: ragged labels, dissolving panel, 300px voids

**Project:** Enduro Tours · **status: codified** (QA skill v1.2.0 "a stats band is a board")
**Symptom:** "Look many spacing padding and spacing problems" (hero, twice), then
"the first large divider under the heading".
**Mechanism:** `max-width: 16ch` on the labels wrapped two of four cells; an 18% cream tint over a
photograph dissolved on the bright half so the strip looked cut off; four 311px cells holding 20
characters each left three voids.
**Cost:** three separate reports on the same block, because each pass fixed one of the three mechanisms.
**Fix:** no `ch` cap, solid `rgba(8,8,9,.78)` cells, 2×2 board in a second desktop column whose right
edge equals the header CTA's right edge.
**Candidate rule:** *A stats band is a board of solid cells, not a translucent strip. No `ch` cap on
its labels, equal rows, and a right edge that lands on the header CTA's right edge — or it reads as
broken.*

---

### 7. Desktop hero composed as one column

**Project:** Enduro Tours · **status: codified** (QA skill v1.2.0 "order of work" §3)
**Symptom:** "desktop view on the hero is awful. I'm really worried how come after so many iterations
you fail to permanently fix the spacing".
**Mechanism:** the hero was a single column of copy with the stats strip beneath it, leaving the right
55% of a 1440px canvas as empty photograph. Every previous pass had been measured at 390px.
**Cost:** a restructure of the hero at the end of the build, after three mobile passes.
**Fix:** two columns above 1000px (copy left, 2×2 board right, both bottom-aligned), headline
re-capped so the widest line fits its column, stats bottom at the CTA baseline (delta 0).
**Candidate rule:** *Fix the desktop composition before tuning mobile. A single-column hero with a
full-width band under it is a desktop defect that a 390px screenshot cannot show.*

---

### 8. Two section rules 50–80px apart

**Project:** Enduro Tours · **status: codified** (QA skill v1.2.0, `rule={false}`)
**Symptom:** "do you really need the first large divider under the heading? […] it looks bad".
**Mechanism:** the section header drew a full-width rule, and the step columns below it each drew their
own top rule — two divider systems 60px apart doing the same job.
**Cost:** one report; the fix is a prop, the audit is the expensive part.
**Fix:** `SectionHead` takes `rule={false}`; applied where the block below already draws an edge
(steps grid, bordered card grid, map shell).
**Candidate rule:** *One rule per section — the divider belongs to the element closest to the content
it separates. No `:has()` cleverness; an explicit prop.*

---

### 9. Gallery differed per browser, arrows not visible

**Project:** Enduro Tours · **status: codified** (QA skill v1.2.0)
**Symptom:** "gallery in mobile in different browsers, the animations are jumpy, the arrows are not
always visible. Overall bad UI UX".
**Mechanism:** a 12-column mosaic collapsed to a plain stack on phones; the lightbox arrows lived
inside an overlay, captions were hover-only, and `grid-auto-columns` behaves differently across engines
when the track is driven by scroll.
**Cost:** two reports (gallery, then sliders) before the pattern was unified.
**Fix:** desktop keeps the mosaic; phones get a flex + `scroll-snap` slider, one card at 86% with the
next peeking, caption always visible, counter and 44px arrows in normal flow below.
**Candidate rule:** *Card lists and galleries are sliders on phones: flex + scroll-snap, never a
stack, controls in normal flow, nothing hover-dependent.*

---

### 10. Over-correction: rail stacked instead of sliding

**Project:** Enduro Tours · **status: codified** (QA skill v1.2.0)
**Symptom:** "some card elements in the home page could be slider slides instead of scrolling one after
the other".
**Mechanism:** a horizontal drag rail was judged bad phone UX and replaced with a vertical stack — the
owner wanted a slider, not a list.
**Cost:** one full pass reverted.
**Fix:** slider restored with visible arrows, progress bar and 86% cards.
**Candidate rule:** *A rail with drag problems becomes a snap slider with visible controls, not a
stack. Ask which one the owner wants before changing the interaction model.*

---

### 11. Accordion jumpy, then a second animation bug

**Project:** Enduro Tours · **status: codified** (QA skill v1.2.0)
**Symptom:** "collapsible accordion in faq don't have a good collapsing animation".
**Mechanism:** first `grid-template-rows: 0fr → 1fr` (Chrome fakes it, Safari mis-tracks it); the
rewrite then toggled `style.transition` around the height change and the close never animated.
**Cost:** two implementations before the measured one.
**Fix:** Web Animations API, `height: from → to` in px over 320ms; verified by sampling heights at 0 /
60 / 120 / 300ms.
**Candidate rule:** *Animate disclosures with measured px through the Web Animations API, and verify by
sampling the height mid-animation. Never toggle `style.transition` around the change.*

---

### 12. Map: "API error", then Cyrillic labels

**Project:** Enduro Tours · **status: codified** (QA skill v1.2.0)
**Symptom:** "fix the maps now I only see api error", then "map language is default to slavic or
russian language".
**Mechanism:** CARTO's third-party dark tiles were refused by the host and nothing caught the failure;
the replacement (OSM raster) bakes the local `name` values, which are Cyrillic across Serbia, North
Macedonia and Bulgaria — no parameter changes a raster tile's script.
**Cost:** two reports and two provider changes.
**Fix:** Esri `World_Dark_Gray_Base` + `World_Dark_Gray_Reference` (Latin labels, keyless, dark by
design, `/{z}/{y}/{x}`), `tileerror` threshold after which the map degrades to a styled directions
panel; verified by blocking the host.
**Candidate rule:** *A third-party map must have a failure path and a Latin-label style. Count tile
errors, swap to a directions panel, and never ship a map whose labels a client reads as the wrong
language.*

---

### 13. Client logo smudged in the header

**Project:** Enduro Tours · **status: codified** (QA skill v1.2.0)
**Symptom:** "HERE IS THE LOGO, please replace all logos … also change the color to black and white
when needed".
**Mechanism:** a full lockup (mark + ENDURO + TOURS + URL) rendered at 40px makes the URL a 4px smudge.
**Cost:** one pass; predictable once seen.
**Fix:** compact crop for the header (URL dropped), full lockup in footer and OG, white on dark, black
master retained, favicon derived from the mark.
**Candidate rule:** *A logo swap is a system: compact crop for the header, full lockup where it is tall
enough, monochrome variants per surface, derived icons regenerated, old text-wordmark CSS deleted.*

---

### 14. CSS became patchwork

**Project:** Enduro Tours · **status: codified** (QA skill v1.2.0 "order of work" §4)
**Symptom:** "make sure all these changes are carefully applied across the website and we don't have
css or code patchwork. We need top tier design code principles".
**Mechanism:** each mobile fix appended a new `@media (max-width: 640px)` block at the end of the file;
five of them accumulated, `.hero__stats span` and `.card__body` were declared up to three times, and
`!important` was used to beat Tailwind utilities. Sections were also overridden with
`#how .mt-10 { margin-top: 28px }`.
**Cost:** a full stylesheet rewrite (~1,600 lines) plus a parity audit of every measured value.
**Fix:** tokens + numbered sections + one block per breakpoint; markup switched from one-off Tailwind
spacing to component classes (`.steps-grid`, `.filters-row`, `.card-grid`, `.chips`).
**Candidate rule:** *A stylesheet is written once as tokens plus one block per breakpoint. If a fix
needs a new appended media block, the file is already wrong — fix the block it belongs to.*

### 15. Hero photograph fetched but not painted

**Project:** Auto-Moto Skiathos Rental · **status: codified** (§9.7.1, §10)
**Symptom:** "the website looks completely broken" — the hero read as a blank navy panel.
**Mechanism:** hero and interlude images were negative-z positioned children inside isolated sections with
opaque backgrounds. `naturalWidth > 0` proved the fetch, not the paint order. Multiple screenshots were
judged before the image layer was moved into an explicit background stack.
**Cost:** repeated visual passes and a full hero/story correction.
**Fix:** place the image beneath scrims in a single background stack (or a proven positive stacking layer),
preload a CSS-background LCP image, and inspect a fresh built screenshot.
**Candidate rule:** *A fetched hero image is not proof it is visible: on the built page assert its request,
paint order and rendered pixels; never put it at negative z behind an opaque band.*

---

### 16. Leaflet map collapsed to zero height

**Project:** Auto-Moto Skiathos Rental · **status: codified** (§4.8, §10)
**Symptom:** the contact page looked broken even though map tiles and the marker existed.
**Mechanism:** `.map-shell .leaflet-container { height: 100% }` had higher specificity than `.map { height: 340px }`;
the auto-height shell made 100% resolve to zero.
**Cost:** one full contact-page QA cycle; the map had to be measured rather than eyeballed.
**Fix:** give the map element its responsive height and assert its rendered bounds, tiles and marker.
**Candidate rule:** *A Leaflet map must own an explicit block-size or have an explicitly sized parent; assert
`getBoundingClientRect().height > 0` after initialization.*

---

### 17. Unsupported rental and privacy terms were published

**Project:** Auto-Moto Skiathos Rental · **status: codified** (§0.5.1, §0.5.5, §5)
**Symptom:** the draft added cancellation, deposit, helmet and privacy claims the owner had not supplied.
**Mechanism:** the default kit required a privacy/terms page and a filled FAQ; the sitemap contained no
privacy route and the source pages contained no approved booking terms.
**Cost:** legal copy had to be removed across the FAQ, fleet pages, form, footer and route table.
**Fix:** remove the invented page and terms; retain only verified form behavior and source-backed questions.
**Candidate rule:** *Never create privacy, cancellation, deposit or consent copy to fill a default block. Include
legal pages only with owner-approved text; otherwise record the missing input and omit the route/link.*

---

### 18. Repeated vehicle card rejected after the whole fleet was populated

**Project:** Auto-Moto Skiathos Rental · **status: codified** (§7.16, §10)
**Symptom:** "the cards are also bad" after several rounds of card changes.
**Mechanism:** card anatomy and photo treatment were repeated across the fleet before one real vehicle was
measured at desktop and mobile; white cut-outs blended into a near-white plate and supplied crops varied.
**Cost:** multiple card revisions across the home rail and two catalogues.
**Fix:** test a representative worst-case card with real asset/data, add a restrained tinted plate and adjust
only source-frame outliers before populating all routes.
**Candidate rule:** *Render one actual worst-case card at 390 and 1440, verify image identity/scale/contrast and
feature wrapping, freeze the anatomy, then populate the dataset.*

---

### 19. Fleet shown as a list, then cards too zoomed to preview a boat

**Project:** George Boat Rental · 2026-12 · **status: codified** (rules 1.4.0, §7.17.3–§7.17.4)
**Symptom:** "i dont like the boats are in a list, we need a proper grid with cards with image of each boat" — then "now they look too zoomed in and they miss the purpose of being quick previews."
**Mechanism:** a ledger list was the default markup for a fleet; the replacement grid used a blind `object-fit: cover` card photo that cropped the hull, and the chosen photos included people and mixed crops.
**Cost:** grid + card photo policy iterated four times in one day (contained plate, blur fade, re-crop, photo swap).
**Fix:** photo-card grid with one anatomy; whole subject visible, no people, equal crops; text on a blurred fade baked into the image bottom.
**Candidate rule:** *Repeated catalogue items are photo cards, one anatomy; the card photo shows the whole subject with no people and the same crop across the set.*

### 20. Boat photos kept landing under the wrong boat

**Project:** George Boat Rental · 2026-12 · **status: codified** (rules 1.4.0, §7.17.9)
**Symptom:** "some images are being mixed up and are not under the appropriate boat"; "in giorgos boat the last 2 images look like it's a different boat."
**Mechanism:** owner folder names did not match the boat identities; the live website media library (248 images) and the GetYourGuide profile were the actual source of truth and were not consulted first.
**Cost:** three content passes correcting cards and galleries across five boats.
**Fix:** pull all live-site images, map entity → card → gallery in `POST-SETUP.md`, confirm ambiguous hulls with the owner.
**Candidate rule:** *Asset identity is verified against the live site/listing and written to a mapping table before cards are built; never trust a folder name alone.*

### 21. Two whole redesigns rejected as "text heavy like a newspaper"

**Project:** Nefonas Guest House · 2026-12 · **status: codified** (rules 1.4.0, §7.17.1–§7.17.2)
**Symptom:** "i am 100% disatisfied"; "its really ugly, its so text heavy and super ugly like a newspaper, no icons"; "you havent even created a style system, you are mixing up a tone of shit."
**Mechanism:** sections were built without a written design system, in an editorial direction (spec tables, mono labels, radius 0, no icons); every band repeated the same shape.
**Cost:** v2 and v3 deleted wholesale; v4 rebuilt from a `DESIGN-SYSTEM.md`.
**Fix:** design system written first; photo-led cards, icon cards and chips; one device per band.
**Candidate rule:** *Write `DESIGN-SYSTEM.md` before the first section and build tourism listings photo-led, icon-rich and short — editorial "newspaper" is a rejection, not a style.*

### 22. Desktop type sizes shipped on a phone, three projects in a row

**Project:** Atlético / George Boat Rental / Nefonas · 2026-12 · **status: codified** (rules 1.4.0, §7.17.6)
**Symptom:** "on phone all text is too large compared to mobile apps native"; "cards text and text in general is slightly larger than my likings… more native mobile app sizings"; Nefonas hero headline 37.6px → 29.6px.
**Mechanism:** the rules' 17px mobile body floor and a clamp scale tuned on desktop made phone pages read oversized in data-dense layouts.
**Cost:** manual type passes per project and two hero-height rounds on George.
**Fix:** compact phone tokens (body 15–16px, card 13–14px, labels 12–13px, hero ≤2.4rem / 3 lines, hero 72svh) and hero content moved to a strip below on phones.
**Candidate rule:** *Mobile is the design target: compact tokens, hero = headline + one action, extras in a strip under it.*

### 23. Mixed corner radii and divider lines under numbers

**Project:** George Boat Rental · 2026-12 · **status: codified** (rules 1.4.0, §7.17.4)
**Symptom:** "some elements have rounded corners and some square. We got for no corner radius across all elements"; "remove the word case and the divider under the number"; "again you added border in the whole card but also under the number."
**Mechanism:** each section styled its own radius; service-card tab border was drawn as an inner line instead of a continuous card outline, and needed two follow-up commits to remove the seam.
**Cost:** four service-card commits and a global radius sweep.
**Fix:** one radius from the design system; 1px border on the card only, running continuously around the raised tab.
**Candidate rule:** *One radius per site; borders wrap the card once — no divider under a number, label or tab.*

### 24. Facts repeated inside one page

**Project:** George Boat Rental · 2026-12 · **status: codified** (rules 1.4.0, §7.17.5)
**Symptom:** "boat licence required MV25GT in inner boat pages — such info is repetitive, in a text under images and in the info table"; hp in the card title and again in the meta row.
**Mechanism:** data was rendered wherever a component had room; no per-page ownership rule for a fact.
**Cost:** separate cleanup commits for licence label, engine name, opening hours and trip description.
**Fix:** fact stated once per page (spec table or meta row or title); card meta shows differentiating facts only, evenly spread.
**Candidate rule:** *A fact appears once per page; card meta carries ≤3 differentiating facts, icon + value, evenly spread.*

### 25. Booking form dead on Android: date picker, clipped footer, dead Set button

**Project:** George Boat Rental · 2026-12 · **status: codified** (rules 1.4.0, §7.17.7)
**Symptom:** "Date selection won't work on my phone"; "Hitting Set won't save my choice, it's just dead"; "elements being hidden behind the gui"; "why you switched from the native calendar picker?"
**Mechanism:** a custom calendar replaced the native date input; `<dialog>` top layer on Android broke commit on the native picker; modal height ignored browser chrome and safe area; summary rows took space before fields were filled.
**Cost:** six dialog commits in one morning; user verified on multiple browsers.
**Fix:** native date input restored with commit on input/change/blur; fixed overlay sized to `visualViewport` + 4.5rem/safe-area band; footer revealed only once name + contact are filled; status pill + progress line in every step.
**Candidate rule:** *Native date pickers stay native; a sheet with native inputs is a fixed overlay sized to the visible viewport, and every control is tap-tested on a phone before hand-off.*

### 26. Copy tells and negative "no pool / no parking" cards

**Project:** Nefonas Guest House / Atlético · 2026-12 · **status: codified** (rules 1.4.0, §7.17.8)
**Symptom:** "remove all - dashed text from all copy bcs its screms ai slop"; "I don't like the negative Good to know… There is no parking… no pool"; "Pool — Megali Ammos beach" read as "our pool is the beach."
**Mechanism:** copy followed generic marketing phrasing; "not included" facts were turned into cards; an absence was answered with an unrelated positive.
**Cost:** a full copy pass across eight pages + humanising PR on Nefonas; em-dash sweep on Atlético and George.
**Fix:** sentence-case plain copy, banned-tells list, positive honesty (state the absence honestly or name what is nearby), facts traceable to `CONTENT-SOURCES.md`.
**Candidate rule:** *No em dashes or marketing tells; never list absences as cards — state honestly what is nearby, and never dress a "no" as a "yes".*


---

## Obstacles (tooling, not design)

These are the frictions that wasted time without being defects in the site. Each one is a candidate
for the agent workflow, not for `BROCHURE-SITE-RULES.md`.

### O1. The standards skill is over the patch limit

**Project:** Enduro Tours · **status: open**
`float-website-skills/SKILL.md` is 107.9 KB; the skill writer refuses any edit that leaves it above
100 KB ("content is 107,580 characters, limit: 100,000"), so the divider rule and the incident rules
could not be added there at all — they had to go into `responsive-design-qa` instead.
**Decision needed:** split the four longest sections (`mobile-audit`, `layout-defect-triage`,
`i18n-bilingual`, `quality-gates`) into `references/` files with pointers, so the SKILL.md stays under
the limit and remains editable.

### O2. The owner saw a stale page and reported the same defect twice

**Project:** Enduro Tours · **status: codified** (QA skill v1.2.0)
The second screenshot was byte-identical to the first (same hash). Static demos are cached hard in
Safari; a `?v=N` on the link is the only reliable fix, and the reply should say so.

### O3. Screenshots reviewed by a vision model invented details

**Project:** Enduro Tours · **status: codified** (QA skill v1.2.0)
A full-page desktop review returned the wrong business name ("ENDURA TRAILS"), sections that do not
exist, and a "large dead gap" that measured 24px. Trust numbers for spacing; use vision for
qualitative calls only, and downscale before asking (a 12,000px screenshot times out).

### O4. Automation harness: async IIFE inside `js()` never resolved

**Project:** Enduro Tours · **status: codified** (QA skill v1.2.0)
A scroll loop written as `js("(async () => { … })()")` returned before running; lazy images stayed
`currentSrc === ''` and read as eight broken images. Step scrolls with one synchronous call each.

### O5. Viewport override lost between calls

**Project:** Enduro Tours · **status: codified** (QA skill v1.2.0)
`Emulation.setDeviceMetricsOverride` does not survive into the next tool call: a later measurement
silently described a 756px page while the code said 390. Set the viewport and navigate in the same
call.

### O6. Smooth scrolling captured the wrong section

**Project:** Auto-Moto Skiathos Rental · **status: codified** (§10)
The CSS set `scroll-behavior: smooth`; a scripted `scrollTo(0, 0)` returned while the page was still at
`scrollY=2942`, and a reused screenshot path made a mid-page capture look like the hero. The visual review
then diagnosed blank sections that were not in the viewport. For controlled captures, set scroll behavior
to `auto`, assert the final `scrollY` and viewport, and write each state to a unique file.

---

## Log index

| # | Project | Symptom in one line | Status |
|---|---|---|---|
| 1 | Enduro Tours | content built from the wrong business | codified |
| 2 | Enduro Tours | another real business's assets shipped | codified |
| 3 | Enduro Tours | included-list rows 250px tall | codified |
| 4 | Enduro Tours | contact form 185px on a phone | codified |
| 5 | Enduro Tours | form fields invisible on dark | codified |
| 6 | Enduro Tours | hero stats ragged / dissolved / void | codified |
| 7 | Enduro Tours | desktop hero one column | codified |
| 8 | Enduro Tours | two section rules 60px apart | codified |
| 9 | Enduro Tours | gallery differs per browser, arrows hidden | codified |
| 10 | Enduro Tours | rail stacked instead of sliding | codified |
| 11 | Enduro Tours | accordion jumpy | codified |
| 12 | Enduro Tours | map API error, then Cyrillic labels | codified |
| 13 | Enduro Tours | logo smudged in header | codified |
| 14 | Enduro Tours | CSS became patchwork | codified |
| 15 | Auto-Moto Skiathos | hero photo fetched but hidden behind band | codified |
| 16 | Auto-Moto Skiathos | Leaflet map collapsed to 0px | codified |
| 17 | Auto-Moto Skiathos | unsupported privacy/booking terms | codified |
| 18 | Auto-Moto Skiathos | repeated card rejected after population | codified |
| O1 | — | standards skill over the 100 KB patch limit | open |
| O2 | Enduro Tours | stale page reported twice | codified |
| O3 | Enduro Tours | vision review invented details | codified |
| O4 | Enduro Tours | async IIFE in harness did not run | codified |
| O5 | Enduro Tours | viewport override lost between calls | codified |
| O6 | Auto-Moto Skiathos | screenshot captured wrong scroll state | codified |
