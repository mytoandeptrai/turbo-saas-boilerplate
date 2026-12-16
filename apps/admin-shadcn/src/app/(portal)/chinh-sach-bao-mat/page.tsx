import { LegalPage } from '@/components/legal-page'
import { appPaths } from '@/config/app-paths'
import { breadcrumbJsonLd, JsonLd } from '@/lib/seo/json-ld'
import { pageMetadata, SITE_NAME } from '@/lib/seo/site'

import type { LegalSection } from '@/components/legal-page'
import type { Metadata } from 'next'

const TITLE = 'Chính sách bảo mật'
const DESCRIPTION = `Cách ${SITE_NAME} thu thập, sử dụng và lưu trữ dữ liệu của bạn khi tra cứu học bổng, chương trình và lộ trình visa.`

export const metadata: Metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: appPaths.privacy.href,
})

const SECTIONS: LegalSection[] = [
  {
    heading: 'Bạn không cần tài khoản để tra cứu',
    paragraphs: [
      `Mọi trang học bổng, chương trình, chi phí và lộ trình visa đều mở công khai. Bạn có thể tra cứu mà không cần đăng ký hay cung cấp thông tin cá nhân.`,
    ],
  },
  {
    heading: 'Hồ sơ so khớp chỉ lưu trên trình duyệt của bạn',
    paragraphs: [
      `Khi bạn nhập GPA, điểm IELTS, TOEFL, số năm kinh nghiệm, tuổi hoặc quốc gia, bậc học, ngành mong muốn để so khớp, các giá trị này được lưu trong bộ nhớ của trình duyệt trên thiết bị của bạn, không gắn với tài khoản nào.`,
      `Để xếp mức phù hợp, các giá trị đó được gửi kèm yêu cầu tra cứu tới máy chủ của chúng tôi và không được lưu vào cơ sở dữ liệu. Danh sách giấy tờ bạn đã đánh dấu trong các hướng dẫn cũng chỉ lưu trên trình duyệt.`,
      `Bạn có thể xoá hồ sơ bất cứ lúc nào bằng nút “Xoá hồ sơ”, hoặc xoá dữ liệu trang web trong trình duyệt.`,
    ],
  },
  {
    heading: 'Dữ liệu khi bạn tạo tài khoản',
    paragraphs: [`Nếu bạn đăng ký tài khoản, chúng tôi lưu:`],
    items: [
      `Email, tên hiển thị và ảnh đại diện (nếu bạn tải lên).`,
      `Mật khẩu ở dạng đã băm, chúng tôi không đọc được mật khẩu gốc.`,
      `Phiên đăng nhập và lịch sử đăng nhập, gồm thời điểm, địa chỉ IP và thông tin trình duyệt, để bảo vệ tài khoản.`,
      `Nhật ký các thao tác quản trị, phục vụ kiểm tra khi có sự cố.`,
    ],
  },
  {
    heading: 'Cookie',
    paragraphs: [
      `Chúng tôi dùng cookie cần thiết để duy trì phiên đăng nhập. Người dùng không đăng nhập không cần cookie này để tra cứu.`,
    ],
  },
  {
    heading: 'Chúng tôi dùng dữ liệu để làm gì',
    items: [
      `Cho phép bạn đăng nhập và quản lý tài khoản.`,
      `Bảo vệ dịch vụ trước truy cập trái phép và lạm dụng.`,
      `Xếp mức phù hợp giữa hồ sơ bạn nhập và yêu cầu của từng học bổng, chương trình.`,
    ],
  },
  {
    heading: 'Chia sẻ với bên thứ ba',
    paragraphs: [
      `Chúng tôi không bán dữ liệu cá nhân. Dữ liệu được xử lý trên hạ tầng của các nhà cung cấp dịch vụ lưu trữ mà chúng tôi sử dụng để vận hành trang web.`,
      `Trang có liên kết tới trang của chính phủ, trường đại học và các tổ chức khác. Khi bạn mở các liên kết đó, chính sách bảo mật của trang đích sẽ được áp dụng.`,
    ],
  },
  {
    heading: 'Quyền của bạn',
    paragraphs: [
      `Bạn có thể xem và sửa thông tin tài khoản, đăng xuất các phiên đang hoạt động và xoá tài khoản trong trang Tài khoản. Khi xoá tài khoản, thông tin hồ sơ của tài khoản đó bị xoá khỏi hệ thống.`,
    ],
  },
  {
    heading: 'Thay đổi chính sách',
    paragraphs: [
      `Khi chính sách thay đổi, chúng tôi cập nhật trang này và ngày “Cập nhật lần cuối” ở đầu trang.`,
    ],
  },
]

export default function Page() {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Trang chủ', path: appPaths.home.href },
          { name: TITLE, path: appPaths.privacy.href },
        ])}
      />
      <LegalPage
        title={TITLE}
        intro={`Trang này giải thích ${SITE_NAME} thu thập dữ liệu gì khi bạn sử dụng, dùng vào việc gì và bạn có những lựa chọn nào.`}
        updatedAt="2026-12-04"
        sections={SECTIONS}
      />
    </>
  )
}
