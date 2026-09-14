// Every localStorage key the app uses, plus accessors that never throw.
// Browsers deny storage in private mode and when site data is blocked, so each
// call has to degrade to "no stored value" instead of breaking the render.

export const STORAGE_KEYS = {
  language: 'flag-grid.language',
  // Also read by the inline bootstrap script in index.html, which cannot import
  // this module — keep the two in sync.
  theme: 'flag-grid.theme',
  sidebarCollapsed: 'flag-grid.sidebar-collapsed',
  selectedCountries: 'flag-grid.selected-countries',
  presets: 'flag-grid.presets',
  regionPanelCollapsed: 'flag-grid.region-panel-collapsed',
  expandedRegionNodes: 'flag-grid.expanded-region-nodes',
  cardFields: 'flag-grid.card-fields',
  hoverFields: 'flag-grid.hover-fields',
  testQuestionTypes: 'flag-grid.test-question-types',
} as const

export function readStoredString(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function writeStoredString(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Persisting a preference is always optional.
  }
}

/** Returns null when nothing is stored or the stored text is not valid JSON. */
export function readStoredJson<T>(key: string): T | null {
  const raw = readStoredString(key)

  if (raw === null) {
    return null
  }

  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export function writeStoredJson(key: string, value: unknown): void {
  writeStoredString(key, JSON.stringify(value))
}
