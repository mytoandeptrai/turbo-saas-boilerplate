import { countryName } from '@/features/scholarships/format'
import { CATEGORY_LABELS, formatAgeRange } from '@/features/visa-pathways/format'
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from '@/lib/seo/og-image'
import { getVisaPathway } from '@/lib/seo/portal-data'

export const alt = 'Hướng dẫn xin visa'
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const pathway = await getVisaPathway(id)
  if (!pathway) return renderOgImage({ eyebrow: 'Lộ trình visa', title: 'Hướng dẫn xin visa' })

  return renderOgImage({
    eyebrow: `Visa ${countryName(pathway.country)}`,
    title: pathway.visaSubclass,
    facts: [
      CATEGORY_LABELS[pathway.category],
      `Tuổi ${formatAgeRange(pathway.minAge, pathway.maxAge).toLowerCase()}`,
      // A long fee breakdown does not fit a chip
      ...(pathway.guide?.fee && pathway.guide.fee.length <= 30
        ? [`Lệ phí ${pathway.guide.fee}`]
        : []),
    ],
  })
}
