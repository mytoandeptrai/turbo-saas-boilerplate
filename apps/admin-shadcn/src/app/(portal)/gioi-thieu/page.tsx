import { LegalPage } from '@/components/legal-page'
import { appPaths } from '@/config/app-paths'
import { breadcrumbJsonLd, JsonLd } from '@/lib/seo/json-ld'
import { pageMetadata, SITE_NAME } from '@/lib/seo/site'

import type { LegalSection } from '@/components/legal-page'
import type { Metadata } from 'next'

const TITLE = 'Giới thiệu'
const DESCRIPTION = `${SITE_NAME} tổng hợp học bổng du học, chương trình đại học và lộ trình visa cho người Việt, kèm hướng dẫn nộp hồ sơ và nguồn chính thức.`

export const metadata: Metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: appPaths.about.href,
})

const SECTIONS: LegalSection[] = [
  {
    heading: 'Trang này có gì',
    items: [
      `Học bổng chính phủ và học bổng của trường, kèm mức tài trợ, hạn nộp và điều kiện.`,
      `Chương trình đại học kèm học phí và chi phí thực sau khi trừ học bổng.`,
      `Lộ trình visa làm việc, tìm việc và định cư sau khi học, kèm các bước và giấy tờ.`,
      `Hướng dẫn nộp hồ sơ từng bước và công cụ so khớp hồ sơ của bạn với điều kiện của từng học bổng.`,
    ],
  },
  {
    heading: 'Dữ liệu lấy từ đâu',
    paragraphs: [
      `Thông tin học bổng và visa được thu thập tự động từ trang của chính phủ, trường đại học và một số trang tổng hợp học bổng, sau đó được trích thành dạng có cấu trúc. Hướng dẫn nộp hồ sơ của các học bổng lớn và các lộ trình visa được soạn tay dựa trên trang chính thức.`,
      `Mỗi trang chi tiết đều có liên kết về nguồn gốc. Nguồn không phải của đơn vị cấp học bổng hay cơ quan di trú được ghi rõ là “không chính thức”.`,
    ],
  },
  {
    heading: 'Giới hạn bạn cần biết',
    paragraphs: [
      `Điều kiện, hạn nộp và lệ phí thay đổi theo từng năm, và việc trích tự động có thể sai hoặc thiếu. Thông tin ở đây chỉ để tham khảo, không phải tư vấn pháp lý hay tài chính. Hãy đối chiếu với trang chính thức trước khi nộp hồ sơ.`,
      `Mức phù hợp và chi phí là ước tính dựa trên điều kiện được công bố; hội đồng xét tuyển còn dựa vào bài luận, thư giới thiệu và phỏng vấn.`,
    ],
  },
]

export default function Page() {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Trang chủ', path: appPaths.home.href },
          { name: TITLE, path: appPaths.about.href },
        ])}
      />
      <LegalPage
        title={TITLE}
        intro={`${SITE_NAME} giúp người Việt tra cứu học bổng, chương trình đại học và lộ trình visa ở một nơi, bằng tiếng Việt và miễn phí.`}
        sections={SECTIONS}
      />
    </>
  )
}
