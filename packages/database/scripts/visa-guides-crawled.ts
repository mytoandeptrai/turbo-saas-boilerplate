/**
 * Walkthroughs for the pathways the crawler creates (they are not in the
 * seed list). Written in Vietnamese from the official pages in each `sources`.
 * Fees and thresholds are only quoted when the official page states them.
 */

import type { VisaGuideSeed } from './visa-guides'

const REVIEWED_AT = '2026-12-04'

const GB_GRADUATE_URL = 'https://www.gov.uk/graduate-visa'
const GB_SKILLED_URL = 'https://www.gov.uk/skilled-worker-visa'
const CA_PGWP_URL =
  'https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/work/after-graduation'
const CA_EE_URL =
  'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry'
const CA_ACCOUNT_URL =
  'https://www.canada.ca/en/immigration-refugees-citizenship/services/application/account.html'
const CA_FEES_URL = 'https://ircc.canada.ca/english/information/fees/fees.asp'
const CA_TIMES_URL =
  'https://www.canada.ca/en/immigration-refugees-citizenship/services/application/check-processing-times.html'
const DE_BLUE_CARD_URL = 'https://www.make-it-in-germany.com/en/visa-residence/types/eu-blue-card'
const DE_ENTRY_URL = 'https://www.make-it-in-germany.com/en/visa-residence/procedure/entry-process'
const DE_CONSULAR_PORTAL_URL = 'https://digital.diplo.de'
const US_OPT_URL =
  'https://www.uscis.gov/working-in-the-united-states/students-and-exchange-visitors/optional-practical-training-opt-for-f-1-students'
const US_I765_URL = 'https://www.uscis.gov/i-765'
const JP_SSW_SUPPORT_URL = 'https://www.ssw.go.jp/en/about/sswv/'
const JP_SSW_VIETNAM_URL = 'https://www.moj.go.jp/isa/applications/ssw/nyuukokukanri06_00109.html'
const JP_SSW_MOFA_URL = 'https://www.mofa.go.jp/mofaj/ca/fna/ssw/us/overview/'
const JP_GIJINKOKU_URL = 'https://www.moj.go.jp/isa/applications/status/gijinkoku.html'
const JP_JFIND_URL = 'https://www.moj.go.jp/isa/applications/status/designatedactivities51.html'
const JP_VISA_URL = 'https://www.mofa.go.jp/j_info/visit/visa/long/index.html'

const JP_COE_TIP =
  'Giấy tờ bằng tiếng nước ngoài phải kèm bản dịch tiếng Nhật; giấy tờ do Nhật cấp phải trong vòng 3 tháng.'
const JP_VISA_STEP = {
  title: 'Xin visa tại cơ quan đại diện Nhật Bản rồi nhập cảnh',
  detail:
    'Giấy chứng nhận tư cách lưu trú (COE) chưa phải là visa. Sau khi có COE, bạn nộp hồ sơ xin visa tại cơ quan đại diện Nhật Bản ở Việt Nam; tư cách lưu trú được cấp khi nhập cảnh. Công dân Việt Nam thuộc diện phải sàng lọc lao trước khi nhập cảnh theo thông báo của Bộ Ngoại giao Nhật.',
  tips: [
    'Tên trên COE phải khớp với hộ chiếu; nếu khác, thủ tục sẽ kéo dài.',
    'Lệ phí visa và giấy tờ cụ thể do Đại sứ quán hoặc Tổng lãnh sự quán công bố, hãy kiểm tra trước khi nộp.',
  ],
  link: { label: 'Bộ Ngoại giao Nhật: visa lao động và dài hạn', url: JP_VISA_URL },
}

/** Keyed by `${country}:${visaSubclass}`, matching the crawled pathways. */
export const CRAWLED_VISA_GUIDES: Record<string, VisaGuideSeed> = {
  'GB:Graduate visa': {
    fee: 'GBP 937 phí hồ sơ + phụ phí y tế (IHS) thường GBP 1.035 mỗi năm (GBP 1.552,50 cho 18 tháng, GBP 2.070 cho 2 năm, GBP 3.105 cho 3 năm)',
    processingTime: 'Thường có kết quả trong 8 tuần sau khi nộp, xác minh danh tính và nộp giấy tờ',
    steps: [
      {
        title: 'Kiểm tra khoá học và thời điểm được nộp',
        detail:
          'Bạn phải đang ở Anh với visa Student (hoặc Tier 4) còn hạn và đã hoàn thành khoá học đủ điều kiện tại trường là nhà bảo trợ được cấp phép. Bạn cần học tại Anh ít nhất 12 tháng nếu khoá dài hơn 12 tháng, hoặc toàn bộ khoá nếu ngắn hơn.',
        tips: [
          'Chỉ nộp được sau khi trường báo với Bộ Nội vụ Anh rằng bạn đã hoàn thành khoá học; không cần chờ lễ tốt nghiệp hay bằng.',
          'Phải nộp trước khi visa Student hết hạn.',
        ],
        link: {
          label: 'GOV.UK: khoá học đủ điều kiện',
          url: `${GB_GRADUATE_URL}/course-you-studied`,
        },
      },
      {
        title: 'Chuẩn bị giấy tờ',
        detail:
          'Cần hộ chiếu còn hạn và số tham chiếu CAS mà trường đã cấp khi bạn xin visa Student. Nếu trong 12 tháng gần nhất bạn được học bổng hoặc đơn vị tài trợ trả cả học phí lẫn sinh hoạt phí, cần thêm thư đồng ý của đơn vị đó.',
        tips: ['Không tìm thấy số CAS thì hỏi lại trường.'],
        link: {
          label: 'GOV.UK: giấy tờ cần nộp',
          url: `${GB_GRADUATE_URL}/documents-youll-need-to-apply`,
        },
      },
      {
        title: 'Nộp đơn trực tuyến và trả phí',
        detail:
          'Điền đơn Graduate visa trên GOV.UK, trả phí hồ sơ và phụ phí y tế cho toàn bộ thời hạn visa. Vợ/chồng và con nộp hồ sơ riêng.',
        cost: 'GBP 937 + phụ phí y tế',
        tips: [
          'Nếu đã có tài khoản UKVI và eVisa, kiểm tra và cập nhật thông tin cá nhân trước khi nộp.',
        ],
        link: { label: 'GOV.UK: nộp Graduate visa', url: `${GB_GRADUATE_URL}/apply` },
      },
      {
        title: 'Xác minh danh tính',
        detail:
          'Tuỳ loại giấy tờ, bạn quét giấy tờ bằng ứng dụng "UK Immigration: ID Check" và đăng nhập tài khoản UKVI, hoặc đặt lịch lấy sinh trắc tại điểm dịch vụ UKVCAS. Hệ thống sẽ cho biết bạn thuộc trường hợp nào khi nộp đơn.',
        tips: [
          'Nếu phải đến UKVCAS, hồ sơ có thể lâu hơn và họ có thể giữ hộ chiếu trong lúc xử lý.',
        ],
      },
      {
        title: 'Chờ kết quả và nhận eVisa',
        detail:
          'Bạn được ở lại Anh trong lúc chờ. Khi được duyệt, bạn nhận eVisa (hồ sơ cư trú điện tử); thư báo kết quả hướng dẫn cách truy cập qua tài khoản UKVI. Visa có hạn 2 năm nếu nộp đến hết ngày 31/12/2026, 18 tháng nếu nộp từ ngày 1/1/2027, và 3 năm với bằng tiến sĩ.',
        duration: 'Thường 8 tuần',
        tips: [
          'Không rời khỏi Vương quốc Anh, Ireland, quần đảo Channel hoặc đảo Man trước khi có kết quả: hồ sơ sẽ bị rút.',
          'Muốn ở lại sau khi Graduate visa hết hạn, hãy kiểm tra điều kiện chuyển sang loại visa khác, ví dụ Skilled Worker.',
        ],
      },
    ],
    documents: [
      { name: 'Hộ chiếu còn hạn', note: 'Hoặc giấy tờ đi lại thể hiện danh tính và quốc tịch' },
      {
        name: 'Số tham chiếu CAS',
        note: 'Số trường cấp khi bạn xin visa Student hoặc Tier 4',
      },
      {
        name: 'Thư đồng ý của đơn vị cấp học bổng hoặc tài trợ',
        note: 'Chỉ khi họ trả cả học phí và sinh hoạt phí trong 12 tháng gần nhất',
        required: false,
      },
      {
        name: 'Bản dịch có chứng thực',
        note: 'Cho giấy tờ không phải tiếng Anh hoặc tiếng Wales',
        required: false,
      },
    ],
    forms: [
      {
        name: 'Đơn Graduate visa trực tuyến',
        where: 'GOV.UK, chỉ dùng được khi bạn đang ở trong Vương quốc Anh',
        url: `${GB_GRADUATE_URL}/apply`,
        sections: [
          {
            section: 'Danh tính',
            guidance: 'Làm theo hướng dẫn: dùng ứng dụng ID Check hoặc đặt lịch UKVCAS.',
          },
          { section: 'Khoá học', guidance: 'Nhập số CAS của khoá học vừa hoàn thành.' },
          {
            section: 'Thanh toán',
            guidance: 'Trả phí hồ sơ và phụ phí y tế; số tiền chính xác được hiện khi nộp.',
          },
        ],
      },
    ],
    sources: [
      { label: 'GOV.UK: Graduate visa', url: GB_GRADUATE_URL },
      { label: 'GOV.UK: chi phí Graduate visa', url: `${GB_GRADUATE_URL}/how-much-it-costs` },
      {
        label:
          'UKCISA: hướng dẫn Graduate route cho du học sinh (trang tham khảo, không chính thức)',
        url: 'https://www.ukcisa.org.uk/student-advice/working/graduate-route/',
      },
    ],
    reviewedAt: REVIEWED_AT,
  },

  'GB:Skilled Worker visa': {
    fee: 'GBP 819 (đến 3 năm) hoặc GBP 1.618 (trên 3 năm) khi nộp từ ngoài nước Anh; thấp hơn nếu nghề thuộc immigration salary list. Cộng phụ phí y tế thường GBP 1.035 mỗi năm',
    processingTime: 'Thường 3 tuần nếu nộp từ ngoài nước Anh, 8 tuần nếu nộp trong nước Anh',
    steps: [
      {
        title: 'Có lời mời làm việc từ doanh nghiệp được cấp phép bảo trợ',
        detail:
          'Bạn cần lời mời làm việc đã xác nhận từ doanh nghiệp được Bộ Nội vụ Anh chấp thuận. Doanh nghiệp cấp cho bạn "certificate of sponsorship" (CoS), một mã tham chiếu điện tử ghi vị trí, mức lương và ngày bắt đầu.',
        tips: [
          'Xin doanh nghiệp bản sao CoS: trên đó có số giấy phép bảo trợ và mã nghề 4 chữ số bạn cần khai.',
        ],
        link: { label: 'GOV.UK: Skilled Worker visa', url: GB_SKILLED_URL },
      },
      {
        title: 'Kiểm tra nghề và mức lương',
        detail:
          'Công việc phải thuộc danh sách nghề đủ điều kiện. Lương thường phải đạt mức cao hơn giữa GBP 41.700 mỗi năm và "going rate" của nghề đó. Một số trường hợp được áp mức thấp hơn, từ GBP 33.400 mỗi năm; ngành y tế và giáo dục có quy tắc riêng theo thang lương quốc gia.',
        link: { label: 'GOV.UK: công việc và mức lương', url: `${GB_SKILLED_URL}/your-job` },
      },
      {
        title: 'Chứng minh tiếng Anh',
        detail:
          'Người nộp lần đầu cần tiếng Anh trình độ B2 (CEFR) cả bốn kỹ năng. Cách chứng minh: thi Secure English Language Test (SELT) tại đơn vị được chấp thuận, hoặc có bằng đại học dạy bằng tiếng Anh (bằng ngoài Anh cần thẩm định của Ecctis).',
        tips: ['Chỉ bài thi SELT của đơn vị được UKVI chấp thuận mới hợp lệ.'],
        link: {
          label: 'GOV.UK: yêu cầu tiếng Anh',
          url: `${GB_SKILLED_URL}/knowledge-of-english`,
        },
      },
      {
        title: 'Chuẩn bị tài chính và giấy tờ',
        detail:
          'Bạn thường phải có ít nhất GBP 1.270 trong tài khoản để tự trang trải khi mới đến, trừ khi CoS ghi doanh nghiệp bảo đảm chi phí này. Người nộp từ Việt Nam cần kết quả xét nghiệm lao, và lý lịch tư pháp nếu làm trong một số ngành như giáo dục, y tế, chăm sóc xã hội.',
        tips: [
          'Lý lịch tư pháp: dưới 28 tuổi cần của mọi nước đã ở tổng cộng từ 12 tháng kể từ năm 18 tuổi; từ 28 tuổi cần của mọi nước đã ở trong 10 năm gần nhất.',
        ],
        link: {
          label: 'GOV.UK: giấy tờ cần nộp',
          url: `${GB_SKILLED_URL}/documents-you-must-provide`,
        },
      },
      {
        title: 'Nộp đơn trực tuyến và xác minh danh tính',
        detail:
          'Nộp đơn trên GOV.UK sớm nhất 3 tháng trước ngày bắt đầu làm việc ghi trên CoS. Xác minh danh tính bằng ứng dụng "UK Immigration: ID Check" hoặc đặt lịch lấy sinh trắc tại trung tâm tiếp nhận hồ sơ visa.',
        cost: 'Phí hồ sơ + phụ phí y tế cho toàn bộ thời hạn visa',
        tips: [
          'Phần lớn trung tâm có lịch hẹn miễn phí trong 5 ngày làm việc; một số nơi thu GBP 76,50 cho lịch hẹn tiêu chuẩn.',
        ],
        link: {
          label: 'GOV.UK: nộp từ ngoài nước Anh',
          url: `${GB_SKILLED_URL}/apply-from-outside-the-uk`,
        },
      },
      {
        title: 'Nhận kết quả và sang Anh',
        detail:
          'Kết quả được gửi qua email kèm hướng dẫn bước tiếp theo. Visa có thể kéo dài tối đa 5 năm mỗi lần cấp; khi đổi việc hoặc đổi doanh nghiệp bạn phải nộp hồ sơ cập nhật visa.',
        duration: 'Thường 3 tuần (ngoài nước Anh)',
      },
    ],
    documents: [
      { name: 'Số tham chiếu certificate of sponsorship', note: 'Do doanh nghiệp cấp' },
      {
        name: 'Thông tin công việc',
        note: 'Chức danh, lương năm, mã nghề, tên doanh nghiệp và số giấy phép bảo trợ',
      },
      { name: 'Hộ chiếu còn hạn' },
      { name: 'Bằng chứng tiếng Anh B2', note: 'Chứng chỉ SELT hoặc mã tham chiếu Ecctis' },
      {
        name: 'Sao kê ngân hàng tối thiểu GBP 1.270',
        note: 'Không cần nếu CoS ghi doanh nghiệp bảo đảm chi phí',
        required: false,
      },
      { name: 'Kết quả xét nghiệm lao', note: 'Việt Nam thuộc danh sách phải xét nghiệm' },
      {
        name: 'Lý lịch tư pháp',
        note: 'Chỉ với một số ngành khi nộp từ ngoài nước Anh',
        required: false,
      },
      {
        name: 'Chứng nhận ATAS',
        note: 'Khi doanh nghiệp báo công việc nghiên cứu lĩnh vực nhạy cảm cần ATAS',
        required: false,
      },
      {
        name: 'Bản dịch có chứng thực',
        note: 'Cho giấy tờ không phải tiếng Anh hoặc tiếng Wales',
        required: false,
      },
    ],
    forms: [
      {
        name: 'Đơn Skilled Worker visa trực tuyến',
        where: 'GOV.UK',
        url: `${GB_SKILLED_URL}/apply-from-outside-the-uk`,
        sections: [
          {
            section: 'Certificate of sponsorship',
            guidance: 'Nhập đúng số tham chiếu CoS; thông tin việc làm phải khớp với CoS.',
          },
          {
            section: 'Thời hạn visa',
            guidance: 'Phí hồ sơ và phụ phí y tế tính theo thời hạn ghi trên CoS.',
          },
          {
            section: 'Tài chính',
            guidance: 'Khai tiền tiết kiệm hoặc chọn doanh nghiệp bảo đảm nếu CoS có ghi.',
          },
        ],
      },
    ],
    sources: [
      { label: 'GOV.UK: Skilled Worker visa', url: GB_SKILLED_URL },
      { label: 'GOV.UK: chi phí', url: `${GB_SKILLED_URL}/how-much-it-costs` },
      {
        label: 'GOV.UK: các nước phải xét nghiệm lao',
        url: 'https://www.gov.uk/tb-test-visa/countries-where-you-need-a-tb-test-to-enter-the-uk',
      },
    ],
    reviewedAt: REVIEWED_AT,
  },

  'CA:Post-Graduation Work Permit (PGWP)': {
    fee: 'CAD 255 phí giấy phép lao động; CAD 85 phí sinh trắc nếu phải lấy',
    processingTime: 'IRCC không công bố mốc cố định; xem công cụ tra thời gian xử lý của IRCC',
    steps: [
      {
        title: 'Kiểm tra điều kiện chung',
        detail:
          'Bạn phải hoàn thành chương trình dài ít nhất 8 tháng (900 giờ với chương trình ở Quebec) tại trường DLI đủ điều kiện PGWP, học toàn thời gian mỗi kỳ (riêng kỳ cuối được học bán thời gian). Chương trình học từ xa quá 50% không đủ điều kiện.',
        tips: [
          'Chương trình do trường tư dạy thay cho trường công (curriculum licensing) phần lớn không đủ điều kiện.',
        ],
        link: { label: 'IRCC: ai được nộp PGWP', url: `${CA_PGWP_URL}/eligibility.html` },
      },
      {
        title: 'Kiểm tra yêu cầu ngôn ngữ và ngành học',
        detail:
          'Bậc cử nhân, thạc sĩ, tiến sĩ và các chương trình đại học khác cần CLB 7 (tiếng Anh) hoặc NCLC 7 (tiếng Pháp) ở cả bốn kỹ năng; chương trình cao đẳng, polytechnic hoặc ngoài đại học cần CLB 5. Cử nhân, thạc sĩ, tiến sĩ không bị giới hạn ngành; các chương trình khác phải thuộc ngành đủ điều kiện nếu bạn nộp hồ sơ study permit từ ngày 1/11/2024.',
        tips: ['Dùng bảng quy đổi của IRCC để biết điểm thi của bạn tương ứng CLB nào.'],
      },
      {
        title: 'Nộp trong 180 ngày sau khi hoàn thành chương trình',
        detail:
          'Bạn có tối đa 180 ngày kể từ khi trường xác nhận hoàn thành chương trình, và study permit phải còn hạn tại một thời điểm trong 180 ngày đó. Nộp được từ trong hoặc ngoài Canada.',
        duration: 'Trong 180 ngày',
        tips: [
          'Nếu study permit đã hết hạn, bạn có tối đa 90 ngày để nộp PGWP kèm phí khôi phục tư cách sinh viên; quá hạn phải rời Canada.',
          'PGWP không được cấp dài hơn hạn hộ chiếu: gia hạn hộ chiếu trước khi nộp.',
        ],
        link: { label: 'IRCC: cách nộp PGWP', url: `${CA_PGWP_URL}/apply.html` },
      },
      {
        title: 'Nộp trực tuyến qua tài khoản IRCC',
        detail:
          'Đăng nhập IRCC secure account, chọn "I do not have a Personal Reference Code" rồi "Visitor visa, study and/or work permit" và trả lời bảng câu hỏi. Hệ thống tạo danh sách giấy tờ riêng cho bạn để tải lên và trả phí.',
        cost: 'CAD 255',
        tips: [
          'Đọc hướng dẫn 5580 nếu nộp trong Canada, 5487 nếu nộp từ ngoài Canada.',
          'Đang ở Canada thì khai địa chỉ Canada.',
        ],
        link: { label: 'IRCC secure account', url: CA_ACCOUNT_URL },
      },
      {
        title: 'Lấy sinh trắc nếu được yêu cầu và chờ kết quả',
        detail:
          'Nếu chưa lấy sinh trắc trong 10 năm gần nhất, IRCC gửi thư yêu cầu và bạn có 30 ngày để hoàn thành. Thời hạn PGWP: thạc sĩ được 3 năm; chương trình khác từ 8 tháng đến dưới 2 năm được tối đa bằng độ dài chương trình; từ 2 năm trở lên được 3 năm.',
        cost: 'CAD 85 (sinh trắc)',
        link: { label: 'IRCC: tra thời gian xử lý', url: CA_TIMES_URL },
      },
    ],
    documents: [
      {
        name: 'Xác nhận hoàn thành chương trình',
        note: 'Thư chính thức của trường, bảng điểm hoặc bằng',
      },
      {
        name: 'Kết quả thi ngôn ngữ',
        note: 'CLB/NCLC 7 hoặc 5 tuỳ chương trình, cả bốn kỹ năng',
      },
      { name: 'Hộ chiếu còn hạn đủ cho cả thời hạn PGWP' },
      {
        name: 'Biên lai phí khôi phục tư cách sinh viên',
        note: 'Chỉ khi study permit đã hết hạn',
        required: false,
      },
      {
        name: 'Thư của trường ghi độ dài và mã chương trình',
        note: 'Với một số trường ở Quebec',
        required: false,
      },
    ],
    forms: [
      {
        name: 'Hồ sơ giấy phép lao động trực tuyến',
        where: 'IRCC secure account',
        url: CA_ACCOUNT_URL,
        sections: [
          {
            section: 'Bảng câu hỏi',
            guidance: 'Chọn work permit; câu trả lời quyết định danh sách giấy tờ phải tải lên.',
          },
          {
            section: 'Danh sách giấy tờ',
            guidance:
              'Tải kết quả thi ngôn ngữ và bằng chứng ngành học theo hướng dẫn riêng trên trang nộp hồ sơ.',
          },
        ],
      },
    ],
    sources: [
      { label: 'IRCC: giới thiệu PGWP', url: `${CA_PGWP_URL}/about.html` },
      { label: 'IRCC: điều kiện PGWP', url: `${CA_PGWP_URL}/eligibility.html` },
      { label: 'IRCC: cách nộp PGWP', url: `${CA_PGWP_URL}/apply.html` },
    ],
    reviewedAt: REVIEWED_AT,
  },

  'CA:Express Entry - Federal Skilled Worker': {
    fee: 'Xem bảng phí thường trú của IRCC (trang chương trình không ghi số tiền)',
    processingTime: 'Xem công cụ tra thời gian xử lý của IRCC; thư mời nộp hồ sơ có hạn 60 ngày',
    steps: [
      {
        title: 'Xác định mã nghề NOC và kinh nghiệm',
        detail:
          'Kinh nghiệm phải thuộc nhóm TEER 0, 1, 2 hoặc 3, là công việc được trả lương, liên tục ít nhất 1 năm (1.560 giờ, tính 30 giờ mỗi tuần) trong 10 năm gần nhất và cùng mã NOC với nghề chính bạn khai.',
        tips: [
          'Làm bán thời gian vẫn tính nếu cộng đủ 1.560 giờ; giờ làm vượt 30 giờ mỗi tuần không được tính.',
          'Tình nguyện và thực tập không lương không được tính.',
        ],
        link: {
          label: 'IRCC: Federal Skilled Worker Program',
          url: `${CA_EE_URL}/who-can-apply/federal-skilled-workers.html`,
        },
      },
      {
        title: 'Thi ngôn ngữ và thẩm định bằng cấp (ECA)',
        detail:
          'Cần tối thiểu CLB 7 ở cả bốn kỹ năng. Bài thi tiếng Anh được chấp nhận: IELTS General Training, CELPIP-General, PTE Core. Bằng cấp ngoài Canada phải có báo cáo Educational Credential Assessment cho mục đích nhập cư.',
        tips: [
          'Kết quả thi phải chưa quá 2 năm khi tạo hồ sơ và khi nộp hồ sơ thường trú.',
          'IELTS Academic và IELTS One Skill Retake không được chấp nhận.',
        ],
        link: {
          label: 'IRCC: kết quả thi ngôn ngữ',
          url: `${CA_EE_URL}/documents/language-test.html`,
        },
      },
      {
        title: 'Tự chấm 67 trên 100 điểm chọn lọc',
        detail:
          'Sau khi đạt điều kiện tối thiểu, IRCC chấm 6 yếu tố (ngôn ngữ, học vấn, kinh nghiệm, tuổi, việc làm tại Canada, khả năng thích nghi) trên thang 100. Đạt từ 67 điểm mới được vào nhóm ứng viên. Đây không phải điểm CRS dùng để xếp hạng trong nhóm.',
      },
      {
        title: 'Chuẩn bị chứng minh tài chính',
        detail:
          'Mức tối thiểu theo số người trong gia đình: 1 người CAD 15.263, 2 người CAD 19.001, 3 người CAD 23.360, 4 người CAD 28.362. Cần thư chính thức của ngân hàng ghi số tài khoản, ngày mở, số dư hiện tại, số dư trung bình 6 tháng và các khoản nợ.',
        tips: [
          'Không cần chứng minh nếu bạn đang được phép làm việc tại Canada và có lời mời làm việc hợp lệ.',
          'IRCC cập nhật bảng này định kỳ: kiểm tra lại trước khi nộp.',
        ],
        link: {
          label: 'IRCC: chứng minh tài chính',
          url: `${CA_EE_URL}/documents/proof-funds.html`,
        },
      },
      {
        title: 'Tạo hồ sơ Express Entry',
        detail:
          'Trả lời bảng câu hỏi bằng công cụ Come to Canada hoặc trong IRCC secure account (chọn "Express Entry"), rồi nộp hồ sơ vào nhóm ứng viên. Hồ sơ có hiệu lực 12 tháng; nếu không được mời trong thời gian đó, hồ sơ tự hết hạn.',
        duration: 'Hồ sơ có hiệu lực 12 tháng',
        link: { label: 'IRCC secure account', url: CA_ACCOUNT_URL },
      },
      {
        title: 'Nhận thư mời và nộp hồ sơ thường trú trong 60 ngày',
        detail:
          'Khi được mời (Invitation to Apply), bạn có đúng 60 ngày để nộp hồ sơ đầy đủ: lý lịch tư pháp, khám sức khoẻ, chứng minh tài chính, xác nhận kinh nghiệm. Phải khai mọi thành viên gia đình, kể cả người không đi cùng.',
        duration: '60 ngày kể từ thư mời',
        tips: [
          'Nên xin lý lịch tư pháp và thư xác nhận công việc từ trước khi được mời để kịp hạn 60 ngày.',
          'Không nộp trong 60 ngày và không từ chối thư mời thì hồ sơ bị loại khỏi nhóm.',
        ],
        link: {
          label: 'IRCC: nộp hồ sơ thường trú',
          url: `${CA_EE_URL}/apply-permanent-residence.html`,
        },
      },
    ],
    documents: [
      { name: 'Hộ chiếu còn hạn', note: 'Nên gia hạn nếu còn dưới 6 tháng' },
      { name: 'Kết quả thi ngôn ngữ', note: 'Tối thiểu CLB 7, chưa quá 2 năm' },
      { name: 'Báo cáo thẩm định bằng cấp (ECA)', note: 'Cho bằng ngoài Canada' },
      {
        name: 'Thư xác nhận kinh nghiệm làm việc',
        note: 'Từ doanh nghiệp, thể hiện nhiệm vụ khớp mã NOC',
      },
      { name: 'Chứng minh tài chính', note: 'Thư ngân hàng theo mẫu nội dung IRCC yêu cầu' },
      { name: 'Lý lịch tư pháp' },
      { name: 'Kết quả khám sức khoẻ', note: 'Cho bạn và mọi thành viên gia đình' },
      { name: 'Lời mời làm việc bằng văn bản tại Canada', required: false },
    ],
    forms: [
      {
        name: 'Hồ sơ Express Entry',
        where: 'IRCC secure account',
        url: CA_ACCOUNT_URL,
        sections: [
          {
            section: 'Nghề chính',
            guidance:
              'Chọn mã NOC sát nhất với công việc thực tế để tránh bị xét sai chương trình.',
          },
          {
            section: 'Ngôn ngữ và học vấn',
            guidance: 'Nhập đúng số báo cáo ECA và điểm từng kỹ năng trên phiếu điểm.',
          },
          {
            section: 'Tài chính',
            guidance: 'Khai số tiền bạn có thể chứng minh bằng thư ngân hàng.',
          },
        ],
      },
    ],
    sources: [
      {
        label: 'IRCC: Federal Skilled Worker Program',
        url: `${CA_EE_URL}/who-can-apply/federal-skilled-workers.html`,
      },
      { label: 'IRCC: ai được nộp Express Entry', url: `${CA_EE_URL}/works.html` },
      { label: 'IRCC: giấy tờ Express Entry', url: `${CA_EE_URL}/documents.html` },
      { label: 'IRCC: bảng phí', url: CA_FEES_URL },
      { label: 'IRCC: tra thời gian xử lý', url: CA_TIMES_URL },
    ],
    reviewedAt: REVIEWED_AT,
  },

  'DE:EU Blue Card': {
    fee: 'EUR 75 phí visa nhập cảnh dài hạn (không hoàn lại nếu bị từ chối)',
    processingTime:
      'Trang chính thức không nêu mốc cố định; doanh nghiệp có thể rút ngắn bằng thủ tục nhanh cho lao động có tay nghề',
    steps: [
      {
        title: 'Kiểm tra bằng cấp',
        detail:
          'Bạn cần bằng đại học của Đức hoặc bằng nước ngoài tương đương bằng đại học Đức. Nếu không có bằng đại học truyền thống, cần bằng cấp bậc cao đẳng trở lên có thời gian đào tạo ít nhất 3 năm, tương ứng tối thiểu bậc 6 của ISCED 2011 hoặc Khung trình độ châu Âu.',
        tips: [
          'Chuyên gia CNTT không có bằng vẫn có thể được xét nếu đã làm CNTT ở trình độ đại học ít nhất 3 trong 7 năm gần nhất.',
        ],
        link: { label: 'Make it in Germany: EU Blue Card', url: DE_BLUE_CARD_URL },
      },
      {
        title: 'Có lời mời làm việc đạt ngưỡng lương',
        detail:
          'Hợp đồng phải kéo dài ít nhất 6 tháng, công việc phù hợp với bằng cấp và lương gộp ít nhất EUR 50.700 mỗi năm (mức năm 2026). Nghề thiếu nhân lực (ví dụ STEM, CNTT, bác sĩ, giáo viên) và người tốt nghiệp chưa quá 3 năm được áp mức EUR 45.934,20 mỗi năm, kèm chấp thuận của Cơ quan Lao động Liên bang (BA).',
        tips: [
          'Ngưỡng lương được công bố lại hằng năm: đối chiếu mức của năm bạn nộp.',
          'Nghề cần giấy phép hành nghề (ví dụ y khoa) phải có hoặc đang xin giấy phép khi nộp visa.',
        ],
      },
      {
        title: 'Nộp hồ sơ visa',
        detail:
          'Công dân Việt Nam cần visa nhập cảnh trước khi sang Đức. Nộp trực tuyến trên Cổng dịch vụ lãnh sự của Bộ Ngoại giao Đức; nơi chưa hỗ trợ thì điền tờ khai VIDEX rồi nộp tại cơ quan đại diện Đức.',
        cost: 'EUR 75',
        tips: [
          'Doanh nghiệp có thể khởi động "thủ tục nhanh cho lao động có tay nghề" từ phía Đức; hãy trao đổi trước khi đặt lịch hẹn.',
        ],
        link: { label: 'Cổng dịch vụ lãnh sự Bộ Ngoại giao Đức', url: DE_CONSULAR_PORTAL_URL },
      },
      {
        title: 'Mua bảo hiểm y tế',
        detail:
          'Bạn cần bảo hiểm y tế tại Đức từ ngày đầu tiên. Bằng chứng bảo hiểm phải có muộn nhất khi nhận visa; nếu cần, mua bảo hiểm du lịch cho giai đoạn trước khi bắt đầu công việc.',
        link: { label: 'Make it in Germany: quy trình xin visa', url: DE_ENTRY_URL },
      },
      {
        title: 'Sang Đức và xin thẻ EU Blue Card tại Sở Ngoại kiều',
        detail:
          'Visa nhập cảnh thường có hạn tối đa 12 tháng. Trong thời gian đó bạn đăng ký cư trú và nộp hồ sơ xin giấy phép cư trú tại Sở Ngoại kiều nơi ở. EU Blue Card được cấp theo thời hạn hợp đồng cộng thêm 6 tháng, tối đa 4 năm.',
        tips: [
          'Đổi việc trong năm đầu phải báo Sở Ngoại kiều để họ kiểm tra lại điều kiện.',
          'Có thể xin định cư sau 27 tháng với tiếng Đức A1, hoặc sau 21 tháng với B1.',
        ],
      },
    ],
    documents: [
      { name: 'Hộ chiếu còn hạn' },
      { name: 'Hợp đồng hoặc lời mời làm việc', note: 'Tối thiểu 6 tháng, ghi rõ lương gộp năm' },
      {
        name: 'Bằng đại học và giấy tờ về tính tương đương của bằng',
        note: 'Theo mục Recognition của Make it in Germany',
      },
      { name: 'Bằng chứng bảo hiểm y tế', note: 'Muộn nhất khi nhận visa' },
      {
        name: 'Giấy phép hành nghề',
        note: 'Chỉ với nghề được quản lý',
        required: false,
      },
    ],
    forms: [
      {
        name: 'Đơn xin visa trực tuyến',
        where: 'Cổng dịch vụ lãnh sự của Bộ Ngoại giao Đức (digital.diplo.de)',
        url: DE_CONSULAR_PORTAL_URL,
        sections: [
          {
            section: 'Mục đích lưu trú',
            guidance: 'Chọn làm việc với EU Blue Card (Blaue Karte EU).',
          },
          {
            section: 'Việc làm',
            guidance: 'Khai lương gộp năm và thời hạn hợp đồng đúng như hợp đồng.',
          },
        ],
      },
      {
        name: 'Tờ khai visa quốc gia VIDEX',
        where: 'Dùng khi Cổng dịch vụ lãnh sự chưa hỗ trợ tại nước bạn nộp',
        url: 'https://videx-national.diplo.de',
        sections: [{ section: 'Thông tin cá nhân', guidance: 'Khai đúng như hộ chiếu.' }],
      },
    ],
    sources: [
      { label: 'Make it in Germany: EU Blue Card', url: DE_BLUE_CARD_URL },
      { label: 'Make it in Germany: quy trình xin visa', url: DE_ENTRY_URL },
      {
        label: 'Đại sứ quán Đức tại Việt Nam: thị thực và nhập cảnh',
        url: 'https://vietnam.diplo.de/vn-vi/dichvulanhsu/05-visaeinreise',
      },
    ],
    reviewedAt: REVIEWED_AT,
  },

  'US:F-1 Optional Practical Training (OPT)': {
    fee: 'Phí nộp mẫu I-765 theo bảng phí hiện hành của USCIS (được điều chỉnh từ ngày 16/10/2026; kiểm tra trước khi nộp)',
    processingTime:
      'USCIS không nêu mốc cố định trên trang OPT; sau khi duyệt, thẻ EAD thường được in trong 2 tuần rồi gửi qua bưu điện',
    steps: [
      {
        title: 'Xác định loại OPT',
        detail:
          'OPT là việc làm tạm thời liên quan trực tiếp đến ngành học của sinh viên F-1, tối đa 12 tháng. Pre-completion OPT dùng trong lúc còn học, sau khi đã học toàn thời gian đủ một năm học; post-completion OPT dùng sau khi hoàn thành chương trình. Bằng thuộc danh sách STEM có thể xin gia hạn thêm 24 tháng.',
        tips: [
          'Thời gian pre-completion OPT đã dùng sẽ bị trừ vào post-completion OPT cùng bậc học (bán thời gian trừ một nửa).',
        ],
        link: { label: 'USCIS: OPT cho sinh viên F-1', url: US_OPT_URL },
      },
      {
        title: 'Xin DSO của trường đề cử OPT',
        detail:
          'Cán bộ phụ trách sinh viên quốc tế (DSO) đề cử bằng cách xác nhận trên mẫu I-20 và nhập đề cử vào hồ sơ SEVIS của bạn. Bạn chỉ được nộp hồ sơ cho USCIS sau bước này.',
        tips: [
          'Mỗi trường có quy trình và thời hạn nội bộ riêng: hỏi văn phòng sinh viên quốc tế sớm.',
        ],
      },
      {
        title: 'Nộp mẫu I-765 đúng thời hạn',
        detail:
          'Với post-completion OPT: nộp trong vòng 30 ngày kể từ khi DSO nhập đề cử vào SEVIS, sớm nhất 90 ngày trước và muộn nhất 60 ngày sau ngày hoàn thành chương trình. Nộp trực tuyến qua tài khoản USCIS hoặc nộp giấy, kèm phí và giấy tờ theo hướng dẫn của mẫu.',
        duration: 'Từ 90 ngày trước đến 60 ngày sau ngày hoàn thành chương trình',
        tips: [
          'Pre-completion OPT: nộp sớm nhất 90 ngày trước khi đủ một năm học.',
          'Gia hạn STEM: nộp trong 60 ngày kể từ đề cử của DSO và sớm nhất 90 ngày trước khi OPT hiện tại hết hạn.',
        ],
        link: { label: 'USCIS: mẫu I-765', url: US_I765_URL },
      },
      {
        title: 'Chờ thẻ EAD rồi mới bắt đầu làm việc',
        detail:
          'Bạn không được bắt đầu OPT trước khi USCIS duyệt mẫu I-765 và bạn nhận được thẻ Employment Authorization Document (EAD). Với post-completion OPT phải làm ít nhất 20 giờ mỗi tuần.',
        tips: [
          'Chuyển trường hoặc bắt đầu bậc học mới sẽ tự động chấm dứt OPT.',
          'Nếu sau 30 ngày kể từ khi duyệt vẫn chưa nhận thẻ, liên hệ USCIS.',
        ],
      },
    ],
    documents: [
      { name: 'Mẫu I-20 có đề cử OPT của DSO' },
      { name: 'Mẫu I-765 đã điền' },
      {
        name: 'Giấy tờ kèm theo',
        note: 'Theo đúng danh sách trong hướng dẫn mẫu I-765 cho nhóm (c)(3)',
      },
    ],
    forms: [
      {
        name: 'Form I-765, Application for Employment Authorization',
        where: 'Nộp trực tuyến qua tài khoản USCIS, hoặc nộp giấy theo địa chỉ USCIS chỉ định',
        url: US_I765_URL,
        sections: [
          {
            section: 'Eligibility category (câu 27)',
            guidance:
              '(c)(3)(A) cho pre-completion OPT, (c)(3)(B) cho post-completion OPT, (c)(3)(C) cho gia hạn STEM 24 tháng.',
          },
          {
            section: 'Địa chỉ nhận thư',
            guidance: 'Thẻ EAD được gửi qua bưu điện tới địa chỉ này, hãy dùng địa chỉ ổn định.',
          },
        ],
      },
    ],
    sources: [
      { label: 'USCIS: OPT cho sinh viên F-1', url: US_OPT_URL },
      { label: 'USCIS: mẫu I-765', url: US_I765_URL },
      {
        label: 'InternationalStudent.com: làm việc tại Mỹ (trang tham khảo, không chính thức)',
        url: 'https://www.internationalstudent.com/study_usa/way-of-life/working-in-the-usa/',
      },
    ],
    reviewedAt: REVIEWED_AT,
  },

  'JP:Specified Skilled Worker (SSW)': {
    fee: 'Lệ phí thi kỹ năng, thi tiếng Nhật và visa do từng đơn vị công bố; trang chính thức không nêu số tiền chung',
    steps: [
      {
        title: 'Chọn lĩnh vực trong 16 ngành được tiếp nhận',
        detail:
          'Tokutei Ginou (i) dành cho người từ 18 tuổi, sức khoẻ tốt, có kỹ năng làm việc được ngay trong một trong 16 lĩnh vực (ví dụ điều dưỡng, xây dựng, chế biến thực phẩm, nhà hàng, nông nghiệp, lưu trú). Thời gian lưu trú tổng cộng tối đa 5 năm và về nguyên tắc không được đưa gia đình theo.',
        link: { label: 'Bộ Ngoại giao Nhật: SSW là gì', url: JP_SSW_MOFA_URL },
      },
      {
        title: 'Thi đỗ bài thi kỹ năng và bài thi tiếng Nhật',
        detail:
          'Cần đỗ hai bài thi: tiếng Nhật và kỹ năng của lĩnh vực bạn chọn. Người đã hoàn thành tốt Thực tập kỹ năng số 2 được miễn cả hai bài nếu làm cùng lĩnh vực; đổi lĩnh vực thì phải thi kỹ năng của lĩnh vực mới.',
        tips: ['Đề mẫu và tài liệu ôn có trên trang của đơn vị tổ chức thi từng lĩnh vực.'],
        link: { label: 'Trang hỗ trợ SSW: cách lấy tư cách lưu trú', url: JP_SSW_SUPPORT_URL },
      },
      {
        title: 'Ký hợp đồng với doanh nghiệp tiếp nhận',
        detail:
          'Bạn phỏng vấn và ký hợp đồng lao động với doanh nghiệp Nhật, trực tiếp hoặc qua đơn vị giới thiệu việc làm. Người đang ở Nhật có thể tìm việc qua Hello Work.',
      },
      {
        title: 'Hoàn tất thủ tục phía Việt Nam (danh sách đề cử)',
        detail:
          'Theo bản ghi nhớ hợp tác Việt Nam - Nhật Bản, người đang ở Việt Nam phải được Cục Quản lý lao động ngoài nước (DOLAB) chấp thuận danh sách đề cử trước khi xin Giấy chứng nhận tư cách lưu trú; thủ tục do doanh nghiệp phái cử thực hiện. Người đang ở Nhật làm thủ tục này tại Đại sứ quán Việt Nam ở Nhật.',
        tips: [
          'Chi tiết thủ tục phía Việt Nam do DOLAB hoặc Đại sứ quán Việt Nam tại Nhật hướng dẫn.',
        ],
        link: { label: 'Cục Xuất nhập cảnh Nhật: thông tin về Việt Nam', url: JP_SSW_VIETNAM_URL },
      },
      {
        title: 'Xin Giấy chứng nhận tư cách lưu trú (COE)',
        detail:
          'Doanh nghiệp tiếp nhận nộp hồ sơ COE tại Cục Xuất nhập cảnh khu vực ở Nhật, kèm danh sách đề cử và các giấy tờ theo bảng giấy tờ SSW.',
        tips: [JP_COE_TIP],
      },
      JP_VISA_STEP,
    ],
    documents: [
      { name: 'Hộ chiếu còn hạn' },
      { name: 'Chứng nhận đỗ bài thi kỹ năng', note: 'Đúng lĩnh vực sẽ làm việc' },
      { name: 'Chứng nhận đỗ bài thi tiếng Nhật' },
      { name: 'Hợp đồng lao động với doanh nghiệp tiếp nhận' },
      { name: 'Danh sách đề cử được DOLAB chấp thuận', note: 'Bắt buộc với công dân Việt Nam' },
      {
        name: 'Giấy tờ hoàn thành Thực tập kỹ năng số 2',
        note: 'Thay cho hai bài thi nếu được miễn',
        required: false,
      },
    ],
    forms: [
      {
        name: 'Đơn xin cấp Giấy chứng nhận tư cách lưu trú',
        where: 'Cục Xuất nhập cảnh khu vực tại Nhật, do doanh nghiệp tiếp nhận nộp',
        url: 'https://www.moj.go.jp/isa/applications/ssw/index.html',
        sections: [
          {
            section: 'Giấy tờ kèm theo',
            guidance: 'Theo "bảng giấy tờ nộp cho Tokutei Ginou" mới nhất trên trang của Cục.',
          },
        ],
      },
    ],
    sources: [
      {
        label: 'Cục Xuất nhập cảnh Nhật: chế độ Tokutei Ginou',
        url: 'https://www.moj.go.jp/isa/applications/ssw/index.html',
      },
      { label: 'Cục Xuất nhập cảnh Nhật: thông tin về Việt Nam', url: JP_SSW_VIETNAM_URL },
      { label: 'Trang hỗ trợ SSW của Cục Xuất nhập cảnh Nhật', url: JP_SSW_SUPPORT_URL },
      { label: 'Bộ Ngoại giao Nhật: SSW là gì', url: JP_SSW_MOFA_URL },
    ],
    reviewedAt: REVIEWED_AT,
  },

  'JP:Engineer / Specialist in Humanities / International Services': {
    fee: 'Trang chính thức không nêu lệ phí xin COE; lệ phí visa do cơ quan đại diện Nhật Bản công bố',
    steps: [
      {
        title: 'Kiểm tra công việc có thuộc tư cách này',
        detail:
          'Tư cách "Kỹ thuật - Tri thức nhân văn - Nghiệp vụ quốc tế" dành cho công việc theo hợp đồng với tổ chức tại Nhật, cần kiến thức khoa học tự nhiên (ví dụ kỹ sư cơ khí, CNTT), khoa học xã hội nhân văn (kinh tế, luật) hoặc tư duy dựa trên văn hoá nước ngoài (phiên dịch, thiết kế, giảng dạy ngoại ngữ). Thời hạn lưu trú mỗi lần cấp: 5 năm, 3 năm, 1 năm hoặc 3 tháng.',
        link: { label: 'Cục Xuất nhập cảnh Nhật: tư cách Gijinkoku', url: JP_GIJINKOKU_URL },
      },
      {
        title: 'Ký hợp đồng và xác định nhóm của doanh nghiệp',
        detail:
          'Giấy tờ phải nộp phụ thuộc doanh nghiệp thuộc nhóm (category) 1 đến 4, ví dụ nhóm 1 là công ty niêm yết hoặc cơ quan nhà nước. Nhóm 1 và 2 hầu như chỉ cần giấy tờ chung; nhóm 3 và 4 phải nộp thêm giấy tờ về công việc, học vấn và doanh nghiệp.',
        tips: [
          'Từ ngày 15/4/2026, nhóm 3 và 4 phải nộp thêm bản khai về người đại diện doanh nghiệp; công việc chủ yếu dùng ngôn ngữ để giao tiếp với khách cần bằng chứng trình độ tương đương CEFR B2 (ví dụ JLPT N2 trở lên).',
        ],
      },
      {
        title: 'Doanh nghiệp nộp hồ sơ xin COE',
        detail:
          'Hồ sơ xin Giấy chứng nhận tư cách lưu trú được nộp tại Cục Xuất nhập cảnh khu vực ở Nhật, thường do doanh nghiệp nộp thay bạn. Hồ sơ thiếu sẽ bị xét chậm đáng kể.',
        tips: [JP_COE_TIP, 'Nộp kèm bản sao hộ chiếu nếu có thể để tránh lệch tên trên COE.'],
        link: { label: 'Mẫu đơn và bảng kiểm giấy tờ', url: JP_GIJINKOKU_URL },
      },
      JP_VISA_STEP,
    ],
    documents: [
      { name: 'Đơn xin cấp Giấy chứng nhận tư cách lưu trú', note: '1 bản' },
      { name: 'Ảnh theo quy cách', note: '1 ảnh, dán vào đơn' },
      { name: 'Phong bì hồi đáp có dán tem', note: 'Để Cục gửi COE qua bưu điện' },
      { name: 'Giấy tờ chứng minh nhóm của doanh nghiệp', note: 'Do doanh nghiệp chuẩn bị' },
      {
        name: 'Văn bản nêu điều kiện lao động',
        note: 'Nhóm 3 và 4: bản điều kiện làm việc doanh nghiệp giao cho người lao động',
        required: false,
      },
      {
        name: 'Giấy tờ chứng minh học vấn và quá trình làm việc',
        note: 'Nhóm 3 và 4',
        required: false,
      },
      {
        name: 'Giấy đăng ký và báo cáo quyết toán của doanh nghiệp',
        note: 'Nhóm 3 và 4; doanh nghiệp mới nộp kế hoạch kinh doanh',
        required: false,
      },
      {
        name: 'Bằng chứng ngôn ngữ CEFR B2',
        note: 'Nhóm 3 và 4, khi công việc chủ yếu dùng ngôn ngữ để giao tiếp',
        required: false,
      },
    ],
    forms: [
      {
        name: 'Đơn xin cấp Giấy chứng nhận tư cách lưu trú',
        where: 'Tải từ trang của Cục Xuất nhập cảnh Nhật, nộp tại Cục Xuất nhập cảnh khu vực',
        url: JP_GIJINKOKU_URL,
        sections: [
          {
            section: 'Phần của người nộp đơn',
            guidance: 'Khai họ tên đúng như hộ chiếu, quá trình học tập và làm việc.',
          },
          {
            section: 'Phần của doanh nghiệp',
            guidance: 'Do doanh nghiệp điền: nội dung công việc, lương, thời hạn hợp đồng.',
          },
        ],
      },
    ],
    sources: [
      { label: 'Cục Xuất nhập cảnh Nhật: tư cách Gijinkoku', url: JP_GIJINKOKU_URL },
      { label: 'Bộ Ngoại giao Nhật: visa lao động và dài hạn', url: JP_VISA_URL },
    ],
    reviewedAt: REVIEWED_AT,
  },

  'JP:J-Find - Future Creation Individual': {
    fee: 'Trang chính thức không nêu lệ phí xin COE; lệ phí visa do cơ quan đại diện Nhật Bản công bố',
    steps: [
      {
        title: 'Kiểm tra ba điều kiện',
        detail:
          'J-Find cấp tư cách "Hoạt động đặc định" tối đa 2 năm để tìm việc hoặc chuẩn bị khởi nghiệp tại Nhật. Bạn phải: tốt nghiệp trường nằm trong top 100 của ít nhất 2 trong 3 bảng xếp hạng QS, THE, ARWU; nhận bằng chưa quá 5 năm; và có số dư tiết kiệm từ 200.000 yên tại thời điểm nộp.',
        tips: ['Danh sách trường đủ điều kiện được Cục Xuất nhập cảnh công bố trên cùng trang.'],
        link: { label: 'Cục Xuất nhập cảnh Nhật: J-Find', url: JP_JFIND_URL },
      },
      {
        title: 'Chuẩn bị hồ sơ',
        detail:
          'Điền đơn xin COE, bản lý lịch và bản kế hoạch lưu trú theo mẫu của Cục; kèm bằng tốt nghiệp hoặc giấy chứng nhận tốt nghiệp và giấy tờ thể hiện số dư tài khoản đứng tên bạn.',
        tips: [JP_COE_TIP],
      },
      {
        title: 'Nộp hồ sơ xin COE',
        detail:
          'Nộp tại Cục Xuất nhập cảnh khu vực ở Nhật hoặc qua hệ thống nộp hồ sơ lưu trú trực tuyến, vốn đã hỗ trợ J-Find từ tháng 1/2026. Cục có thể yêu cầu thêm giấy tờ trong lúc xét.',
        tips: ['Nộp kèm bản sao hộ chiếu nếu có thể để tránh lệch tên trên COE.'],
      },
      JP_VISA_STEP,
    ],
    documents: [
      { name: 'Đơn xin cấp Giấy chứng nhận tư cách lưu trú', note: '1 bản' },
      { name: 'Ảnh theo quy cách', note: '1 ảnh, dán vào đơn' },
      { name: 'Phong bì hồi đáp có dán tem', note: 'Để Cục gửi COE qua bưu điện' },
      { name: 'Bằng hoặc giấy chứng nhận tốt nghiệp', note: 'Bậc cử nhân trở lên' },
      { name: 'Bản lý lịch', note: 'Theo mẫu của Cục' },
      { name: 'Bản kế hoạch lưu trú', note: 'Theo mẫu của Cục' },
      { name: 'Giấy tờ số dư tài khoản', note: 'Từ 200.000 yên, đứng tên người nộp' },
      {
        name: 'Giấy kết hôn hoặc giấy khai sinh',
        note: 'Khi vợ/chồng, con đi cùng',
        required: false,
      },
    ],
    forms: [
      {
        name: 'Đơn xin cấp Giấy chứng nhận tư cách lưu trú',
        where: 'Tải từ trang J-Find của Cục Xuất nhập cảnh Nhật hoặc nộp trực tuyến',
        url: JP_JFIND_URL,
        sections: [
          {
            section: 'Mục đích nhập cảnh',
            guidance: 'Chọn Hoạt động đặc định (nhân lực sáng tạo tương lai).',
          },
          {
            section: 'Kế hoạch lưu trú',
            guidance: 'Nêu rõ bạn tìm việc hay chuẩn bị khởi nghiệp và lộ trình dự kiến.',
          },
        ],
      },
    ],
    sources: [
      { label: 'Cục Xuất nhập cảnh Nhật: J-Find', url: JP_JFIND_URL },
      { label: 'Bộ Ngoại giao Nhật: visa lao động và dài hạn', url: JP_VISA_URL },
    ],
    reviewedAt: REVIEWED_AT,
  },
}
