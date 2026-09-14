import {
  DEFAULT_FLAG_SIZE,
  DEFAULT_FLAG_STYLE,
  FLAG_API_BASE_URL,
  type FlagSize,
  type FlagStyle,
} from '@/constants/flags'

/**
 * Builds the URL of a flag image, e.g.
 * getFlagUrl('BE') -> https://flagsapi.com/BE/flat/64.png
 */
export function getFlagUrl(
  countryCode: string,
  style: FlagStyle = DEFAULT_FLAG_STYLE,
  size: FlagSize = DEFAULT_FLAG_SIZE,
): string {
  return `${FLAG_API_BASE_URL}/${countryCode.toUpperCase()}/${style}/${size}.png`
}
