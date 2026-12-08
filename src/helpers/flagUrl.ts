import kosovoFlag from '@/assets/flags/xk.svg'
import mauritaniaFlag from '@/assets/flags/mr.svg'
import syriaFlag from '@/assets/flags/sy.svg'
import {
  DEFAULT_FLAG_SIZE,
  DEFAULT_FLAG_STYLE,
  FLAG_API_BASE_URL,
  type FlagSize,
  type FlagStyle,
} from '@/constants/flags'

/**
 * Flags the API gets wrong, bundled instead: it has no Kosovo (XK is not an
 * official ISO code) and still serves the pre-2025 Syrian and pre-2017
 * Mauritanian flags. The files mirror the API's geometry — a 3:2 flag inside a
 * transparent square — so they sit in the same boxes; being vectors, one file
 * serves every size, though without the "shiny" gloss.
 */
export const LOCAL_FLAGS: Readonly<Record<string, string>> = {
  XK: kosovoFlag,
  SY: syriaFlag,
  MR: mauritaniaFlag,
}

/**
 * Builds the URL of a flag image, e.g.
 * getFlagUrl('BE') -> https://flagsapi.com/BE/flat/64.png
 */
export function getFlagUrl(
  countryCode: string,
  style: FlagStyle = DEFAULT_FLAG_STYLE,
  size: FlagSize = DEFAULT_FLAG_SIZE,
): string {
  const code = countryCode.toUpperCase()

  return LOCAL_FLAGS[code] ?? `${FLAG_API_BASE_URL}/${code}/${style}/${size}.png`
}
