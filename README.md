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
npm test         # run the test suite once
npm run test:watch  # re-run tests on change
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
`src/constants/flags.ts`. The API has no Kosovo and serves outdated flags for Syria and
Mauritania, so those three are bundled as SVGs in `src/assets/flags/` (see
`LOCAL_FLAGS` in `src/helpers/flagUrl.ts`), drawn in the API's geometry: a 3:2 flag
inside a transparent square.

Besides names, capitals and the subregion, each country has:

- `officialLanguages` and `otherLanguages` — the latter are widely spoken without being
  official nationwide: recognised regional or minority languages, lingua francas and
  large communities (`src/constants/languages.ts`)
- `drivingSide` — left or right (`src/constants/drivingSide.ts`)
- `colonialPowers` — oldest first, empty for a country never colonised. The scope is the
  classic empires: colonies, protectorates and mandates of the powers in
  `src/constants/colonialPowers.ts`; land empires (Ottoman, Russian, Austro-Hungarian,
  Soviet) and wartime occupations are left out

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
`src/storage/presets.ts`). Presets can be applied, updated from the current selection,
renamed inline (an empty name or one already taken is refused) and deleted. Presets export to JSON carrying only country codes plus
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
which offers nine question types — country from flag, country from capital, capital from
country, flag from country, country from map (a highlighted country, name typed), find
the country on the map (a name, the country picked on the map), driving side, official
language and colonial past. Each type declares its `answerMode`: typed, self-assessed,
map pick or choice.

Questions that are not typed are answered on the **answer pad**
(`src/components/tests/AnswerPad.tsx`): up to five answers laid out in a cross, like
the keys that pick them — ↑, ←, Enter, →, ↓, with W A S D mirroring the arrows. A key
press or a click answers at once; there is no confirm step. Once answered, Enter moves
on. Keys typed into a field are left alone. The pad holds:

- driving side — left-hand traffic on ←, right-hand on →
- official language — five languages, one official, the others not spoken in the
  country at all, taken from the same subregion first, then the continent
  (`src/helpers/choiceQuestions.ts`)
- colonial past — "never a colony" always on Enter, four powers on the arrows: one that
  ruled the country (or none), the rest that did not
- flag from country — Enter reveals the flag, then Enter "I knew it", ↓ "I did not know"

On the map, tapping a country is the answer as well; dragging and pinching only move
the map.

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

A finished run that had any mistakes saves a **review preset**: every country answered
wrong at least once, in any question type (`src/helpers/reviewPreset.ts`). It is named
after the moment the run ended, year first so the list sorts by date, followed by what the
run was drawn from — `Do powtórki 2026-12-08 21:45 · Scandinavia`, or
`… · [bieżący wybór]` for the Flags tab selection. A review of a review names the
original set, so names never nest. A name that is already taken gets a ` (2)`-style
suffix rather than overwriting anything. The preset is saved from the answer that ends
the run, not from an effect, so it is written exactly once, and the finish screen offers
to practise it straight away with the same question types.

Such presets carry `review: { source }`. Both the test setup and the Flags tab list them
in a separate group below the person's own presets, newest first, so the own ones stay
easy to find. Saving a preset by hand over an automatic one makes it an ordinary preset.

## World map

The map questions draw an SVG world map from Natural Earth 1:50m data (`world-atlas`),
projected with `d3-geo` and decoded with `topojson-client`. The data file (~240 kB
gzipped) and both libraries load only when a map is first shown: `src/hooks/useWorldMap.ts`
imports `src/helpers/worldMap.ts` dynamically, and the JSON ships as a separate static
asset.

- **Country codes.** world-atlas keys features by ISO numeric codes;
  `src/constants/worldMap.ts` maps them to the app's alpha-2 codes. Kosovo has no code
  and is matched by name; Somaliland and Northern Cyprus count as Somalia and Cyprus.
  Tuvalu is missing from the 1:50m data and is shown as a point only.
- **Framing.** A country is framed on its largest polygon, so France does not stretch to
  French Guiana. A map pick starts framed on every country in the run, so the view gives
  nothing away; after the answer it moves to the correct country (and the wrong pick).
- **Small countries.** Anything smaller than a few pixels on screen gets a round marker
  with a finger-sized hit area; the marker disappears once zooming makes the shape itself
  big enough.
- **Interaction.** `src/components/advanced/WorldMap.tsx` handles drag, wheel and
  trackpad zoom, two-finger pinch and the zoom buttons itself; a press that moves less
  than a few pixels counts as a tap. The pure view arithmetic is in
  `src/helpers/mapView.ts`.

## Testing

Tests run on [Vitest](https://vitest.dev) with jsdom and Testing Library, configured in
the `test` block of `vite.config.ts`, so the `@/` alias works as in the app. Test files sit
next to the code they cover as `*.test.ts(x)`; shared helpers live in `src/test/`:

- `setup.ts` adds the jest-dom matchers, fills in what jsdom lacks (`ResizeObserver`,
  `matchMedia`, pointer capture) and clears localStorage after every test.
- `render.tsx` renders inside the theme, language and router providers, and `tr()` returns
  an interface string as the app shows it, so tests do not hard-code copy.
- `fakeWorldMap.ts` is a tiny map (two countries, a microstate, a territory) plus helpers
  that give elements a size and skip animations — jsdom does no layout.

What is covered:

- **Data integrity** — every country has names, capitals, a known subregion, languages and
  a valid flag profile; every country has a map location; translations share keys and
  placeholders across languages.
- **Pure logic** — answer matching, the session's round logic, the flag taxonomy, preset
  import/export and review preset naming, the map's zoom and framing arithmetic.
- **The real map** — `src/helpers/worldMap.test.ts` builds the map from the shipped
  world-atlas file, checking coverage, merged territories and framing.
- **Components and pages** — driven through roles and text as a user would: answering
  every question type, picking on the map (tap, drag, pinch, wheel), the review preset
  flow, preset management, filters and the routes.

Tests are type-checked by `tsconfig.test.json`, which adds the Node types; the app's own
`tsconfig.app.json` leaves test files out.
