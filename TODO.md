# TODO

Ideas parked for later, deliberately more than will ever be built: pick from them.

Answer modes the app already has, for reference: typed, self-assessed, map pick, choice
(buttons). Most ideas below are new combinations of a prompt and an answer mode.

## New question types

### Languages

- **Official or not** — official and other (non-official) languages both count, e.g.
  "Which of these languages is spoken in this country?", with `otherLanguages` as right
  answers too.
- **Official vs spoken** — show a country and a language, answer "official", "spoken but
  not official" or "not spoken".
- **Language from country, typed** — type any official language (Polish or English name);
  the full list is shown after.
- **All official languages, typed** — type them all, e.g. Switzerland: four; partial
  credit or retries for the missing ones.
- **All official languages, multi-select** — tick every official language among 6–8
  options.
- **Country from language** — show a language, pick the country where it is official
  among 4 (buttons) or type one (any matching country counts).
- **Country from language, on the map** — show a language, click any country where it is
  official; afterwards all of them are highlighted.
- **Country from a non-official language** — e.g. "Where is Kashubian spoken?".
- **Odd one out** — four countries, three share an official language; pick the fourth.
- **Language count** — how many official languages does the country have (1, 2, 3, 4+)?
- **Language from a sample** — a short phrase ("dzień dobry", "goedemorgen") or a script
  sample; name the language. Needs new data.

### Colonial past

- **Former colony from power** — show a power, pick which of 4 countries was its colony
  (the reverse of the current question).
- **Former colonies, multi-select** — tick every former colony of a power among 6–8
  countries.
- **Former colonies on the map** — show a power, click its former colonies on the map;
  afterwards the whole empire is shown.
- **Colonial power, typed** — type the power's name.
- **Colonised or not** — yes/no buttons, like the driving side.
- **All powers in order** — for countries ruled by several powers, put them in order
  (Cameroon: Germany → France / United Kingdom).
- **Odd one out** — four countries, three share a colonial power.
- **Independence year** — needs new data (year, and from whom); buttons with decades or a
  typed year.

### Driving side

- **Driving side on the map** — show the map, click every left-hand-traffic country in a
  region; or "is the highlighted country left or right?" (map instead of name).
- **Driving side from flag** — show the flag instead of the name.
- **Odd one out** — four countries, one drives on the other side.

### Combinations of existing facts

Any prompt × any answer, where it is not built yet:

| Prompt ↓ / answer → | Name   | Flag     | Capital  | Map      | Language | Colonial | Driving |
| ------------------- | ------ | -------- | -------- | -------- | -------- | -------- | ------- |
| Name                | –      | ✓ (self) | ✓        | ✓        | ✓        | ✓        | ✓       |
| Flag                | ✓      | –        | idea     | idea     | idea     | idea     | idea    |
| Capital             | ✓      | idea     | –        | idea     | idea     | idea     | idea    |
| Map (highlighted)   | ✓      | idea     | idea     | –        | idea     | idea     | idea    |

- **Flag from country, as choice** — pick the right flag among 4 similar ones (from the
  same flag table, so it is hard), instead of self-assessment.
- **Flag on the map** — show a flag, click the country.
- **Capital from flag**, **capital from map** — typed or buttons.
- **Capital on the map** — show a capital, click its country (or the city itself, if
  city coordinates are added).
- **Country from map, as choice** — 4 buttons instead of typing, an easier variant.
- **Neighbours** — "which of these borders Poland?", or click all neighbours on the map
  (borders can be derived from the topojson arcs).
- **Region** — pick the subregion of a country; or click the subregion on the map.
- **Native name** — show the native name (Sverige, Österreich), type the country.
- **Flag features** — "does this flag have an emblem?", "which colours?", using the
  existing `FlagProfile`.

## Answer modes and difficulty

- Every choice question as typed (harder) and every typed one as choice (easier); a
  difficulty switch per test instead of separate question types.
- Number of options configurable (2, 4, 6).
- Distractor strength: random vs similar (same region, same flag table, same power).
- Partial credit for multi-answer questions instead of right/wrong only.
- Hints: first letter, number of letters, region.
- A timer / speed run mode; a "sudden death" mode with no retries.
- Spaced repetition across days, building on the automatic review presets.

## Map in the Flags tab

The map exists only in the Tests tab. Possible uses in the Flags tab:

- a map view of the current selection, next to or instead of the tables
- selecting countries by clicking them on the map, as an alternative to the region tree
- a country's outline in the hover tooltip (`CountryShape` already draws it)
- colouring the map by a fact: driving side, colonial power, official language
  (a choropleth per field)
- clicking a country on the map to show its card

## Flags tab: new facts

- Filters by the new facts: only left-hand traffic, only former colonies of a power,
  only countries where a language is official or spoken.
- Tables grouped by colonial power or by official language, next to the flag-colour
  tables.
- Presets generated from facts ("former French colonies", "Spanish-speaking"), in the
  same group style as the automatic review presets.
- Mark non-official languages visually (e.g. muted) instead of the "(also: …)" text.

## New data that would open more questions

- Independence year and from whom (pairs with the colonial past).
- Currency, calling code, internet domain (.pl, .de), car registration code.
- Population and area (bigger/smaller comparisons, "pick the largest").
- Largest city where it is not the capital (Turkey, Australia, Nigeria…).
- Religion majority, government type (monarchy / republic), EU / NATO / Commonwealth
  membership.
- Capital city coordinates, for capital-on-the-map questions.
- Historical flags (Syria before 2025, Mauritania before 2017, Libya before 2011) as a
  "which period is this flag from?" question.

## Data to review

The new country facts were written by hand and deserve a second look:

- `otherLanguages` is a judgement call by nature; the lists are kept short on purpose.
- Colonial past, borderline cases: Oman (Portuguese coastal rule, 1507–1650), Ireland
  (counted as a British colony), Iceland (a Danish dependency), Taiwan (Dutch, then
  Japanese), and the Pacific trust territories (Spain → Germany → Japan → United States).
- Zimbabwe has 16 official languages; the data lists the ones the app has names for.
- Afghanistan shows the Islamic Republic tricolour (recognised by the UN), not the
  Taliban flag used in the country since 2021.
