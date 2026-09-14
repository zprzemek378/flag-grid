// Turns the table definitions into concrete tables for a given set of countries.
// Rows and columns that would be empty are dropped, so a table never shows a
// line that no flag can ever land on.

import type { CountryInfo } from '@/constants/countries'
import type { FlagBucket, FlagTableDefinition } from '@/constants/flagTables'

export type FlagTableModel = {
  definition: FlagTableDefinition
  columns: FlagBucket[]
  rows: FlagBucket[]
  /** Countries per cell, keyed by `${rowId}|${columnId}`. */
  cells: Map<string, CountryInfo[]>
  count: number
}

export function cellKey(rowId: string, columnId: string): string {
  return `${rowId}|${columnId}`
}

/** Assigns each country to the first table that accepts it. */
export function groupCountriesByTable(
  countries: CountryInfo[],
  tables: FlagTableDefinition[],
): { members: Map<string, CountryInfo[]>; unmatched: CountryInfo[] } {
  const members = new Map<string, CountryInfo[]>()
  const unmatched: CountryInfo[] = []

  for (const country of countries) {
    const table = tables.find((candidate) => candidate.matches(country))

    if (!table) {
      unmatched.push(country)
      continue
    }

    const bucket = members.get(table.id)

    if (bucket) {
      bucket.push(country)
    } else {
      members.set(table.id, [country])
    }
  }

  return { members, unmatched }
}

/**
 * Builds one table. Countries that belong to the table but match no row or no
 * column are returned separately instead of being silently dropped.
 */
export function buildFlagTable(
  definition: FlagTableDefinition,
  countries: CountryInfo[],
): { model: FlagTableModel; unplaced: CountryInfo[] } {
  const cells = new Map<string, CountryInfo[]>()
  const usedRows = new Set<string>()
  const usedColumns = new Set<string>()
  const unplaced: CountryInfo[] = []

  for (const country of countries) {
    const row = definition.rows.find((candidate) => candidate.matches(country))
    const column = definition.columns.find((candidate) => candidate.matches(country))

    if (!row || !column) {
      unplaced.push(country)
      continue
    }

    usedRows.add(row.id)
    usedColumns.add(column.id)

    const key = cellKey(row.id, column.id)
    const cell = cells.get(key)

    if (cell) {
      cell.push(country)
    } else {
      cells.set(key, [country])
    }
  }

  return {
    model: {
      definition,
      columns: definition.columns.filter((column) => usedColumns.has(column.id)),
      rows: definition.rows.filter((row) => usedRows.has(row.id)),
      cells,
      count: countries.length - unplaced.length,
    },
    unplaced,
  }
}

export type FlagTaxonomy = {
  models: FlagTableModel[]
  /** Flags that no table accepted, or that a table could not place in a cell. */
  leftovers: CountryInfo[]
  total: number
}

export function buildFlagTaxonomy(
  countries: CountryInfo[],
  tables: FlagTableDefinition[],
): FlagTaxonomy {
  const { members, unmatched } = groupCountriesByTable(countries, tables)
  const models: FlagTableModel[] = []
  const leftovers = [...unmatched]

  for (const definition of tables) {
    const group = members.get(definition.id)

    if (!group || group.length === 0) {
      continue
    }

    const { model, unplaced } = buildFlagTable(definition, group)

    leftovers.push(...unplaced)

    if (model.count > 0) {
      models.push(model)
    }
  }

  return { models, leftovers, total: countries.length }
}
