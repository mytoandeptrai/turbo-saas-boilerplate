import { describe, expect, it } from 'vitest'

import { AGENCY_REGISTRY_SOURCES } from '@/modules/labor-export/application/ports/labor-source-catalog'
import { parseOtitPage } from '@/modules/labor-export/infrastructure/adapters/otit-registry.parser'

const [approved, removed] = AGENCY_REGISTRY_SOURCES
const item = (x: number, y: number, text: string) => ({ x, y, text })

// Positions copied from the published files
const approvedPage = [
  item(73, 545, '送出機関番号'),
  item(76, 539, '(OTIT No.)'),
  item(133, 541, 'Name of Organization'),
  item(58, 494, '1'),
  item(75, 494, 'VNM000004'),
  item(110, 496, 'FUTURELINK STAR INTERNATIONAL COMPANY'),
  item(110, 491, 'LIMITED (FUTURELINK STAR CO., LTD)'),
  item(218, 502, 'No.06 Lot C.TT3, Kien Hung'),
  item(218, 496, 'Luxury Urban Area, Phuc La'),
  item(286, 496, 'www.futurelink.net.'),
  item(286, 491, 'vn'),
  item(327, 494, 'DAO THI THANH'),
  item(701, 494, '2018/3/31'),
  item(732, 496, 'Same body as VNM000999'),
  item(58, 452, '2'),
  item(75, 452, 'VNM000005'),
  item(110, 455, 'Global Investment And Business Development'),
  item(110, 449, 'Joint Stock Company (GLODECO., JSC)'),
  item(218, 455, 'Dai Thanh Urban Area'),
  item(286, 452, 'http//www.glodeco.vn'),
  item(701, 452, '2018/4/13'),
]

describe('parseOtitPage', () => {
  it('reads the rows of the approved list', () => {
    expect(parseOtitPage(approvedPage, approved!)).toEqual([
      {
        registryNumber: 'VNM000004',
        registry: 'OTIT',
        country: 'JP',
        name: 'FUTURELINK STAR INTERNATIONAL COMPANY LIMITED (FUTURELINK STAR CO., LTD)',
        address: 'No.06 Lot C.TT3, Kien Hung Luxury Urban Area, Phuc La',
        website: 'https://www.futurelink.net.vn',
        status: 'LISTED',
        approvedOn: '2018-03-31',
        removedOn: null,
        sourceUrl: approved!.indexUrl,
      },
      expect.objectContaining({
        registryNumber: 'VNM000005',
        name: 'Global Investment And Business Development Joint Stock Company (GLODECO., JSC)',
        website: 'http://www.glodeco.vn',
        approvedOn: '2018-04-13',
      }),
    ])
  })

  it('reads both dates of the removed list and ignores numbers quoted in remarks', () => {
    const entries = parseOtitPage(
      [
        item(57, 743, '送出機関番号'),
        item(172, 738, 'Name of Organization'),
        item(55, 714, 'VNM000148'),
        item(94, 714, 'TTC Viet Nam Human Resources Joint Stock Company (TTC HR., JSC)'),
        item(335, 714, '2018/3/31'),
        item(379, 714, '2020/2/20'),
        item(409, 716, 'VNM000354'),
      ],
      removed!,
    )
    expect(entries).toEqual([
      expect.objectContaining({
        registryNumber: 'VNM000148',
        name: 'TTC Viet Nam Human Resources Joint Stock Company (TTC HR., JSC)',
        status: 'REMOVED',
        approvedOn: '2018-03-31',
        removedOn: '2020-02-20',
        address: null,
      }),
    ])
  })

  it('returns nothing for a page without registry numbers', () => {
    expect(parseOtitPage([item(10, 10, 'Notes')], approved!)).toEqual([])
  })
})
