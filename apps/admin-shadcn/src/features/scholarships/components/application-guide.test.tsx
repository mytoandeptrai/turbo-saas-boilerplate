import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'

import { renderWithProviders } from '@/testing/render'

import { ApplicationGuide } from './application-guide'

import type { ApplicationGuideData } from './application-guide'

const guide: ApplicationGuideData = {
  origin: 'EXTRACTED',
  timeline: 'Mở đơn tháng 8, đóng tháng 10.',
  applyAt: { label: 'Cổng nộp đơn', url: 'https://example.org/apply' },
  steps: [
    {
      title: 'Nộp đơn trực tuyến',
      detail: 'Điền đơn trên cổng.',
      duration: null,
      cost: null,
      tips: [],
      link: null,
    },
  ],
  documents: [
    { name: 'Hộ chiếu', note: null, required: true },
    { name: 'Thư giới thiệu', note: 'Hai thư', required: false },
  ],
  sources: [
    { label: 'example.org', url: 'https://example.org/scholarship', official: true },
    { label: 'Blog kinh nghiệm', url: 'https://blog.example.com/post', official: false },
  ],
  reviewedAt: null,
}

describe('applicationGuide', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('shows the timeline, where to apply and the steps', () => {
    renderWithProviders(<ApplicationGuide storageKey="guide-test" guide={guide} />)

    expect(screen.getByText('Mở đơn tháng 8, đóng tháng 10.')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Cổng nộp đơn' })).toHaveAttribute(
      'href',
      'https://example.org/apply',
    )
    expect(screen.getByRole('heading', { name: 'Nộp đơn trực tuyến' })).toBeVisible()
    expect(screen.getByText(/trích tự động/)).toBeVisible()
  })

  it('labels only third-party sources as unofficial', () => {
    renderWithProviders(<ApplicationGuide storageKey="guide-test" guide={guide} />)

    expect(screen.getAllByText('Không chính thức')).toHaveLength(1)
    expect(screen.getByRole('link', { name: 'Blog kinh nghiệm' }).closest('li')).toHaveTextContent(
      'Không chính thức',
    )
  })

  it('remembers ticked documents under the given storage key', async () => {
    const user = userEvent.setup()
    renderWithProviders(<ApplicationGuide storageKey="guide-test" guide={guide} />)

    await user.click(screen.getByRole('checkbox', { name: /hộ chiếu/i }))

    expect(screen.getByText('Đã có 1/2')).toBeVisible()
    expect(localStorage.getItem('guide-test')).toBe(JSON.stringify(['Hộ chiếu']))
  })
})
