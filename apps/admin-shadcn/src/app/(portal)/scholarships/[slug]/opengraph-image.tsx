import {
  countryName,
  DEGREE_LABELS,
  formatDate,
  FUNDING_LABELS,
} from '@/features/scholarships/format'
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from '@/lib/seo/og-image'
import { getScholarship } from '@/lib/seo/portal-data'

export const alt = 'Thông tin học bổng'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const scholarship = await getScholarship(slug)
  if (!scholarship) return renderOgImage({ eyebrow: 'Học bổng', title: 'Học bổng du học' })

  return renderOgImage({
    eyebrow: `Học bổng ${countryName(scholarship.countryCode)}`,
    title: scholarship.title,
    facts: [
      FUNDING_LABELS[scholarship.fundingType],
      ...scholarship.degreeLevels.slice(0, 2).map((level) => DEGREE_LABELS[level]),
      ...(scholarship.deadline ? [`Hạn nộp ${formatDate(scholarship.deadline)}`] : []),
    ],
  })
}
