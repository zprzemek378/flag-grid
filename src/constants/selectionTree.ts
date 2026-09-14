// The tree the filter panel works on: World → continent → subregion → country.
// Only country nodes are selectable leaves, so a selection is always a set of
// ISO alpha-2 codes — the same shape that presets are exported in.

import type { LocalizedText } from '@/i18n/language'

import { COUNTRY_LIST } from './countries'
import { REGION_TREE, type RegionNode } from './regions'

export type SelectionNode = {
  id: string
  name: LocalizedText
  /** Set only on country nodes; holds the ISO alpha-2 code. */
  countryCode?: string
  children: SelectionNode[]
}

function buildNode(node: RegionNode): SelectionNode {
  if (node.children && node.children.length > 0) {
    return {
      id: node.id,
      name: node.name,
      children: node.children.map(buildNode),
    }
  }

  // A region leaf is a subregion: its children are the countries assigned to it.
  const countries = COUNTRY_LIST.filter((country) => country.subregion === node.id).sort(
    (a, b) => a.name.en.localeCompare(b.name.en),
  )

  return {
    id: node.id,
    name: node.name,
    children: countries.map((country) => ({
      id: country.code,
      name: country.name,
      countryCode: country.code,
      children: [],
    })),
  }
}

export const SELECTION_TREE: SelectionNode = buildNode(REGION_TREE)

/**
 * Country codes under every node, precomputed once. The tree is static, so the
 * filter never has to walk it again while rendering.
 */
export const NODE_COUNTRY_CODES: ReadonlyMap<string, string[]> = (() => {
  const map = new Map<string, string[]>()

  const walk = (node: SelectionNode): string[] => {
    const codes = node.countryCode
      ? [node.countryCode]
      : node.children.flatMap(walk)

    map.set(node.id, codes)

    return codes
  }

  walk(SELECTION_TREE)

  return map
})()

export const ALL_COUNTRY_CODES: string[] = NODE_COUNTRY_CODES.get(SELECTION_TREE.id) ?? []

/** Continent and subregion ids, i.e. every node that can be expanded. */
export const BRANCH_NODE_IDS: string[] = (() => {
  const ids: string[] = []

  const walk = (node: SelectionNode) => {
    if (node.countryCode || node.children.length === 0) {
      return
    }

    ids.push(node.id)
    node.children.forEach(walk)
  }

  walk(SELECTION_TREE)

  return ids
})()

/** Continents, expanded by default so the panel opens on a familiar view. */
export const DEFAULT_EXPANDED_NODE_IDS: string[] = SELECTION_TREE.children
  .filter((child) => child.children.length > 0 && !child.countryCode)
  .map((child) => child.id)
