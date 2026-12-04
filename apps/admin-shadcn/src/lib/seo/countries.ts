import { countryName, DESTINATION_CODES } from '@/features/scholarships/format'
import { VISA_COUNTRY_CODES } from '@/features/visa-pathways/format'
import { slugify } from '@/lib/seo/site'

export interface CountryPage {
  code: string
  name: string
  /** URL segment, e.g. "duc" for Germany */
  slug: string
}

function toCountryPages(codes: readonly string[]): CountryPage[] {
  return codes.map((code) => {
    const name = countryName(code)
    return { code, name, slug: slugify(name) }
  })
}

export const SCHOLARSHIP_COUNTRIES = toCountryPages(DESTINATION_CODES)
export const VISA_COUNTRIES = toCountryPages(VISA_COUNTRY_CODES)

export function findCountry(countries: CountryPage[], slug: string): CountryPage | undefined {
  return countries.find((country) => country.slug === slug)
}
