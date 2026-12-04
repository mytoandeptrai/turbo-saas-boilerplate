/** URL-friendly slug: lowercase ASCII letters, digits and single hyphens. */
export function slugify(text: string): string {
  return text
    .replaceAll(/[đĐ]/g, 'd')
    .normalize('NFKD')
    .replaceAll(/[\u0300-\u036F]/g, '')
    .toLowerCase()
    .replaceAll(/[^\da-z]+/g, '-')
    .replaceAll(/^-+|-+$/g, '')
}
