/** URL-safe name of a pathway, e.g. `au-462-work-and-holiday`. */
export function visaPathwaySlug(country: string, visaSubclass: string): string {
  return `${country} ${visaSubclass}`
    .normalize('NFKD')
    .replaceAll(/[\u0300-\u036F]/g, '')
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-+|-+$/g, '')
}
