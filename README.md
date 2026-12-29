# Float Creatives — Website Skills

One repo for making client websites. Rules, starter code, and the per-project
template all live here so every person and every AI agent works from the same
source.

**This repo replaces:** `CubeSeven/float-skills` (rules), `CubeSeven/astro-business-template`
(starter code). Both are superseded by this one.

---

## What's in here

| Path | What it is | Who reads it |
|---|---|---|
| `BROCHURE-SITE-RULES.md` | **The contract.** Every rule, pattern and gate for building a brochure site. Source of truth. | Agents read it first, always |
| `VERSION` | The rules revision (`1.4.0`). Every local agent skill must carry the same `version:` — one name, one number. | Everyone, before trusting a local copy |
| `CLIENT-BRIEF.md` | Fill-in brief. Copy into a new project, fill it, hand to the agent. | You, before building |
| `starter/` | Working Astro 7 + Tailwind v4 starter. 7 pages, 15 components, SEO/schema, sitemap. Build-verified. | Copy to start a project |
| `repo-template/` | Files every new project repo carries: `AGENTS.md`, `.gitignore`, `.env.example`, `SETUP-CHECKLIST.md`, `dependabot.yml` (weekly grouped security PRs, monthly majors) | Copy into the project |
| `agents/` | `AGENTS.md` / `CLAUDE.md` / `.cursorrules` — make any AI agent load the rules automatically | Copy into the project |
| `docs/INCIDENTS.md` | **Field notes.** Every real defect and obstacle from a client build, with its mechanism and what it cost. Add an entry during the build; triage it into the rules at review. | Agents append after every build |
| `docs/` | Known gaps, proposed updates, change history, `I18N-AND-PRIVACY.md` (multilingual seam when requested + privacy implementation guide, §0.5.4/§0.5.5), `WEB-PLATFORM.md` (the Google-derived conformance checklist behind §9 and §9.7) and `RETROFITTING.md` (bringing an older site up to the current rules) | Read when something looks off |
| `docs/REFERENCES.md` + `docs/reference-sheet.html` | **Direction step before building.** Free reference galleries (SiteInspire, Land-book, Refero, Godly, One Page Love, Awwwards, Httpster), the shortlist → contact sheet → owner picks 2 loop, and the optional screenshot-to-code note. Take systems, not pixels. | Agent + owner, before section code |

---

## Start a new website

**With an AI agent** — paste one line:

> Use `https://github.com/floatcreatives/website-skills` as the rules library.
> Read `BROCHURE-SITE-RULES.md` and **start**.

The agent reads the rules, asks for the business info (it skips anything you
give it links for), proposes the page structure, then builds.

**Manually:**

```bash
cp -r starter/ my-new-site && cd my-new-site
cp ../repo-template/AGENTS.md ../repo-template/.gitignore .
npm install && npm run dev
```

Then edit `src/data/site.config.ts` (all business facts), `src/data/content/*.ts`
(page content), `src/styles/theme.css` (brand colours + fonts).

---

## Rules for every client site

1. **Never push directly to `main`.** Branch → PR → Panos merges. See
   `floatcreatives/float-devops` for deploy targets and the full workflow.
2. **Business facts live in `src/data/site.config.ts`** — never hardcoded in components.
3. **Page content lives in `src/data/content/*.ts`** — typed, `as const`.
4. **Verify versions before every project** — `npm view <pkg> version`. Never copy
   version ranges from an older project.
5. **Run the gates before showing anyone** — `npm run build && npm run qa && npm run lighthouse`
   (the starter ships both; `npm run qa:setup` installs Chromium once). `qa/index.html` is the
   screenshot contact sheet of your own build at 390 / 768 / 1440.

---

## Stack (verified 2026-10-22)

| Layer | Package | Version |
|---|---|---|
| Framework | `astro` | 7.4.2 |
| CSS | `tailwindcss` + `@tailwindcss/vite` | 4.3.3 |
| Icons | `astro-icon` + `@iconify-json/lucide` | 1.2.0 / 1.2.147 |
| Sitemap | `@astrojs/sitemap` | 3.7.4 |
| TypeScript | `typescript` | 6.x (stay on 6 — not 7 yet) |
| Node | engine pinned | `>=22.12.0` |

Re-check with `npm view <pkg> version` before each new project — this table is a
snapshot, not a source of truth.
