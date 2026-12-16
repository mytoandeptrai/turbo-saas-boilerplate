import type { AgencyRegistrySource } from '@/modules/labor-export/application/ports/labor-source-catalog'
import type { LaborAgencyEntry } from '@/modules/labor-export/domain/models/labor-agency'

/** A run of text on a PDF page with the position of its left end. */
export interface PdfTextItem {
  x: number
  y: number
  text: string
}

const REGISTRY_NUMBER = /^[A-Z]{3}\d{6}$/
const DATE = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/
/** Lines of one table cell start at the same x, give or take rounding */
const SAME_CELL_X = 3

function toIsoDate(value: string): string | null {
  const match = DATE.exec(value)
  if (!match) return null
  const [, year, month, day] = match
  return `${year}-${month!.padStart(2, '0')}-${day!.padStart(2, '0')}`
}

/** Joins the wrapped lines of a cell, re-attaching words split across lines by a hyphen. */
function joinLines(lines: PdfTextItem[], separator: string): string {
  return lines
    .toSorted((a, b) => b.y - a.y)
    .map((line) => line.text.trim())
    .join(separator)
    .replaceAll(/\s+/g, ' ')
    .trim()
}

function toWebsite(value: string | undefined): string | null {
  if (!value || /\s/.test(value)) return null
  // The list has entries typed as "http//host"
  const scheme = /^(https?):?\/\//i.exec(value)
  const rest = scheme ? value.slice(scheme[0].length) : value
  if (!/^[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(rest)) return null
  return `${scheme?.[1]?.toLowerCase() ?? 'https'}://${rest}`
}

/** Remarks quote other organisations' numbers; real ones sit in the number column */
const NUMBER_COLUMN_WIDTH = 10

/** Lines within a row are closer than this; rows are further apart */
const ROW_GAP = 8

/**
 * Splits a page into table rows. The text of a row forms one vertical block,
 * separated from the next row by the cell padding. A block holding several
 * registry numbers (tightly packed rows) is divided by nearest number;
 * a block holding none is a header or a remark carried over a page break.
 */
function groupRows(items: PdfTextItem[]): Map<PdfTextItem, PdfTextItem[]> {
  const numbers = items.filter((item) => REGISTRY_NUMBER.test(item.text.trim()))
  const columnX = Math.min(...numbers.map((item) => item.x))
  const isAnchor = (item: PdfTextItem) =>
    numbers.includes(item) && item.x - columnX <= NUMBER_COLUMN_WIDTH

  const blocks: PdfTextItem[][] = []
  let previousY = Number.POSITIVE_INFINITY
  for (const item of items.filter((run) => run.text.trim()).toSorted((a, b) => b.y - a.y)) {
    if (previousY - item.y > ROW_GAP) blocks.push([])
    blocks.at(-1)!.push(item)
    previousY = item.y
  }

  const rows = new Map<PdfTextItem, PdfTextItem[]>()
  for (const block of blocks) {
    const anchors = block.filter((item) => isAnchor(item))
    for (const anchor of anchors) rows.set(anchor, [])
    for (const item of block) {
      if (anchors.length === 0 || anchors.includes(item)) continue
      let nearest = anchors[0]!
      for (const anchor of anchors) {
        if (Math.abs(anchor.y - item.y) < Math.abs(nearest.y - item.y)) nearest = anchor
      }
      rows.get(nearest)!.push(item)
    }
  }
  return rows
}

/**
 * Reads the rows of one page of an OTIT sending-organisation list. Each row
 * is anchored by its registry number. The cells right of the number are, in
 * order: name, then (approved list only) address and website. Dates are
 * recognised by their format.
 */
export function parseOtitPage(
  items: PdfTextItem[],
  source: AgencyRegistrySource,
): LaborAgencyEntry[] {
  const rows = groupRows(items)

  const entries: LaborAgencyEntry[] = []
  for (const [anchor, cells] of rows) {
    const right = cells.filter((cell) => cell.x > anchor.x).toSorted((a, b) => a.x - b.x)
    const dates = right
      .map((cell) => toIsoDate(cell.text.trim()))
      .filter((date): date is string => date !== null)

    // Group the remaining runs into cells by their left edge
    const columns: PdfTextItem[][] = []
    for (const cell of right) {
      if (DATE.test(cell.text.trim())) continue
      const column = columns.at(-1)
      if (column && cell.x - column[0]!.x <= SAME_CELL_X) column.push(cell)
      else columns.push([cell])
    }
    const name = columns[0] ? joinLines(columns[0], ' ') : ''
    if (!name) continue

    const listed = source.status === 'LISTED'
    entries.push({
      registryNumber: anchor.text.trim(),
      registry: source.registry,
      country: source.country,
      name,
      address: listed && columns[1] ? joinLines(columns[1], ' ') : null,
      website: listed && columns[2] ? toWebsite(joinLines(columns[2], '')) : null,
      status: source.status,
      approvedOn: dates[0] ?? null,
      removedOn: listed ? null : (dates[1] ?? null),
      sourceUrl: source.indexUrl,
    })
  }
  return entries
}
