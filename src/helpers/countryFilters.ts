import type { CountryInfo } from '@/constants/countries'

/** Whether the country is among the selected ones. */
export function isCountrySelected(
  country: CountryInfo,
  selectedCodes: ReadonlySet<string>,
): boolean {
  return selectedCodes.has(country.code)
}

export function filterSelectedCountries(
  countries: CountryInfo[],
  selectedCodes: ReadonlySet<string>,
): CountryInfo[] {
  return countries.filter((country) => isCountrySelected(country, selectedCodes))
}
