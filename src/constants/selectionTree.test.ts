import { describe, expect, it } from 'vitest'

import { COUNTRY_LIST } from './countries'
import {
  ALL_COUNTRY_CODES,
  BRANCH_NODE_IDS,
  DEFAULT_EXPANDED_NODE_IDS,
  NODE_COUNTRY_CODES,
  SELECTION_TREE,
  type SelectionNode,
} from './selectionTree'

function leaves(node: SelectionNode): SelectionNode[] {
  return node.countryCode ? [node] : node.children.flatMap(leaves)
}

describe('selection tree', () => {
  it('holds every country exactly once as a leaf', () => {
    const codes = leaves(SELECTION_TREE).map((node) => node.countryCode)

    expect(codes).toHaveLength(COUNTRY_LIST.length)
    expect(new Set(codes).size).toBe(COUNTRY_LIST.length)
  })

  it('exposes all country codes at the root', () => {
    expect([...ALL_COUNTRY_CODES].sort()).toEqual(
      COUNTRY_LIST.map((country) => country.code).sort(),
    )
  })

  it('precomputes the codes of every node as the union of its children', () => {
    const check = (node: SelectionNode) => {
      if (node.countryCode) {
        expect(NODE_COUNTRY_CODES.get(node.id)).toEqual([node.countryCode])
        return
      }

      expect(NODE_COUNTRY_CODES.get(node.id)).toEqual(
        node.children.flatMap((child) => NODE_COUNTRY_CODES.get(child.id) ?? []),
      )
      node.children.forEach(check)
    }

    check(SELECTION_TREE)
  })

  it('sorts countries within a subregion by English name', () => {
    const walk = (node: SelectionNode) => {
      const countries = node.children.filter((child) => child.countryCode)

      if (countries.length > 1) {
        const names = countries.map((child) => child.name.en)

        expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
      }

      node.children.forEach(walk)
    }

    walk(SELECTION_TREE)
  })

  it('keeps empty subregions as childless nodes', () => {
    const empty = BRANCH_NODE_IDS.filter((id) => (NODE_COUNTRY_CODES.get(id) ?? []).length === 0)

    // Empty subregions are leaves, so they are not expandable branches.
    expect(empty).toEqual([])
    expect(NODE_COUNTRY_CODES.get('siberia')).toEqual([])
  })

  it('expands the continents that have subregions by default', () => {
    expect(DEFAULT_EXPANDED_NODE_IDS).toEqual(
      SELECTION_TREE.children.filter((child) => child.children.length > 0).map((child) => child.id),
    )
    // Antarctica has no subregions, so there is nothing to expand.
    expect(DEFAULT_EXPANDED_NODE_IDS).not.toContain('antarctica')

    for (const id of DEFAULT_EXPANDED_NODE_IDS) {
      expect(BRANCH_NODE_IDS).toContain(id)
    }
  })
})
