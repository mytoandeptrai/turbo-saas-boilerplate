import { load } from 'cheerio'

/** Upper bound on the text sent to the LLM for one page. */
export const MAX_PAGE_TEXT_LENGTH = 40_000

const NOISE = 'script, style, noscript, svg, iframe, nav, header, footer, aside'
const BLOCKS = 'p, div, li, tr, br, h1, h2, h3, h4, h5, h6, section, article, td, th, dt, dd'

/**
 * Reduces an HTML page to its readable text: the main content region when
 * the page marks one, without navigation, scripts and other boilerplate.
 */
export function htmlToText(html: string): string {
  const $ = load(html)
  const title = $('title').first().text().trim()

  $(NOISE).remove()
  // ASP.NET WebForms pages wrap the whole document in one form; only smaller forms are noise
  const pageLength = $('body').text().length
  for (const form of $('form').toArray()) {
    if ($(form).text().length < pageLength / 2) $(form).remove()
  }
  const main = $('article').first().length > 0 ? $('article').first() : $('main').first()
  const root = main.length > 0 && main.text().trim().length > 200 ? main : $('body')
  for (const element of $(BLOCKS, root).toArray()) {
    $(element).append('\n')
  }

  const body = root
    .text()
    .split('\n')
    .map((line) => line.replaceAll(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n')

  return [title, body].filter(Boolean).join('\n').slice(0, MAX_PAGE_TEXT_LENGTH)
}
