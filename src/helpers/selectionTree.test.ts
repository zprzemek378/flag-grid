import { describe, expect, it } from 'vitest'

import { NODE_COUNTRY_CODES, SELECTION_TREE, type SelectionNode } from '@/constants/selectionTree'

import {
  CheckState,
  getNodeCheckState,
  getNodeCountryCodes,
  setNodeSelection,
  toggleNodeSelection,
} from './selectionTree'

function findNode(node: SelectionNode, id: string): SelectionNode {
  if (node.id === id) {
    return node
  }

  for (const child of node.children) {
    const found = findNode(child, id)

    if (found.id === id) {
      return found
    }
  }

  return node
}

const europe = findNode(SELECTION_TREE, 'europe')
const scandinavia = findNode(SELECTION_TREE, 'scandinavia')
const siberia = findNode(SELECTION_TREE, 'siberia')
const scandinavianCodes = getNodeCountryCodes(scandinavia)

describe('selection tree helpers', () => {
  it('reads the precomputed codes of a node', () => {
    expect(scandinavianCodes).toEqual(NODE_COUNTRY_CODES.get('scandinavia'))
    expect([...scandinavianCodes].sort()).toEqual(['DK', 'NO', 'SE'])
  })

  it('treats an empty subregion as unchecked', () => {
    expect(getNodeCountryCodes(siberia)).toEqual([])
    expect(getNodeCheckState(siberia, new Set(['PL']))).toBe(CheckState.Unchecked)
  })

  it('derives checked, unchecked and indeterminate states', () => {
    expect(getNodeCheckState(scandinavia, new Set())).toBe(CheckState.Unchecked)
    expect(getNodeCheckState(scandinavia, new Set(['NO']))).toBe(CheckState.Indeterminate)
    expect(getNodeCheckState(scandinavia, new Set(scandinavianCodes))).toBe(CheckState.Checked)
    expect(getNodeCheckState(europe, new Set(scandinavianCodes))).toBe(CheckState.Indeterminate)
  })

  it('checks and unchecks a whole subtree without touching the rest', () => {
    const checked = setNodeSelection(scandinavia, new Set(['PL']), true)

    expect([...checked].sort()).toEqual(['DK', 'NO', 'PL', 'SE'])

    const unchecked = setNodeSelection(scandinavia, checked, false)

    expect([...unchecked]).toEqual(['PL'])
  })

  it('returns a new set', () => {
    const selected = new Set(['PL'])

    expect(setNodeSelection(scandinavia, selected, true)).not.toBe(selected)
    expect([...selected]).toEqual(['PL'])
  })

  it('toggles: unchecked and partial become checked, checked becomes unchecked', () => {
    // Unchecked -> checked.
    expect(getNodeCheckState(scandinavia, toggleNodeSelection(scandinavia, new Set()))).toBe(
      CheckState.Checked,
    )
    // Partially checked -> fully checked, like a native indeterminate checkbox.
    expect(
      getNodeCheckState(scandinavia, toggleNodeSelection(scandinavia, new Set(['NO']))),
    ).toBe(CheckState.Checked)
    // Checked -> unchecked.
    expect(
      getNodeCheckState(scandinavia, toggleNodeSelection(scandinavia, new Set(scandinavianCodes))),
    ).toBe(CheckState.Unchecked)
  })
})
