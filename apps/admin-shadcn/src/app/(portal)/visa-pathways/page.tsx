import { RelatedLinks } from '@/components/seo/related-links'
import { appPaths } from '@/config/app-paths'
import { visaTitle } from '@/features/visa-pathways/seo'
import { VisaPathwaysPage } from '@/features/visa-pathways/visa-pathways-page'
import { VISA_COUNTRIES } from '@/lib/seo/countries'
import { breadcrumbJsonLd, itemListJsonLd, JsonLd } from '@/lib/seo/json-ld'
import { getVisaPathways } from '@/lib/seo/portal-data'
import { pageMetadata } from '@/lib/seo/site'

import type { Metadata } from 'next'

export const metadata: Metadata = pageMetadata({
  title: 'Lộ trình visa làm việc và working holiday cho người Việt',
  description:
    'So sánh các lộ trình visa làm việc, working holiday và tìm việc tại Úc, New Zealand, Đức: điều kiện tuổi, học vấn, tiếng Anh, chứng minh tài chính, số suất mỗi năm và hướng dẫn nộp hồ sơ từng bước.',
  path: appPaths.visaPathways.href,
})

export default async function Page() {
  const pathways = await getVisaPathways()

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Trang chủ', path: appPaths.home.href },
            { name: 'Lộ trình visa', path: appPaths.visaPathways.href },
          ]),
          itemListJsonLd(
            'Lộ trình visa làm việc và working holiday',
            (pathways?.data ?? []).map((pathway) => ({
              name: visaTitle(pathway),
              path: appPaths.visaPathways.detail.getHref(pathway.slug),
            })),
          ),
        ]}
      />
      <VisaPathwaysPage initialData={pathways ?? undefined} />
      <RelatedLinks
        title="Lộ trình visa theo quốc gia"
        links={VISA_COUNTRIES.map((country) => ({
          href: appPaths.visaPathways.country.getHref(country.slug),
          label: `Visa ${country.name}`,
        }))}
      />
    </>
  )
}
