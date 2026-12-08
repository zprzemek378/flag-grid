// Pure functions over the selection tree. The selection is stored only as a set
// of country codes; the state of every parent node is derived from it.

import { NODE_COUNTRY_CODES, type SelectionNode } from '@/constants/selectionTree'

export const CheckState = {
  Checked: 'checked',
  Unchecked: 'unchecked',
  Indeterminate: 'indeterminate',
} as const

export type CheckState = (typeof CheckState)[keyof typeof CheckState]

/** Country codes under a node. Empty for a subregion that holds no countries. */
export function getNodeCountryCodes(node: SelectionNode): string[] {
  return NODE_COUNTRY_CODES.get(node.id) ?? []
}

export function getNodeCheckState(
  node: SelectionNode,
  selected: ReadonlySet<string>,
): CheckState {
  const codes = getNodeCountryCodes(node)

  if (codes.length === 0) {
    return CheckState.Unchecked
  }

  let selectedCount = 0

  for (const code of codes) {
    if (selected.has(code)) {
      selectedCount += 1
    }
  }

  if (selectedCount === 0) {
    return CheckState.Unchecked
  }

  return selectedCount === codes.length ? CheckState.Checked : CheckState.Indeterminate
}

/** Returns a new selection with the whole subtree checked or unchecked. */
export function setNodeSelection(
  node: SelectionNode,
  selected: ReadonlySet<string>,
  checked: boolean,
): Set<string> {
  const next = new Set(selected)

  for (const code of getNodeCountryCodes(node)) {
    if (checked) {
      next.add(code)
    } else {
      next.delete(code)
    }
  }

  return next
}

/**
 * Checkbox click: a checked node becomes unchecked; an unchecked or partially
 * checked one becomes fully checked, as a native indeterminate checkbox does.
 */
export function toggleNodeSelection(
  node: SelectionNode,
  selected: ReadonlySet<string>,
): Set<string> {
  const state = getNodeCheckState(node, selected)

  return setNodeSelection(node, selected, state !== CheckState.Checked)
}
