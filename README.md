# FlagGrid

React + TypeScript + React Router, bundled with Vite. Styles are written in SCSS.

## Running locally

```bash
npm install     # install dependencies
npm run dev     # dev server: http://localhost:5173
```

Other commands:

```bash
npm run build    # type-check + production build into dist/
npm run preview  # serve the production build
npm run lint     # oxlint
```

Requires Node.js 20+.

## Deployment

Pushing to `main` builds the app and publishes it to GitHub Pages
(`.github/workflows/deploy.yml`). Two details make a single-page app work there:

- **Base path.** A project page is served from `/<repo>/`, so the workflow builds with
  `VITE_BASE=/<repo>/` and the router takes its `basename` from `import.meta.env.BASE_URL`.
  Local builds stay at `/`.
- **Deep links.** GitHub Pages performs no SPA rewrite, so a small Vite plugin copies
  `index.html` to `404.html` at build time. A request for `/flags` then still loads the
  app, which routes on the URL it was given.

The repository must have Pages set to build from **GitHub Actions**
(Settings → Pages → Source).

## Project structure

```
src/
  components/
    layout/     app shell: sidebar navigation, language switcher, theme toggle
    ui/         small shared building blocks (Button, Checkbox)
    advanced/   composite components (Table, CountryCard, RegionFilter)
  constants/    hardcoded data: countries, regions, languages, flag settings
  helpers/      pure functions with no React dependency
  i18n/         language context, translations, LocalizedText type
  pages/        route views
  routes/       route paths and router definition
  styles/       _core.scss (variables and mixins), global.scss (reset and themes)
  theme/        light/dark theme context
```

## Conventions

- **Language.** All code, comments and documentation are in English. Only user-facing
  content is bilingual: interface strings live in `src/i18n/translations.ts`, and data
  such as country or region names carries a `LocalizedText` value (`{ pl, en }`).
- **Styling.** `src/styles/_core.scss` is auto-injected into every `.scss` file by
  `vite.config.ts`, so variables like `$c-bg` and mixins like `@include up($bp-md)` are
  available everywhere without an import. Colour variables point at CSS custom
  properties that are redefined per theme in `global.scss`, so one SCSS variable
  resolves to the right value in both light and dark mode. Components use
  `*.module.scss`.
- **Enum-like constants.** The template enables `erasableSyntaxOnly`, which forbids TS
  `enum`. The codebase uses `export const X = { ... } as const` plus a type of the same
  name instead — usage (`Country.Poland`) and autocompletion are identical.
- **Responsiveness.** Mobile-first. The layout is a single column with a top bar below
  768px and a sticky left sidebar above it. Fluid spacing and type via `clamp()`,
  `100dvh` instead of `100vh`, `env(safe-area-inset-*)` for notched screens, and a
  44px minimum touch target.
- **Path alias.** `@/` resolves to `src/`.

## Data model

Every country in `src/constants/countries.ts` belongs to exactly one subregion of the
tree in `src/constants/regions.ts` (World → continent → subregion). Countries are
identified by `Country`, whose values are English country names. Flags are fetched from
`https://flagsapi.com/:code/:style/:size.png`; the style and size options live in
`src/constants/flags.ts`.

Each country also carries a `flag: FlagProfile` describing how the flag looks:

- `colors` — field colours in reading order (top→bottom for horizontal bands,
  hoist→fly for vertical ones)
- `emblemColors` — colours that only the emblem introduces, never the field
- `layout` — the structural pattern (bands, cross, Nordic cross, canton, triangle,
  diagonal, plain field)
- `symmetricBands` — true for A-B-A patterns such as Austria or Canada
- `hasEmblem`

## Filtering and presets

The filter panel is a four-level tree — World → continent → subregion → country — built in
`src/constants/selectionTree.ts` by attaching each country to its subregion. Only country
nodes are selectable leaves, so a selection is always a set of ISO alpha-2 codes; the state
of every parent (checked / unchecked / indeterminate) is derived from it by
`src/helpers/selectionTree.ts`. Country codes per node are precomputed once, because the
tree never changes.

A subregion with no countries (Siberia, Amazonia, Antarctica) renders as a disabled leaf
rather than disappearing, so the taxonomy stays visible.

A **preset** is a named selection kept in localStorage (`src/constants/presets.ts`,
`src/storage/presets.ts`). Presets export to JSON carrying only country codes plus
metadata:

```json
{
  "format": "flag-grid.country-preset",
  "version": 1,
  "name": "Scandinavia",
  "exportedAt": "2026-09-14T19:20:21.669Z",
  "countryCount": 3,
  "countries": ["DK", "NO", "SE"]
}
```

`src/helpers/presetTransfer.ts` builds and parses that payload. Import validates the
format marker, uppercases and de-duplicates the codes, and reports any code the app does
not know instead of storing it — a stale export can never poison the selection. Presets
read back from localStorage are validated the same way.

## Flag taxonomy

The Flags page is generated from that profile, not hand-written. `src/constants/flagTables.ts`
holds an ordered list of `FlagTableDefinition`s; each one is a group of flags that look
alike, defined either by colour (white + red) or by structure (crosses). A flag joins the
first table that accepts it, so the tables are disjoint — the same rule as one country
belonging to one subregion.

Within a table, columns are the colour order (which of the two colours comes first, plus
a symmetric bucket for A-B-A patterns) and rows are the layout crossed with the extra
colour. `src/helpers/flagTables.ts` drops every row and column that would be empty, so a
table only ever shows lines that actually hold flags. Anything no table accepts is listed
under "Outside the tables" instead of being dropped silently.

Two rules worth knowing when adding data:

- **Significant colours** are the field colours; the emblem colours count only when the
  field is monochrome. Without that rule Ethiopia would join the white-and-red family
  because of the white star in its emblem.
- **Colour order** reads the field first and the emblem second, which puts Japan
  (white field, red disc) in the white-first column and Turkey in the red-first one.

## Tests

The Tests tab runs a quiz over a chosen set of countries. `src/constants/tests.ts` holds
the extension point: a **test kind** lists the **question types** it may draw from, so a
new kind is one entry in `TEST_KINDS` and nothing else. The only kind so far is Daily,
which offers four question types — country from flag, country from capital, capital from
country, and flag from country.

A run asks one question per country per selected type, in random order
(`src/helpers/testSession.ts`). Typed answers are accepted in any of the three languages
the app knows; `src/helpers/answers.ts` compares them after stripping case, diacritics and
punctuation, and splits native forms such as `België / Belgique` so either counts. The
flag-from-country type has no input: the answer is revealed and the person marks
themselves right or wrong.

`src/hooks/useTestSession.ts` drives the run. A wrong answer sends the question into a
pool that is reshuffled into a new round once the current one empties, so a session ends
only when every question has been answered correctly. The progress bar tracks *mastered*
questions against the total, which is the number that actually reaches 100%; the answer,
correct and wrong counters are shown separately because retries make them exceed the
total.
