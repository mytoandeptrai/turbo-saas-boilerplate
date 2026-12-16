import { LegalPage } from '@/components/legal-page'
import { appPaths } from '@/config/app-paths'
import { breadcrumbJsonLd, JsonLd } from '@/lib/seo/json-ld'
import { pageMetadata, SITE_NAME } from '@/lib/seo/site'

import type { LegalSection } from '@/components/legal-page'
import type { Metadata } from 'next'

const TITLE = 'Điều khoản sử dụng'
const DESCRIPTION = `Điều khoản khi sử dụng ${SITE_NAME}: phạm vi thông tin về học bổng, chi phí và visa, trách nhiệm của người dùng và giới hạn trách nhiệm.`

export const metadata: Metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: appPaths.terms.href,
})

const SECTIONS: LegalSection[] = [
  {
    heading: 'Dịch vụ cung cấp gì',
    paragraphs: [
      `${SITE_NAME} tổng hợp thông tin về học bổng, chương trình đại học, chi phí ước tính và lộ trình visa cho người Việt, kèm hướng dẫn nộp hồ sơ và công cụ so khớp hồ sơ.`,
    ],
  },
  {
    heading: 'Thông tin chỉ để tham khảo',
    paragraphs: [
      `Dữ liệu được thu thập tự động từ trang của chính phủ, trường đại học, tổ chức cấp học bổng và một số trang tổng hợp, cùng một phần do chúng tôi biên soạn. Thông tin có thể thiếu, chậm cập nhật hoặc sai so với nguồn gốc.`,
      `Nội dung không phải tư vấn pháp lý, di trú hay tài chính. Trước khi nộp hồ sơ hoặc trả bất kỳ khoản phí nào, bạn cần đối chiếu điều kiện, hạn nộp, lệ phí và giấy tờ trên trang chính thức được dẫn ở mỗi mục.`,
    ],
  },
  {
    heading: 'Kết quả so khớp và chi phí là ước tính',
    paragraphs: [
      `Mức An toàn, Vừa sức, Thử thách chỉ so sánh các giá trị bạn nhập với yêu cầu tối thiểu được công bố. Hội đồng xét tuyển còn dựa vào bài luận, thư giới thiệu, phỏng vấn và nhiều yếu tố khác, nên kết quả so khớp không bảo đảm bạn được nhận hay bị từ chối.`,
      `Chi phí thực và số tiền quy đổi sang VND được tính từ học phí, sinh hoạt phí ước tính và tỷ giá tham khảo; số tiền thực tế có thể khác.`,
    ],
  },
  {
    heading: 'Tài khoản',
    items: [
      `Bạn chịu trách nhiệm giữ bí mật mật khẩu và mọi hoạt động diễn ra dưới tài khoản của mình.`,
      `Thông tin đăng ký cần chính xác.`,
      `Chúng tôi có thể khoá tài khoản vi phạm các điều khoản này.`,
    ],
  },
  {
    heading: 'Hành vi không được phép',
    items: [
      `Truy cập trái phép, dò quét hoặc gây quá tải hệ thống.`,
      `Thu thập dữ liệu tự động với số lượng lớn khi chưa được đồng ý.`,
      `Dùng trang để phát tán nội dung lừa đảo hoặc mạo danh tổ chức cấp học bổng, cơ quan di trú.`,
    ],
  },
  {
    heading: 'Liên kết và nội dung của bên thứ ba',
    paragraphs: [
      `Tên học bổng, trường đại học, chương trình và cơ quan chính phủ thuộc về chủ sở hữu tương ứng. ${SITE_NAME} không đại diện và không được uỷ quyền bởi các tổ chức đó, và không chịu trách nhiệm về nội dung của các trang được liên kết.`,
    ],
  },
  {
    heading: 'Giới hạn trách nhiệm',
    paragraphs: [
      `Dịch vụ được cung cấp theo hiện trạng. Trong phạm vi pháp luật cho phép, chúng tôi không chịu trách nhiệm về thiệt hại phát sinh từ việc bạn dựa vào thông tin trên trang, bao gồm hồ sơ bị từ chối, lỡ hạn nộp hoặc chi phí phát sinh.`,
    ],
  },
  {
    heading: 'Thay đổi điều khoản',
    paragraphs: [
      `Chúng tôi có thể cập nhật điều khoản này. Việc tiếp tục sử dụng trang sau khi điều khoản thay đổi đồng nghĩa với việc bạn chấp nhận bản mới.`,
    ],
  },
]

export default function Page() {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Trang chủ', path: appPaths.home.href },
          { name: TITLE, path: appPaths.terms.href },
        ])}
      />
      <LegalPage
        title={TITLE}
        intro={`Khi sử dụng ${SITE_NAME}, bạn đồng ý với các điều khoản dưới đây. Nếu không đồng ý, vui lòng ngừng sử dụng trang.`}
        updatedAt="2026-12-04"
        sections={SECTIONS}
      />
    </>
  )
}
