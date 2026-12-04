/**
 * Step-by-step application walkthroughs shown on the visa detail page.
 * Written in Vietnamese from the official pages listed in each `sources`;
 * update `reviewedAt` whenever a guide is checked against them again.
 */

import { CRAWLED_VISA_GUIDES } from './visa-guides-crawled'

interface Link {
  label: string
  url: string
}

interface Step {
  title: string
  detail: string
  duration?: string
  cost?: string
  tips?: string[]
  link?: Link
}

interface GuideDocument {
  name: string
  note?: string
  required?: boolean
}

interface Form {
  name: string
  where: string
  url?: string
  sections: { section: string; guidance: string }[]
}

export interface VisaGuideSeed {
  fee?: string
  processingTime?: string
  steps: Step[]
  documents: GuideDocument[]
  forms: Form[]
  sources: Link[]
  reviewedAt: string
}

const REVIEWED_AT = '2026-12-04'
const IMMI_ACCOUNT: Link = { label: 'ImmiAccount', url: 'https://online.immi.gov.au' }
const AU_462_URL =
  'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/work-holiday-462/first-work-holiday-462'
const AU_BALLOT_URL =
  'https://immi.homeaffairs.gov.au/what-we-do/whm-program/latest-news/new-work-and-holiday-subclass-462-visa-pre-application-process'
const AU_482_URL =
  'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/skills-in-demand-visa-subclass-482/core-skills-stream'
const NZ_WHV_URL = 'https://www.immigration.govt.nz/visas/vietnam-working-holiday-visa/'
const NZ_PSW_URL = 'https://www.immigration.govt.nz/visas/post-study-work-visa/'
const DE_PORTAL_URL = 'https://digital.diplo.de/Chancenkarte'
const DE_CHECKLIST_URL =
  'https://www.vfsglobal.com/one-pager/germany/vietnam/vietnamese/pdf/checklist-job-seeker-without-recognized-qualification-(point-system)-Chancenkarte-Jan-2025.pdf'

/** Keyed by `${country}:${visaSubclass}`, matching the seeded pathways. */
export const VISA_GUIDES: Record<string, VisaGuideSeed> = {
  ...CRAWLED_VISA_GUIDES,
  'AU:462 - Work and Holiday': {
    fee: 'AUD 25 phí đăng ký bốc thăm (không hoàn lại) + AUD 840 phí visa nếu được chọn',
    processingTime: 'Trung bình khoảng 3 tháng sau khi nộp hồ sơ visa',
    steps: [
      {
        title: 'Tạo ImmiAccount và bật xác thực nhiều lớp (MFA)',
        detail:
          'Tạo tài khoản ImmiAccount miễn phí bằng email của chính bạn, xác minh email rồi bật Multi-factor Authentication. Không có MFA thì không mở được form đăng ký bốc thăm.',
        cost: 'Miễn phí',
        tips: [
          'Dùng email bạn kiểm tra thường xuyên: thư báo trúng chỉ gửi qua email này.',
          'Chỉ sửa được đăng ký trong đúng ImmiAccount đã tạo ra nó, nên đừng dùng tài khoản của người khác.',
        ],
        link: IMMI_ACCOUNT,
      },
      {
        title: 'Đăng ký bốc thăm (pre-application ballot)',
        detail:
          'Trong ImmiAccount chọn "New application" → "Visa pre-application registration" → "Registration – First Work and Holiday Visa (462)", chọn quốc gia hộ chiếu là Vietnam, điền form, kiểm tra lỗi rồi trả phí AUD 25 để gửi. Trạng thái phải chuyển từ "draft" sang "received" thì mới được vào vòng bốc thăm.',
        duration:
          'Chỉ mở trong kỳ đăng ký của mỗi năm chương trình (năm 2026-27: 04/06 đến 25/06/2026, đã đóng)',
        cost: 'AUD 25, không hoàn lại kể cả khi không trúng hoặc tự rút',
        tips: [
          'Mỗi người chỉ được đăng ký một lần trong mỗi kỳ.',
          'Bản lưu nháp không được tính: phải trả phí và gửi trước giờ đóng (nửa đêm giờ AEST, không phải giờ Việt Nam).',
          'Bạn phải từ 18 đến 30 tuổi tại thời điểm đăng ký.',
        ],
        link: { label: 'Quy trình bốc thăm visa 462', url: AU_BALLOT_URL },
      },
      {
        title: 'Chờ kết quả bốc thăm',
        detail:
          'Việc chọn là ngẫu nhiên và tự động, không dựa trên tiêu chí nào. Nếu trúng, bạn nhận email "Notification of selection" và trạng thái trong ImmiAccount đổi thành "selected". Nếu không trúng, bạn không nhận được thông báo nào.',
        duration:
          'Nhiều đợt chọn trong năm (Việt Nam 2026-27: 26/08 và 29/09/2026, có thể thêm đợt đến 30/04/2027)',
        tips: [
          'Không ai tác động được kết quả: mọi lời chào "bao đậu suất bốc thăm" đều là lừa đảo.',
          'Bộ Di trú không trả lời các yêu cầu xin được chọn.',
        ],
      },
      {
        title: 'Chuẩn bị giấy tờ ngay khi trúng',
        detail:
          'Bạn chỉ có 28 ngày kể từ ngày gửi thư báo trúng để nộp hồ sơ visa, nên nên có sẵn: bằng chứng học vấn, kết quả tiếng Anh còn hạn, sao kê tài chính khoảng AUD 5.000 cộng tiền vé rời Úc, giấy khai sinh và căn cước 12 số.',
        duration: '28 ngày, tính đến nửa đêm AEST của ngày thứ 28',
        tips: [
          'Kết quả tiếng Anh phải được thi trong vòng 12 tháng trước ngày nộp hồ sơ.',
          'Mọi giấy tờ không phải tiếng Anh cần bản dịch, trên bản dịch ghi họ tên, địa chỉ, điện thoại và trình độ của người dịch bằng tiếng Anh.',
          'Có thể khám sức khoẻ trước khi nộp hoặc chờ được yêu cầu.',
        ],
      },
      {
        title: 'Nộp hồ sơ visa 462 trong ImmiAccount',
        detail:
          'Dùng đường dẫn trong thư báo trúng để mở form (một số mục sẽ được điền sẵn), điền phần còn lại, tải giấy tờ lên, trả phí AUD 840 và lưu lại Transaction Reference Number. Bạn phải đang ở ngoài nước Úc khi nộp và khi có quyết định.',
        cost: 'AUD 840, chưa gồm khám sức khoẻ, lý lịch tư pháp và sinh trắc học',
        tips: [
          'Một khi đã bắt đầu hồ sơ gắn với Registration ID thì không xoá để làm lại được.',
          'Tránh nộp vào ngày cuối cùng.',
          'Hồ sơ chỉ được xử lý sau khi đã trả phí.',
        ],
        link: { label: 'Trang visa 462 (Step by step)', url: AU_462_URL },
      },
      {
        title: 'Sau khi nộp: sinh trắc học, khám sức khoẻ, bổ sung giấy tờ',
        detail:
          'Bộ Di trú sẽ báo nếu bạn cần lấy sinh trắc học, khám sức khoẻ hoặc nộp lý lịch tư pháp. Giấy tờ còn thiếu tải lên qua ImmiAccount càng sớm càng tốt. Nếu khai sai, điền Form 1023 và đính kèm trong ImmiAccount.',
        tips: [
          'Báo ngay khi đổi hộ chiếu, đổi tình trạng hôn nhân hoặc muốn rút hồ sơ.',
          'Chưa đặt vé máy bay hay cam kết công việc khi chưa có visa bằng văn bản.',
        ],
      },
      {
        title: 'Nhận kết quả và nhập cảnh',
        detail:
          'Kết quả được gửi bằng văn bản, gồm số visa, ngày hiệu lực và các điều kiện. Visa gắn điện tử với hộ chiếu, không dán nhãn. Bạn phải nhập cảnh Úc trong vòng 12 tháng kể từ ngày cấp; thời gian lưu trú 12 tháng tính từ ngày nhập cảnh đầu tiên.',
        tips: [
          'Không xin thêm visa khác (ví dụ visa du lịch) sau khi được cấp: visa 462 sẽ hết hiệu lực vào ngày visa mới được cấp.',
          'Thường chỉ được làm cho cùng một chủ lao động tối đa 6 tháng; được học tối đa 4 tháng.',
        ],
      },
    ],
    documents: [
      {
        name: 'Hộ chiếu Việt Nam còn hạn',
        note: 'Trang có ảnh, thông tin cá nhân, ngày cấp và ngày hết hạn',
      },
      {
        name: 'Căn cước công dân 12 số, chụp cả hai mặt',
        note: 'Tải lên ở mục "National Identity Document (other than Passport)". CMND 9 số không được chấp nhận',
      },
      {
        name: 'Giấy khai sinh có tên cha và mẹ',
        note: 'Nếu không có: sổ hộ khẩu ghi tên cha mẹ hoặc giấy tờ nhận dạng do nhà nước cấp',
      },
      {
        name: 'Bằng chứng học vấn',
        note: 'Bằng tốt nghiệp hoặc xác nhận đã hoàn thành ít nhất 2 năm đại học',
      },
      {
        name: 'Kết quả tiếng Anh',
        note: 'IELTS trung bình 4.5, PTE Academic 30 hoặc Cambridge C1 Advanced 147, thi trong 12 tháng gần nhất',
      },
      {
        name: 'Chứng minh tài chính',
        note: 'Khoảng AUD 5.000 cho giai đoạn đầu, cộng tiền vé rời Úc hoặc vé đã mua',
      },
      { name: 'Bản dịch tiếng Anh của mọi giấy tờ tiếng Việt', note: 'Nộp kèm bản gốc' },
      { name: 'Lý lịch tư pháp', note: 'Chỉ nộp khi được yêu cầu', required: false },
      {
        name: 'Kết quả khám sức khoẻ',
        note: 'Chỉ làm khi được yêu cầu, tại phòng khám được chỉ định',
        required: false,
      },
    ],
    forms: [
      {
        name: 'Registration – First Work and Holiday Visa (462)',
        where: 'ImmiAccount → New application → Visa pre-application registration',
        url: IMMI_ACCOUNT.url,
        sections: [
          {
            section: 'Quốc gia hộ chiếu',
            guidance: 'Chọn Vietnam. Thông tin hộ chiếu nhập đúng từng ký tự như trên hộ chiếu.',
          },
          {
            section: 'Căn cước công dân',
            guidance:
              'Nhập đúng số căn cước 12 số. Số này phải trùng với số khai trong hồ sơ visa sau này, lệch là không nộp được hồ sơ.',
          },
          { section: 'Email', guidance: 'Phải là email đã xác minh; thư báo trúng gửi về đây.' },
          {
            section: 'Cam kết (declarations)',
            guidance: 'Đọc và đồng ý toàn bộ các cam kết thì mới gửi được.',
          },
          {
            section: 'Thanh toán',
            guidance: 'Trả AUD 25 để chuyển trạng thái từ "draft" sang "received".',
          },
        ],
      },
      {
        name: 'Hồ sơ visa Work and Holiday (subclass 462)',
        where: 'ImmiAccount, mở từ đường dẫn trong thư "Notification of selection"',
        url: IMMI_ACCOUNT.url,
        sections: [
          {
            section: 'Thông tin nhân thân',
            guidance:
              'Khai đúng như hộ chiếu. Nếu từng đổi tên, khai tên cũ và nộp giấy tờ chứng minh.',
          },
          {
            section: 'Nơi ở hiện tại',
            guidance:
              'Khai đúng nơi bạn đang ở. Bạn phải ở ngoài nước Úc khi nộp và khi có quyết định.',
          },
          {
            section: 'Người đi cùng',
            guidance:
              'Visa này nộp một mình, không kèm người thân và không được có con phụ thuộc đi cùng.',
          },
          {
            section: 'Đính kèm giấy tờ',
            guidance:
              'Tải từng loại giấy tờ vào đúng mục; căn cước hai mặt bắt buộc ở mục National Identity Document.',
          },
          {
            section: 'Trình tự 16 trang của form (theo hướng dẫn của Bankervn)',
            guidance:
              'Terms and Conditions → Application context → Applicant (thêm thông tin căn cước) → Critical data confirmation → Contact details → Authorised recipient → Education → Employment → Language → Health declarations → Character declarations → Work and Holiday declarations → Declarations → trang rà soát. Nút Save lưu nháp để điền tiếp sau, Print in ra để dò lại trước khi nộp.',
          },
          {
            section: 'Người hỗ trợ hồ sơ',
            guidance:
              'Nếu nhờ người tư vấn di trú thì họ phải là registered migration agent hoặc luật sư, khai bằng Form 956; người chỉ nhận thư thay bạn khai bằng Form 956A.',
          },
        ],
      },
    ],
    sources: [
      { label: 'Home Affairs: First Work and Holiday visa (462)', url: AU_462_URL },
      { label: 'Home Affairs: quy trình bốc thăm visa 462', url: AU_BALLOT_URL },
      {
        label:
          'Bankervn: hướng dẫn điền đơn visa 462 từng trang (trang tham khảo, không chính thức)',
        url: 'https://bankervn.com/dien-don-visa-work-and-holiday-462/',
      },
    ],
    reviewedAt: REVIEWED_AT,
  },

  'AU:Subclass 482 - Skills in Demand': {
    fee: 'Từ AUD 4.015 cho đương đơn chính (diện Core Skills)',
    processingTime: 'Tra bằng công cụ "visa processing time guide" của Home Affairs',
    steps: [
      {
        title: 'Có chủ lao động Úc bảo lãnh và đề cử vị trí',
        detail:
          'Visa này bắt buộc có doanh nghiệp Úc là nhà bảo lãnh được phê duyệt và nộp hồ sơ đề cử (nomination) cho đúng vị trí của bạn. Hãy xin doanh nghiệp số Transaction Reference Number (TRN) của hồ sơ đề cử: bạn cần số này khi nộp visa.',
        tips: [
          'Trả tiền để "mua suất bảo lãnh" là vi phạm pháp luật Úc.',
          'Kiểm tra nghề của bạn có nằm trong danh sách nghề của diện Core Skills hay không.',
        ],
        link: { label: 'Trang visa 482 (Core Skills stream)', url: AU_482_URL },
      },
      {
        title: 'Kiểm tra hộ chiếu, thẩm định tay nghề và tiếng Anh',
        detail:
          'Một số nghề bắt buộc có skills assessment (hoặc bằng chứng đã đăng ký thẩm định) tại thời điểm nộp. Đặt lịch thi tiếng Anh nếu chưa có kết quả còn hạn, và gia hạn hộ chiếu trước khi nộp nếu sắp hết hạn.',
        tips: ['Thiếu skills assessment bắt buộc thì hồ sơ không được xử lý.'],
      },
      {
        title: 'Gom giấy tờ',
        detail:
          'Chuẩn bị giấy tờ nhân thân, bằng cấp, giấy phép hành nghề (nếu nghề yêu cầu tại bang sẽ làm việc), thư xác nhận kinh nghiệm, CV, kết quả tiếng Anh và giấy tờ lý lịch. Dịch sang tiếng Anh mọi giấy tờ tiếng Việt.',
        tips: [
          'Không chứng minh được nhân thân có thể bị từ chối và bị cấm xin visa trong 10 năm.',
        ],
      },
      {
        title: 'Nộp hồ sơ visa trong ImmiAccount',
        detail:
          'Đăng nhập ImmiAccount, điền form visa Skills in Demand, nhập TRN của hồ sơ đề cử, đính kèm giấy tờ, trả phí và lưu Transaction Reference Number của chính hồ sơ visa.',
        cost: 'Từ AUD 4.015, mỗi người phụ thuộc đi kèm tính phí riêng',
        link: IMMI_ACCOUNT,
      },
      {
        title: 'Sau khi nộp',
        detail:
          'Home Affairs có thể yêu cầu khám sức khoẻ, sinh trắc học (vân tay và ảnh) hoặc bổ sung giấy tờ, nhưng cũng có thể ra quyết định ngay trên những gì đã nộp, nên hãy nộp đủ từ đầu.',
        tips: ['Chưa sắp xếp chuyến đi khi chưa có visa bằng văn bản.'],
      },
      {
        title: 'Nhận kết quả',
        detail:
          'Kết quả gửi bằng văn bản, nêu số visa, ngày hiệu lực và điều kiện. Bạn chỉ được làm đúng nghề và cho đúng chủ lao động đã đề cử.',
      },
    ],
    documents: [
      {
        name: 'Hộ chiếu còn hạn',
        note: 'Trang có ảnh, thông tin cá nhân, ngày cấp và ngày hết hạn',
      },
      { name: 'TRN của hồ sơ đề cử', note: 'Do chủ lao động cung cấp' },
      { name: 'Bằng cấp chuyên môn và học vấn' },
      {
        name: 'Thư xác nhận kinh nghiệm làm việc và CV',
        note: 'Ít nhất 1 năm kinh nghiệm đúng nghề được đề cử',
      },
      { name: 'Kết quả tiếng Anh', note: 'Ví dụ IELTS 5.0, không kỹ năng nào dưới 4.5' },
      { name: 'Skills assessment', note: 'Bắt buộc với một số nghề', required: false },
      {
        name: 'Giấy phép hoặc đăng ký hành nghề tại Úc',
        note: 'Nếu nghề yêu cầu',
        required: false,
      },
      {
        name: 'Lý lịch tư pháp và khám sức khoẻ',
        note: 'Theo yêu cầu của Home Affairs',
        required: false,
      },
    ],
    forms: [
      {
        name: 'Hồ sơ visa Skills in Demand (subclass 482)',
        where: 'ImmiAccount',
        url: IMMI_ACCOUNT.url,
        sections: [
          { section: 'Nomination', guidance: 'Nhập TRN của hồ sơ đề cử mà chủ lao động đã nộp.' },
          {
            section: 'Thông tin nhân thân',
            guidance: 'Khai đúng như hộ chiếu; khai mọi tên đã từng dùng.',
          },
          {
            section: 'Nghề nghiệp và kinh nghiệm',
            guidance:
              'Khai đúng nghề được đề cử và quá trình làm việc khớp với thư xác nhận kinh nghiệm.',
          },
          {
            section: 'Người phụ thuộc',
            guidance: 'Mỗi người đi kèm cần giấy tờ và phí riêng trong cùng hồ sơ.',
          },
        ],
      },
    ],
    sources: [
      { label: 'Home Affairs: Skills in Demand visa (482), Core Skills stream', url: AU_482_URL },
    ],
    reviewedAt: REVIEWED_AT,
  },

  'NZ:Vietnam Working Holiday Visa': {
    fee: 'Từ NZD 770',
    processingTime: '80% hồ sơ được xử lý trong 3 tuần',
    steps: [
      {
        title: 'Tạo tài khoản Immigration New Zealand trước ngày mở',
        detail:
          'Hồ sơ chỉ nộp trực tuyến và bằng tiếng Anh. Suất của năm 2026 đã đóng; suất mới mở mỗi năm một lần và hết rất nhanh, nên hãy tạo tài khoản và đăng nhập thử trước ngày mở.',
        tips: [
          'Mỗi người chỉ được cấp visa này một lần trong đời, kể cả khi được cấp mà không dùng.',
          'Theo báo chí, đợt 2026 mở lúc 10:00 ngày 03/11 giờ New Zealand (04:00 sáng giờ Việt Nam) với 200 suất: hãy đổi giờ mở cổng sang giờ Việt Nam trước.',
        ],
        link: { label: 'Trang Vietnam Working Holiday Visa', url: NZ_WHV_URL },
      },
      {
        title: 'Gom giấy tờ',
        detail:
          'Khi nộp bạn chỉ cần thông tin hộ chiếu, nhưng sau đó Immigration NZ sẽ yêu cầu: bằng đại học (chương trình ít nhất 3 năm toàn thời gian), kết quả tiếng Anh, bằng chứng có NZD 4.200, bảo hiểm y tế cho cả thời gian lưu trú, và vé rời New Zealand hoặc tiền đủ mua vé.',
        tips: [
          'Hộ chiếu phải còn hạn ít nhất 3 tháng sau ngày visa hết hạn.',
          'Kết quả tiếng Anh không quá 2 năm.',
          'Tiền mua vé về phải nằm ngoài khoản NZD 4.200.',
        ],
      },
      {
        title: 'Nộp hồ sơ trực tuyến và trả phí',
        detail:
          'Đăng nhập, điền form, trả lời các câu hỏi về sức khoẻ và nhân thân, tải giấy tờ lên rồi thanh toán.',
        cost: 'Từ NZD 770',
        tips: [
          'Nhập thông tin nhân thân đúng từng ký tự như hộ chiếu: sai tên hoặc ngày hết hạn có thể bị chậm, bị từ chối hoặc bị từ chối nhập cảnh.',
        ],
      },
      {
        title: 'Bổ sung khám sức khoẻ và lý lịch tư pháp nếu được yêu cầu',
        detail:
          'Tuỳ câu trả lời trong form, bạn có thể được yêu cầu chụp X-quang ngực, khám sức khoẻ hoặc nộp lý lịch tư pháp.',
        tips: [
          'X-quang và giấy khám sức khoẻ phải dưới 3 tháng khi nộp.',
          'Lý lịch tư pháp phải dưới 6 tháng, kèm bản dịch tiếng Anh có chứng thực.',
        ],
      },
      {
        title: 'Theo dõi hồ sơ và nhận eVisa',
        detail:
          'Xem trạng thái trong tài khoản. Khi có quyết định, Immigration NZ gửi email kèm eVisa.',
        duration: '80% trong 3 tuần',
      },
      {
        title: 'Nhập cảnh',
        detail:
          'Bạn phải đến New Zealand trong vòng 12 tháng kể từ ngày cấp visa; visa không hoãn hay huỷ để xin lại được. Trước chuyến bay, khai New Zealand Traveller Declaration (NZTD), sớm nhất 24 giờ trước khi khởi hành.',
        tips: [
          'Được làm cho một chủ lao động tối đa 3 tháng và học tối đa 6 tháng; không được nhận việc dài hạn.',
        ],
      },
    ],
    documents: [
      { name: 'Hộ chiếu Việt Nam', note: 'Còn hạn ít nhất 3 tháng sau ngày visa hết hạn' },
      { name: 'Bằng đại học', note: 'Chương trình ít nhất 3 năm học toàn thời gian' },
      { name: 'Kết quả tiếng Anh được chấp nhận', note: 'Không quá 2 năm' },
      {
        name: 'Chứng minh tài chính NZD 4.200',
        note: 'Sao kê ngân hàng, sao kê thẻ tín dụng hoặc hối phiếu ngân hàng',
      },
      {
        name: 'Bảo hiểm y tế toàn diện',
        note: 'Cho toàn bộ thời gian lưu trú, có chi trả nằm viện',
      },
      { name: 'Vé rời New Zealand hoặc tiền đủ mua vé' },
      {
        name: 'X-quang ngực hoặc giấy khám sức khoẻ',
        note: 'Chỉ khi được yêu cầu',
        required: false,
      },
      { name: 'Lý lịch tư pháp', note: 'Chỉ khi được yêu cầu', required: false },
    ],
    forms: [
      {
        name: 'Đơn Vietnam Working Holiday Visa',
        where: 'Tài khoản trực tuyến của Immigration New Zealand',
        url: NZ_WHV_URL,
        sections: [
          {
            section: 'Thông tin nhân thân',
            guidance: 'Khai đúng như hộ chiếu, kể cả ngày cấp và ngày hết hạn.',
          },
          {
            section: 'Sức khoẻ',
            guidance:
              'Trả lời trung thực: câu trả lời quyết định bạn có phải chụp X-quang hay khám sức khoẻ không.',
          },
          {
            section: 'Nhân thân (character)',
            guidance:
              'Khai mọi tiền án. Câu trả lời quyết định bạn có phải nộp lý lịch tư pháp không.',
          },
          { section: 'Thanh toán', guidance: 'Hồ sơ chỉ được ghi nhận sau khi trả phí xong.' },
        ],
      },
    ],
    sources: [
      { label: 'Immigration New Zealand: Vietnam Working Holiday Visa', url: NZ_WHV_URL },
      {
        label:
          'Vietnam Business Insider: lịch mở 200 suất năm 2026 (trang tham khảo, không chính thức)',
        url: 'https://www.vietnambusinessinsider.vn/new-zealand-mo-200-suat-working-holiday-visa-cho-nguoi-viet-tu-03112026-co-hoi-trai-nghiem-thi-truong-lao-dong-quoc-te-a56600.html',
      },
    ],
    reviewedAt: REVIEWED_AT,
  },

  'NZ:Post Study Work Visa': {
    fee: 'Từ NZD 1.670',
    processingTime: '80% hồ sơ được xử lý trong 3 tuần',
    steps: [
      {
        title: 'Hoàn thành một bằng cấp đủ điều kiện tại New Zealand',
        detail:
          'Bằng phải thuộc khung NZQCF và bạn đã học đủ thời gian yêu cầu tại New Zealand (với bậc cử nhân trở lên: ít nhất 30 tuần toàn thời gian). Chỉ nộp khi đã chính thức hoàn thành; nghiên cứu sinh tiến sĩ được nộp sau khi đã nộp luận án.',
        tips: [
          'Thời hạn visa tuỳ bằng cấp: thạc sĩ và tiến sĩ tối đa 3 năm, cử nhân bằng thời gian đã học tại New Zealand.',
          'Mỗi người chỉ được cấp visa này một lần.',
        ],
        link: { label: 'Trang Post Study Work Visa', url: NZ_PSW_URL },
      },
      {
        title: 'Canh hạn nộp',
        detail:
          'Phần lớn sinh viên phải nộp trong vòng 3 tháng kể từ ngày visa du học hết hạn; một số trường hợp được 6 hoặc 12 tháng tuỳ chương trình và loại visa du học.',
        duration: 'Thường là 3 tháng sau khi visa du học hết hạn',
      },
      {
        title: 'Gom giấy tờ',
        detail:
          'Chuẩn bị hộ chiếu, bằng chứng đã hoàn thành bằng cấp do trường cấp và bằng chứng có ít nhất NZD 5.000 để tự trang trải.',
      },
      {
        title: 'Nộp hồ sơ trực tuyến và trả phí',
        detail: 'Đăng nhập tài khoản Immigration NZ, điền form, tải giấy tờ lên và thanh toán.',
        cost: 'Từ NZD 1.670',
        tips: [
          'Nếu visa hiện tại hết hạn trong lúc chờ, thường bạn sẽ được cấp Interim Visa để ở lại hợp pháp.',
        ],
      },
      {
        title: 'Chờ quyết định và nhận eVisa',
        detail: 'Theo dõi trạng thái trong tài khoản. Quyết định được gửi qua email kèm eVisa.',
        duration: '80% trong 3 tuần',
      },
    ],
    documents: [
      { name: 'Hộ chiếu còn hạn' },
      { name: 'Bằng chứng đã hoàn thành bằng cấp', note: 'Do cơ sở đào tạo tại New Zealand cấp' },
      { name: 'Chứng minh tài chính NZD 5.000' },
      { name: 'Khám sức khoẻ hoặc lý lịch tư pháp', note: 'Chỉ khi được yêu cầu', required: false },
    ],
    forms: [
      {
        name: 'Đơn Post Study Work Visa',
        where: 'Tài khoản trực tuyến của Immigration New Zealand',
        url: NZ_PSW_URL,
        sections: [
          { section: 'Thông tin nhân thân', guidance: 'Khai đúng như hộ chiếu.' },
          {
            section: 'Quá trình học',
            guidance:
              'Khai đúng bằng cấp và thời gian học thực tế; nếu khác thư mời nhập học, Immigration NZ có thể hỏi thêm.',
          },
        ],
      },
    ],
    sources: [{ label: 'Immigration New Zealand: Post Study Work Visa', url: NZ_PSW_URL }],
    reviewedAt: REVIEWED_AT,
  },

  'DE:Chancenkarte - Opportunity Card': {
    processingTime: 'Tuỳ cơ quan đại diện Đức, xem khi nộp trên Cổng dịch vụ lãnh sự',
    steps: [
      {
        title: 'Kiểm tra điều kiện cơ bản và tự tính điểm',
        detail:
          'Bạn cần bằng đại học hoặc bằng nghề từ 2 năm được nhà nước nơi cấp công nhận, tiếng Đức từ A1 hoặc tiếng Anh từ B2, và đủ tài chính. Nếu bằng chưa được công nhận hoàn toàn tại Đức, bạn phải đạt ít nhất 6 điểm. Cổng dịch vụ lãnh sự có công cụ tính điểm.',
        tips: [
          'Điểm: công nhận một phần bằng cấp 4; kinh nghiệm 2-3; ngôn ngữ 1-4; tuổi đến 35 được 2, từ 35 đến 40 được 1; nghề thiếu hụt 1; từng ở Đức hợp pháp 6 tháng 1; nộp cùng vợ/chồng 1.',
        ],
        link: { label: 'Cổng dịch vụ lãnh sự: Chancenkarte', url: DE_PORTAL_URL },
      },
      {
        title: 'Xin thẩm định bằng cấp (ZAB)',
        detail:
          'Xin Thông báo thẩm định văn bằng của ZAB (Zentralstelle für das Auslandsbildungswesen) để chứng minh bằng của bạn được nhà nước công nhận. Bằng nghề do Phòng Thương mại Đức ở nước ngoài (AHK) cấp thì nộp xác nhận của BiBB thay cho ZAB.',
        cost: 'Khoảng 208 EUR cho bằng đại học (theo các trang hướng dẫn, kiểm tra lại tại ZAB)',
        duration: 'Khoảng 3 tháng (theo các trang hướng dẫn)',
        tips: [
          'Làm bước này sớm nhất vì bạn không kiểm soát được thời gian chờ.',
          'Tra trường và bằng của bạn trên cơ sở dữ liệu anabin trước: nếu chưa có thì mới cần xin thẩm định tại ZAB.',
        ],
      },
      {
        title: 'Chuẩn bị chứng minh tài chính',
        detail:
          'Chọn một trong hai: tài khoản phong toả đủ để rút 1.091 EUR mỗi tháng cho cả thời gian lưu trú (12 tháng là 13.092 EUR), hoặc Giấy cam kết bảo lãnh (Verpflichtungserklärung) của người bảo lãnh ở Đức.',
        tips: [
          'Giấy bảo lãnh phải làm tại Sở Ngoại kiều nơi người bảo lãnh cư trú, ghi rõ mục đích "tìm việc làm" và có dòng xác nhận "Bonität nachgewiesen".',
          'Hợp đồng làm thêm tại Đức ghi rõ số giờ và thu nhập cũng được tính.',
        ],
      },
      {
        title: 'Thi chứng chỉ ngôn ngữ và mua bảo hiểm y tế',
        detail:
          'Chứng chỉ tiếng Đức được chấp nhận: Goethe, telc, ÖSD, TestDaF, ECL; tiếng Anh: IELTS hoặc TOEFL. Mua bảo hiểm y tế tư nhân có hiệu lực từ ngày nhập cảnh, trong toàn khối Schengen, mức tối thiểu 30.000 EUR, cho toàn bộ thời hạn Chancenkarte.',
        tips: [
          'Chứng chỉ ngôn ngữ không được quá 12 tháng tại ngày nộp.',
          'Nếu thi theo từng module thì mọi module phải thi tại cùng một đơn vị tổ chức.',
        ],
      },
      {
        title: 'Điền đơn và nộp hồ sơ',
        detail:
          'Nộp trực tuyến trên Cổng dịch vụ lãnh sự của Bộ Ngoại giao Đức, hoặc điền tờ khai visa quốc gia VIDEX rồi nộp trực tiếp. Tại Việt Nam bạn phải có mặt trực tiếp, mang bản gốc kèm một bản sao của từng giấy tờ, xếp theo đúng thứ tự trong bản hướng dẫn.',
        tips: [
          'Giấy tờ không phải tiếng Đức hoặc tiếng Anh cần kèm bản dịch tiếng Đức.',
          'Dán một ảnh vào tờ khai, ảnh còn lại để rời.',
          'Đánh dấu vào bản hướng dẫn (Merkblatt) những giấy tờ đã nộp và ký ở trang cuối.',
        ],
        link: {
          label: 'Bản hướng dẫn hồ sơ Chancenkarte tại Việt Nam (PDF)',
          url: DE_CHECKLIST_URL,
        },
      },
      {
        title: 'Nhận visa và sang Đức tìm việc',
        detail:
          'Chancenkarte được cấp tối đa 1 năm. Trong thời gian này bạn được làm thêm tối đa 20 giờ mỗi tuần và làm thử việc mỗi lần tối đa 2 tuần. Khi có hợp đồng lao động đúng chuyên môn, xin đổi sang giấy phép cư trú lao động tại Sở Ngoại kiều địa phương.',
        tips: ['Đây là giấy phép tìm việc, không kèm việc làm: hãy dự trù đủ chi phí cho cả năm.'],
      },
    ],
    documents: [
      { name: 'Tờ khai visa quốc gia VIDEX', note: 'Điền đầy đủ và ký tên' },
      { name: 'Hai ảnh sinh trắc học 45 x 35 mm' },
      { name: 'Hộ chiếu còn hạn' },
      {
        name: 'Lý lịch (CV) theo trình tự thời gian, không ngắt quãng',
        note: 'Nêu rõ quá trình học và làm việc',
      },
      {
        name: 'Thư trình bày động cơ tự viết',
        note: 'Lĩnh vực và vị trí muốn ứng tuyển, nơi dự định ở tại Đức, chỗ ở và chi phí sinh hoạt',
      },
      {
        name: 'Bằng đại học hoặc bằng nghề',
        note: 'Thể hiện nơi học, ngành học và thời gian đào tạo',
      },
      {
        name: 'Thông báo thẩm định văn bằng của ZAB',
        note: 'Hoặc xác nhận của BiBB nếu bằng do AHK cấp',
      },
      {
        name: 'Chứng minh tài chính',
        note: 'Tài khoản phong toả 1.091 EUR mỗi tháng, hoặc Giấy cam kết bảo lãnh có dòng "Bonität nachgewiesen"',
      },
      {
        name: 'Bảo hiểm y tế tư nhân',
        note: 'Toàn khối Schengen, tối thiểu 30.000 EUR, đủ thời hạn Chancenkarte',
      },
      {
        name: 'Chứng chỉ ngôn ngữ',
        note: 'Không quá 12 tháng; tiếng Đức từ A1 hoặc tiếng Anh từ B2',
      },
      { name: 'Xác nhận kinh nghiệm làm việc', note: 'Để được cộng điểm', required: false },
      {
        name: 'Thông báo công nhận một phần bằng cấp',
        note: 'Để được cộng 4 điểm',
        required: false,
      },
    ],
    forms: [
      {
        name: 'Đơn xin Chancenkarte trực tuyến',
        where: 'Cổng dịch vụ lãnh sự của Bộ Ngoại giao Đức (digital.diplo.de)',
        url: DE_PORTAL_URL,
        sections: [
          {
            section: 'Quốc gia cư trú',
            guidance:
              'Chọn Vietnam để biết cơ quan đại diện nào xử lý và có qua đơn vị dịch vụ hay không.',
          },
          {
            section: 'Điều kiện cơ bản',
            guidance:
              'Xác nhận bạn có bằng cấp được công nhận tại nước cấp, trình độ ngôn ngữ và tài chính.',
          },
          {
            section: 'Tính điểm',
            guidance:
              'Chỉ khai những mục bạn có giấy tờ chứng minh: mọi điểm đều phải kèm chứng chỉ hoặc xác nhận.',
          },
        ],
      },
      {
        name: 'Tờ khai visa quốc gia VIDEX',
        where:
          'Điền trực tuyến, in ra, ký và nộp trực tiếp tại cơ quan đại diện Đức hoặc đơn vị tiếp nhận hồ sơ',
        url: 'https://videx-national.diplo.de',
        sections: [
          { section: 'Thông tin cá nhân', guidance: 'Khai đúng như hộ chiếu.' },
          {
            section: 'Mục đích lưu trú',
            guidance:
              'Chọn tìm việc làm (Arbeitsplatzsuche), khớp với mục đích ghi trên giấy bảo lãnh nếu có.',
          },
          {
            section: 'Chỗ ở và tài chính tại Đức',
            guidance: 'Khai khớp với thư trình bày động cơ và giấy tờ tài chính.',
          },
        ],
      },
    ],
    sources: [
      { label: 'Bộ Ngoại giao Đức: nộp Chancenkarte trực tuyến', url: DE_PORTAL_URL },
      { label: 'Bản hướng dẫn hồ sơ Chancenkarte tại Việt Nam (PDF)', url: DE_CHECKLIST_URL },
      {
        label: 'Đại sứ quán Đức tại Việt Nam: thị thực tìm việc theo hệ thống tính điểm',
        url: 'https://vietnam.diplo.de/vn-vi/dichvulanhsu/05-visaeinreise/2660538-2660538',
      },
      {
        label:
          'DeutschLeben: mốc thời gian và chi phí Chancenkarte (trang tham khảo, không chính thức)',
        url: 'https://deutschleben.com/vi/cam-nang/chancenkarte/',
      },
    ],
    reviewedAt: REVIEWED_AT,
  },
}
