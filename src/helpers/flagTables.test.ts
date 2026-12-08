import { describe, expect, it } from 'vitest'

import { COUNTRY_LIST, Country, getCountry, type CountryInfo } from '@/constants/countries'
import { FLAG_TABLES, type FlagTableDefinition } from '@/constants/flagTables'

import { buildFlagTable, buildFlagTaxonomy, cellKey, groupCountriesByTable } from './flagTables'

const always = () => true
const never = () => false

function fakeTable(overrides: Partial<FlagTableDefinition>): FlagTableDefinition {
  return {
    id: 'fake',
    name: { pl: 'x', en: 'x' },
    description: { pl: 'x', en: 'x' },
    matches: always,
    columns: [{ id: 'c', name: { pl: 'c', en: 'c' }, matches: always }],
    rows: [{ id: 'r', name: { pl: 'r', en: 'r' }, matches: always }],
    ...overrides,
  }
}

function tableOf(country: CountryInfo, taxonomy = buildFlagTaxonomy(COUNTRY_LIST, FLAG_TABLES)) {
  return taxonomy.models.find((model) =>
    [...model.cells.values()].some((cell) => cell.includes(country)),
  )?.definition.id
}

describe('cellKey', () => {
  it('joins row and column ids', () => {
    expect(cellKey('row', 'col')).toBe('row|col')
  })
})

describe('groupCountriesByTable', () => {
  it('assigns each country to the first table that accepts it', () => {
    const [a, b] = COUNTRY_LIST
    const first = fakeTable({ id: 'first', matches: (country) => country === a })
    const second = fakeTable({ id: 'second' })
    const { members, unmatched } = groupCountriesByTable([a, b], [first, second])

    expect(members.get('first')).toEqual([a])
    expect(members.get('second')).toEqual([b])
    expect(unmatched).toEqual([])
  })

  it('collects countries no table accepts', () => {
    const [a] = COUNTRY_LIST
    const { members, unmatched } = groupCountriesByTable([a], [fakeTable({ matches: never })])

    expect(members.size).toBe(0)
    expect(unmatched).toEqual([a])
  })
})

describe('buildFlagTable', () => {
  it('drops rows and columns that hold no flag', () => {
    const [a] = COUNTRY_LIST
    const definition = fakeTable({
      columns: [
        { id: 'used', name: { pl: '', en: '' }, matches: always },
        { id: 'empty', name: { pl: '', en: '' }, matches: never },
      ],
      rows: [
        { id: 'empty', name: { pl: '', en: '' }, matches: never },
        { id: 'used', name: { pl: '', en: '' }, matches: always },
      ],
    })
    const { model, unplaced } = buildFlagTable(definition, [a])

    expect(model.columns.map((column) => column.id)).toEqual(['used'])
    expect(model.rows.map((row) => row.id)).toEqual(['used'])
    expect(model.cells.get(cellKey('used', 'used'))).toEqual([a])
    expect(model.count).toBe(1)
    expect(unplaced).toEqual([])
  })

  it('returns flags that match no row or column as unplaced', () => {
    const [a] = COUNTRY_LIST
    const { model, unplaced } = buildFlagTable(
      fakeTable({ rows: [{ id: 'r', name: { pl: '', en: '' }, matches: never }] }),
      [a],
    )

    expect(model.count).toBe(0)
    expect(unplaced).toEqual([a])
  })
})

describe('buildFlagTaxonomy over the real tables', () => {
  const taxonomy = buildFlagTaxonomy(COUNTRY_LIST, FLAG_TABLES)

  it('accounts for every country exactly once', () => {
    const placed = taxonomy.models.flatMap((model) => [...model.cells.values()].flat())

    expect(placed.length + taxonomy.leftovers.length).toBe(COUNTRY_LIST.length)
    expect(new Set([...placed, ...taxonomy.leftovers]).size).toBe(COUNTRY_LIST.length)
    expect(taxonomy.total).toBe(COUNTRY_LIST.length)
  })

  it('reports counts that match the cells', () => {
    for (const model of taxonomy.models) {
      const inCells = [...model.cells.values()].reduce((sum, cell) => sum + cell.length, 0)

      expect(model.count).toBe(inCells)
      expect(model.rows.length).toBeGreaterThan(0)
      expect(model.columns.length).toBeGreaterThan(0)
    }
  })

  it('places the documented examples', () => {
    expect(tableOf(getCountry(Country.Norway), taxonomy)).toBe('crosses')
    expect(tableOf(getCountry(Country.Poland), taxonomy)).toBe('white-red')
    expect(tableOf(getCountry(Country.Monaco), taxonomy)).toBe('white-red')
    expect(tableOf(getCountry(Country.Japan), taxonomy)).toBe('white-red')
    expect(tableOf(getCountry(Country.Ethiopia), taxonomy)).not.toBe('white-red')
  })

  it('puts Poland and Monaco in different columns', () => {
    const whiteRed = taxonomy.models.find((model) => model.definition.id === 'white-red')
    const columnOf = (code: string) =>
      [...(whiteRed?.cells.entries() ?? [])]
        .find(([, cell]) => cell.some((country) => country.code === code))?.[0]
        .split('|')[1]

    expect(columnOf('PL')).toBe('first')
    expect(columnOf('MC')).toBe('second')
    expect(columnOf('AT')).toBe('symmetric')
  })

  it('builds nothing for an empty selection', () => {
    expect(buildFlagTaxonomy([], FLAG_TABLES)).toEqual({ models: [], leftovers: [], total: 0 })
  })
})

describe('table definitions', () => {
  it('use unique ids, and unique row and column ids within a table', () => {
    const ids = FLAG_TABLES.map((table) => table.id)

    expect(new Set(ids).size).toBe(ids.length)

    for (const table of FLAG_TABLES) {
      expect(new Set(table.rows.map((row) => row.id)).size).toBe(table.rows.length)
      expect(new Set(table.columns.map((column) => column.id)).size).toBe(table.columns.length)
    }
  })

  it('name everything in both languages', () => {
    for (const table of FLAG_TABLES) {
      for (const text of [
        table.name,
        table.description,
        ...table.rows.map((row) => row.name),
        ...table.columns.map((column) => column.name),
      ]) {
        expect(text.pl).not.toBe('')
        expect(text.en).not.toBe('')
      }
    }
  })
})
