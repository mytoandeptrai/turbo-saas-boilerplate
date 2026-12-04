import { ScholarshipProvider } from '@/modules/scholarship/domain/enums/scholarship-provider.enum'
import { doc, link, optionalDoc, step } from '@/modules/scholarship/domain/guides/guide-builders'
import { GuideOrigin } from '@/modules/scholarship/domain/models/application-guide'

import type { ApplicationGuide } from '@/modules/scholarship/domain/models/application-guide'

/** Listing sites that summarise scholarships run by someone else */
const AGGREGATOR_HOSTS =
  /(^|\.)(scholars4dev\.com|scholarshipscorner\.website|opportunitiescorners\.com)$/

export function isAggregatorUrl(url: string): boolean {
  return AGGREGATOR_HOSTS.test(new URL(url).hostname)
}

/**
 * The usual route for a scholarship a university awards itself, for when
 * neither a hand-written nor an extracted guide exists. Other providers run
 * their own selection, so they get no generic guide.
 */
export function generalScholarshipGuide(
  provider: ScholarshipProvider,
  sourceUrl: string,
): ApplicationGuide | null {
  if (provider !== ScholarshipProvider.UNIVERSITY) return null
  const page = link('Trang thông tin học bổng', sourceUrl)
  return {
    origin: GuideOrigin.GENERAL,
    timeline: null,
    applyAt: null,
    steps: [
      step(
        'Đọc điều kiện và hạn nộp trên trang học bổng',
        'Học bổng do trường cấp thường giới hạn theo bậc học, ngành, quốc tịch và mức học phí phải đóng. Ghi lại hạn nộp học bổng, vì hạn này có thể sớm hơn hạn nộp hồ sơ nhập học.',
        { link: page },
      ),
      step(
        'Nộp hồ sơ nhập học vào trường',
        'Học bổng của trường chỉ trao cho người đã nộp hồ sơ hoặc đã có thư mời nhập học. Nộp hồ sơ nhập học qua cổng tuyển sinh của trường trước.',
      ),
      step(
        'Xác định có cần đơn học bổng riêng không',
        'Có trường tự động xét mọi ứng viên đã nộp hồ sơ nhập học; có trường yêu cầu điền đơn học bổng riêng kèm bài luận. Trang học bổng ghi rõ trường hợp nào áp dụng.',
      ),
      step(
        'Nhận kết quả và xác nhận nhập học',
        'Khi được trao học bổng, bạn thường phải chấp nhận thư mời nhập học trong thời hạn trường đưa ra thì học bổng mới có hiệu lực.',
      ),
    ],
    documents: [
      doc('Hồ sơ nhập học', 'Bằng cấp, bảng điểm, chứng chỉ ngoại ngữ theo yêu cầu của khoá học.'),
      optionalDoc('Đơn học bổng và bài luận', 'Khi trường yêu cầu đơn riêng.'),
      optionalDoc('Thư giới thiệu', 'Khi trường yêu cầu.'),
    ],
    sources: [{ ...page, official: !isAggregatorUrl(sourceUrl) }],
    reviewedAt: null,
  }
}
