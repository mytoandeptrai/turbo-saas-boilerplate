import { describe, expect, it } from 'vitest'

import {
  htmlToText,
  MAX_PAGE_TEXT_LENGTH,
} from '@/modules/scholarship/infrastructure/crawler/html-to-text'

const FILLER = 'Eligible applicants must hold a recognised degree. '.repeat(6)

describe('htmlToText', () => {
  it('keeps the title and main content and drops boilerplate', () => {
    const text = htmlToText(`
      <html><head><title>GKS 2027</title><style>p { color: red }</style></head>
      <body>
        <nav>Home | About</nav>
        <article><h1>Global Korea Scholarship</h1><p>${FILLER}</p><script>track()</script></article>
        <footer>Copyright</footer>
      </body></html>`)

    expect(text).toContain('GKS 2027')
    expect(text).toContain('Global Korea Scholarship')
    expect(text).not.toContain('Home | About')
    expect(text).not.toContain('track()')
    expect(text).not.toContain('color: red')
    expect(text).not.toContain('Copyright')
  })

  it('separates block elements with line breaks', () => {
    const text = htmlToText(`<body><ul><li>Tuition waiver</li><li>Monthly stipend</li></ul></body>`)

    expect(text).toBe('Tuition waiver\nMonthly stipend')
  })

  it('falls back to the body when the page has no substantial main region', () => {
    const text = htmlToText(`<body><main>x</main><div>Deadline: 31 March 2027</div></body>`)

    expect(text).toContain('Deadline: 31 March 2027')
  })

  it('caps the length of very long pages', () => {
    const text = htmlToText(`<body><p>${'a'.repeat(MAX_PAGE_TEXT_LENGTH * 2)}</p></body>`)

    expect(text).toHaveLength(MAX_PAGE_TEXT_LENGTH)
  })

  it('keeps the content of a page wrapped in a single form', () => {
    const html = `<body><form id="aspnetForm">
      <div><p>Applicants must be aged 18 to 39.</p><p>${'Details. '.repeat(30)}</p></div>
      </form></body>`

    expect(htmlToText(html)).toContain('Applicants must be aged 18 to 39.')
  })

  it('drops a form that is a small part of the page', () => {
    const html = `<body><p>${'Programme details. '.repeat(30)}</p>
      <form><label>Subscribe to our newsletter</label></form></body>`

    expect(htmlToText(html)).not.toContain('Subscribe')
  })
})
