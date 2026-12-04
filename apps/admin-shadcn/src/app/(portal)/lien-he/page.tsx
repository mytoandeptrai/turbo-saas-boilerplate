import { LegalPage } from '@/components/legal-page'
import { appPaths } from '@/config/app-paths'
import { breadcrumbJsonLd, JsonLd } from '@/lib/seo/json-ld'
import { pageMetadata, SITE_NAME } from '@/lib/seo/site'

import type { LegalSection } from '@/components/legal-page'
import type { Metadata } from 'next'

const TITLE = 'Liên hệ'
const DESCRIPTION = `Liên hệ ${SITE_NAME} để góp ý, báo thông tin học bổng hoặc visa chưa chính xác, hoặc đề xuất nguồn dữ liệu mới.`

export const metadata: Metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: appPaths.contact.href,
})

const SECTIONS: LegalSection[] = [
  {
    heading: 'Khi nào nên liên hệ',
    items: [
      `Bạn thấy hạn nộp, điều kiện hoặc mức tài trợ ghi sai so với trang chính thức.`,
      `Bạn muốn đề xuất một học bổng, chương trình hoặc lộ trình visa chưa có trên trang.`,
      `Bạn gặp lỗi khi dùng trang hoặc có câu hỏi về tài khoản và dữ liệu của mình.`,
    ],
  },
  {
    heading: 'Để chúng tôi xử lý nhanh hơn',
    paragraphs: [
      `Khi báo thông tin sai, hãy gửi kèm đường dẫn của trang trên ${SITE_NAME} và đường dẫn nguồn chính thức có thông tin đúng.`,
    ],
  },
]

export default function Page() {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Trang chủ', path: appPaths.home.href },
          { name: TITLE, path: appPaths.contact.href },
        ])}
      />
      <LegalPage
        title={TITLE}
        intro="Chúng tôi nhận phản hồi qua email. Trang không có đường dây tư vấn và không nhận làm hồ sơ thay bạn."
        sections={SECTIONS}
      />
    </>
  )
}
