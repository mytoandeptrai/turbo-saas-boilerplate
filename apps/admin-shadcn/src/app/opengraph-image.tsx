import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from '@/lib/seo/og-image'
import { SITE_NAME } from '@/lib/seo/site'

export const alt = SITE_NAME
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default function Image() {
  return renderOgImage({
    eyebrow: 'Du học và làm việc ở nước ngoài',
    title: 'Học bổng, chi phí thực và lộ trình visa cho người Việt',
    facts: ['Học bổng', 'Chi phí sau học bổng', 'Hướng dẫn xin visa'],
  })
}
