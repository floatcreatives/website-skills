# Multilingual foundation & privacy floor (when in scope)

Companion to `BROCHURE-SITE-RULES.md` §0.5.4–§0.5.5. Use the language seam only when the owner confirms a
second language and translation/source plan. Use the privacy section only when the client has approved
legal copy or asks for a privacy review; this file is implementation guidance, not legal advice.

---

# 1. Multilingual implementation (when in scope)

When a second language is confirmed, build the seam before copy spreads across components. Do not add an
empty dictionary, placeholder route or hidden switcher to a single-language brief. Once it is in scope,
the one-file dictionary and route rule below keep the change contained.

## 1.1 Decide the route shape once

| Shape | Use when | Notes |
|---|---|---|
| root = default language, second at `/<lang>/…` | default (Greek site, later English) | `/` keeps the ranking URL for the main audience; `/en/` is additive. Recommended. |
| one language only, no prefix | single-language brief | still ship the dictionary, just one file. |

- Trailing slashes everywhere, same slug structure in both languages (`/menu/` ↔ `/en/menu/`) unless a
  translated slug is genuinely better SEO; if it is, keep a redirect map between them.
- `<html lang>` comes from the route, never a constant. `og:locale` + `og:locale:alternate` on every page.
- Every page emits `<link rel="alternate" hreflang="el" href="…">`, the same for `en`, plus
  `hreflang="x-default"` pointing at the default-language URL.
- The sitemap carries both. `@astrojs/sitemap` needs its `i18n` block, or half the site is missing from it
  and the gate cannot see the gap.

```js
// astro.config.mjs
import sitemap from '@astrojs/sitemap';
export default defineConfig({
  site: 'https://client.gr',
  i18n: { defaultLocale: 'el', locales: ['el', 'en'], routing: { prefixDefaultLocale: false } },
  integrations: [sitemap({ i18n: { defaultLocale: 'el', locales: { el: 'el-GR', en: 'en' } } })],
});
```

## 1.2 One dictionary, typed, never a literal in a component

```
src/i18n/
  types.ts     # type Lang = 'el' | 'en'; type Dict = typeof el
  el.ts        # the live, complete dictionary
  en.ts        # export const en: Dict = { ... }   ← stub or complete, same shape
  index.ts     # const dicts = { el, en }; export const useT = (lang: Lang) => (k: keyof Dict) => dicts[lang][k]
```

- Flatten to one key map (`nav.menu`, `hero.cta`, `form.consent`), not nested prose objects: a missing key
  then fails type-check in `en.ts` instead of rendering `undefined` at runtime.
- `Dict` is derived from the **default** dictionary, so a new key in `el.ts` breaks the build until `en.ts`
  has it. That build error is the whole safety net.
- Client data (NAP, phones, email, geo, hours) stays in `site.config.ts`, language-neutral, imported by
  both. Only labels and sentences move into the dictionary.
- Nothing a visitor reads is written in an `.astro` file (rules §6). That rule is what makes the seam
  cheap: a build with literals in components cannot be translated without editing components.

Content collections localise as `Record<Lang, Entry[]>` in one file (`menu.ts` → `{ el: [...], en: [...] }`)
or as `<slug>.<lang>.md`. Never a duplicated `content/en/` tree that drifts from the Greek one.

## 1.3 The switcher ships hidden, not later

- One component, rendered in the header and the mobile overlay, `aria-label` in the current language.
- It renders only when the target dictionary is complete (`isComplete('en')`). A visible switcher that
  leads to half-Greek pages is worse than none.
- It preserves the current path (`/menu/` → `/en/menu/`), falls back to the language home when that page
  does not exist yet, and never uses `hreflang` markup to perform a redirect.
- No flag icons. `EL` / `EN` text, or the language names.

## 1.4 What does not get translated

Trade and product vocabulary stays English on a Greek site, and brand names stay as they are (`Manual`,
`Automatic`, `Diesel`, `A/C`, `SUV`, `Bluetooth`, `Apple CarPlay`, `TDCi`). Prices keep the euro symbol and
Greek decimal comma; dates, hours and plurals come from `Intl` with the route's locale, never
hand-formatted.

Greek pluralisation is its own small rule: `1 όχημα` / `2 οχήματα`, hours read `10:00 – 03:00` in both
languages. Write the EN copy as EN, not as a translation of the EL sentence — machine-translated parallel
copy is the tell an owner spots first.

## 1.5 Checklist to flip the second language on

1. `en.ts` complete → type-check passes, switcher appears.
2. `/en/` route generated for every indexable page (not for `404`, which stays per-domain).
3. `lang`, `og:locale`, `og:locale:alternate`, `hreflang` + `x-default` on every page pair.
4. Sitemap lists both; canonical is self-referencing per language, never cross-language.
5. Nav, form labels, error and empty states and 404 copy are in the dictionary; localize an approved privacy page only if one is in scope.
6. Title and description written per language, not translated: the query intent differs.
7. `tel:` / `mailto:` / `wa.me` unchanged; the phone is the same in both languages.
8. Screenshot both languages at 1440 and 390 — a longer English label breaks a Greek-length nav.

---

# 2. Privacy implementation (not legal advice)

## 2.1 Technical inventory (not a legal determination)

Do not infer cookie-banner requirements, legal basis or retention from a static build. Inventory actual
cookies, local storage, analytics and third-party requests; use provider documentation and obtain owner-
approved privacy wording where required. A static audit can locate code paths, but it does not determine
legal compliance:

- **Self-hosted fonts**, no Google Fonts CDN.
- **Maps:** when useful, prefer a provider and implementation that fit the owner's approved privacy plan; a map is optional.
- **Third-party media:** use a click-to-load facade where it fits the brief to avoid loading the embed before interaction. This limits initial requests; it does not replace owner-approved privacy wording or legal review.
- **Analytics:** only when requested. Inventory the provider and data flow; do not add trackers, tag managers, ad pixels, session recording or heatmaps by default.

## 2.2 Approved privacy copy is checked against the build

If the owner supplies or approves a privacy notice, compare its claims with the built HTML, form flow,
third-party origins and host configuration. State only what is verifiable. Do not create a generic
`/privacy/` page, infer what host logs retain, or promise that the site "stores nothing". If approved copy
is missing, mark it owner-confirm in `POST-SETUP.md`; block production when the owner or host requires it.

## 2.3 Forms, WhatsApp and people in photographs

- Use consent wording and a `/privacy/` link only when the owner has approved the purpose, recipient and
  retention text. If not, do not invent them; explain only the verified interface behavior (for example,
  that a button opens the visitor's mail app or WhatsApp) and mark legal copy owner-confirm.
- Say plainly when an address is a dummy mailbox that bounces.
- **WhatsApp is Meta.** If the approved privacy notice covers `wa.me`, disclose that it transfers the
  visitor's message to a third party and offer an approved alternative where available.
- For identifiable staff or guests, ask the client to confirm they have permission to publish the photo; do not infer consent from delivery of the asset.
- If an approved notice is in scope, use the operator details and rights wording the client supplies or has legally reviewed; do not generate them.

## 2.4 Never invent

VAT numbers, a DPO, certifications, retention periods, or a legal basis for a purpose the site does not
have. Omit the line and mark it owner-confirm in `POST-SETUP.md`. Not legal advice: the text is accurate to
*this* build, and adding analytics, a newsletter backend or an embedded widget changes it.
