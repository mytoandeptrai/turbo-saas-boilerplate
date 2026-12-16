import {
  JJ_WBGSP,
  UNIVERSITY_CURATED_GUIDES,
} from '@/modules/scholarship/domain/guides/curated-university-guides'
import {
  doc,
  link,
  official,
  optionalDoc,
  step,
  unofficial,
} from '@/modules/scholarship/domain/guides/guide-builders'
import { GuideOrigin } from '@/modules/scholarship/domain/models/application-guide'

import type { CuratedGuide } from '@/modules/scholarship/domain/guides/curated-guide'
import type { ApplicationGuide } from '@/modules/scholarship/domain/models/application-guide'

/** Date the guides below were last checked against their sources */
const REVIEWED_AT = '2026-12-04'

const DEGREE_FILES = doc(
  'Bằng tốt nghiệp và bảng điểm',
  'Bản scan bản gốc kèm bản dịch công chứng sang tiếng Anh.',
)
const PASSPORT = doc('Hộ chiếu', 'Còn hạn trong suốt thời gian xét tuyển; làm sớm nếu chưa có.')

const CHEVENING: CuratedGuide = {
  countryCode: 'GB',
  title: /chevening/i,
  guide: {
    timeline:
      'Mở đơn tháng 8, đóng đơn đầu tháng 10; công bố danh sách phỏng vấn giữa tháng 2, phỏng vấn tháng 3-4, kết quả giữa tháng 6, nhập học tháng 9-10 năm sau.',
    applyAt: link('Trang Chevening Việt Nam', 'https://www.chevening.org/scholarship/vietnam/'),
    steps: [
      step(
        'Kiểm tra điều kiện và chọn 3 khoá thạc sĩ',
        'Chevening chỉ cấp cho khoá thạc sĩ giảng dạy (taught master) kéo dài một năm tại Anh. Đọc kỹ hướng dẫn nộp đơn, rồi chọn sẵn 3 khoá học đủ điều kiện để khai trong đơn.',
        {
          duration: 'Trước tháng 8',
          tips: [
            'Ba khoá nên cùng một hướng ngành để bài luận về kế hoạch học tập nhất quán.',
            'Kiểm tra yêu cầu đầu vào của từng trường, vì bạn vẫn phải tự xin thư mời nhập học.',
          ],
          link: link(
            'Lịch tuyển chọn Chevening',
            'https://www.chevening.org/scholarships/application-timeline/',
          ),
        },
      ),
      step(
        'Nộp đơn trực tuyến',
        'Vào trang Chevening Việt Nam và nộp qua hệ thống đơn trực tuyến. Đơn gồm thông tin cá nhân, học vấn, kinh nghiệm làm việc, 3 khoá học và 4 bài luận ngắn (lãnh đạo, kết nối, kế hoạch học tập, kế hoạch nghề nghiệp).',
        {
          duration: 'Tháng 8 đến đầu tháng 10',
          cost: 'Miễn phí',
          tips: [
            'Lưu lại mã truy cập đơn (unique access code); mất mã sẽ không vào lại được đơn.',
            'Hạn nộp tính theo giờ UTC, hãy nộp trước ít nhất một ngày.',
            'Giữ email và số điện thoại hoạt động suốt quá trình, mọi thông báo đều qua email.',
          ],
          link: link('Trang Chevening Việt Nam', 'https://www.chevening.org/scholarship/vietnam/'),
        },
      ),
      step(
        'Chờ xét hồ sơ',
        'Hồ sơ được kiểm tra điều kiện, sau đó hội đồng đọc hồ sơ chấm điểm. Giữa tháng 2 có danh sách vào phỏng vấn.',
        { duration: 'Tháng 10 đến giữa tháng 2' },
      ),
      step(
        'Tải giấy tờ và phỏng vấn',
        'Ứng viên được mời phỏng vấn phải tải lên giấy tờ tuỳ thân có ảnh, bằng đại học và thư giới thiệu chậm nhất 7 ngày làm việc trước buổi phỏng vấn. Phỏng vấn diễn ra tại Đại sứ quán Anh.',
        {
          duration: 'Tháng 3 đến tháng 4',
          tips: ['Xin thư giới thiệu từ sớm, người viết thư thường cần 2-3 tuần.'],
        },
      ),
      step(
        'Nhận kết quả và nộp thư mời nhập học',
        'Kết quả có vào giữa tháng 6. Bạn phải nộp ít nhất một thư mời nhập học không điều kiện (unconditional offer) của trường ở Anh trước hạn đầu tháng 7.',
        {
          duration: 'Tháng 6 đến đầu tháng 7',
          tips: [
            'Nộp đơn xin học vào các trường song song với đơn Chevening, đừng đợi có kết quả học bổng.',
          ],
        },
      ),
    ],
    documents: [
      PASSPORT,
      DEGREE_FILES,
      doc('Hai thư giới thiệu', 'Chỉ cần tải lên khi được mời phỏng vấn.'),
      doc(
        'Thư mời nhập học không điều kiện',
        'Từ ít nhất một trong ba khoá đã chọn, nộp trước đầu tháng 7.',
      ),
      optionalDoc('Chứng chỉ tiếng Anh', 'Theo yêu cầu đầu vào của trường bạn xin học.'),
    ],
    sources: [
      official(
        'Chevening: lịch tuyển chọn',
        'https://www.chevening.org/scholarships/application-timeline/',
      ),
      official('Chevening Việt Nam', 'https://www.chevening.org/scholarship/vietnam/'),
      unofficial(
        'Giao Nguyen: hành trình chinh phục học bổng Chevening',
        'https://phuonggiao.com/blog/hanh-trinh-chinh-phuc-hoc-bong-chevening-sieu-trai-nganh/',
      ),
      unofficial(
        'Optyhunting: kinh nghiệm nộp học bổng Erasmus Mundus và Chevening',
        'https://optyhunting.org/kinh-nghiem-nop-hoc-bong-do-erasmus-mundus-chevening/',
      ),
    ],
  },
}

const FULBRIGHT: CuratedGuide = {
  countryCode: 'US',
  title: /fulbright/i,
  guide: {
    timeline:
      'Chương trình học bổng thạc sĩ Fulbright cho người Việt Nam mở đơn khoảng giữa tháng 1 và đóng 17:00 ngày 15 tháng 4 (giờ Việt Nam); phỏng vấn tháng 8-9, lên đường tháng 7-8 năm kế tiếp.',
    applyAt: link('Cổng nộp đơn Fulbright (IIE)', 'https://apply.iie.org/ffsp2028/'),
    steps: [
      step(
        'Kiểm tra điều kiện',
        'Công dân Việt Nam đang sống tại Việt Nam, không có quốc tịch thứ hai; có bằng đại học; ít nhất 2 năm kinh nghiệm làm việc sau tốt nghiệp tính đến hạn nộp; tiếng Anh tối thiểu TOEFL iBT 80, IELTS 6.5 hoặc Duolingo 110. Nhận mọi ngành trừ y khoa lâm sàng.',
        {
          link: link(
            'Trang chương trình của Đại sứ quán Mỹ',
            'https://vn.usembassy.gov/fulbright-vietnamese-student-program/',
          ),
        },
      ),
      step(
        'Chuẩn bị bài luận và thư giới thiệu',
        'Viết hai bài luận: mục tiêu học tập (study objectives) và bài luận cá nhân (personal statement). Mời ba người viết thư giới thiệu; họ nộp thư trực tiếp trên hệ thống.',
        {
          duration: 'Tháng 1 đến tháng 4',
          tips: [
            'Xem lại các buổi giới thiệu chương trình trên kênh YouTube của Đại sứ quán Mỹ.',
            'Đăng ký người giới thiệu trên hệ thống sớm để họ có thời gian nộp thư trước hạn.',
          ],
        },
      ),
      step(
        'Nộp đơn trực tuyến',
        'Điền đơn trên cổng của IIE, tải lên bài luận, bảng điểm và bằng của mọi trường đại học đã học, bảng điểm tiếng Anh và CV.',
        {
          duration: 'Hạn 17:00 ngày 15 tháng 4',
          cost: 'Miễn phí',
          link: link('Cổng nộp đơn', 'https://apply.iie.org/ffsp2028/'),
        },
      ),
      step(
        'Xét hồ sơ và phỏng vấn',
        'Hồ sơ được xét từ tháng 5 đến tháng 7. Ứng viên vào vòng trong phỏng vấn vào tháng 8-9.',
        { duration: 'Tháng 5 đến tháng 9' },
      ),
      step(
        'Thi chuẩn hoá và xin trường',
        'Ứng viên được chọn thi (lại) GRE/GMAT và TOEFL/IELTS nếu cần trong tháng 9-10. Chương trình thay mặt bạn nộp hồ sơ vào các trường ở Mỹ từ tháng 11 đến tháng 3, kết quả xếp trường có vào tháng 4-5.',
        { duration: 'Tháng 9 đến tháng 5 năm sau' },
      ),
      step(
        'Khám sức khoẻ, xin visa và lên đường',
        'Dự buổi định hướng trước khi đi (tháng 5-6), khám sức khoẻ và xin visa (tháng 6-7), lên đường tháng 7-8.',
      ),
    ],
    documents: [
      doc('Đơn trực tuyến'),
      doc('Hai bài luận', 'Mục tiêu học tập và bài luận cá nhân.'),
      doc('Ba thư giới thiệu', 'Người giới thiệu tự nộp trên hệ thống.'),
      DEGREE_FILES,
      doc(
        'Bảng điểm tiếng Anh',
        'TOEFL iBT, IELTS hoặc Duolingo còn hạn theo thông báo của năm tuyển.',
      ),
      doc('CV'),
    ],
    sources: [
      official(
        'Đại sứ quán Mỹ: Chương trình học bổng Fulbright cho sinh viên Việt Nam',
        'https://vn.usembassy.gov/fulbright-vietnamese-student-program/',
      ),
      unofficial(
        'VnExpress: năm lời khuyên của người đạt học bổng Fulbright và AAS',
        'https://vnexpress.net/nam-loi-khuyen-cua-tho-san-hoc-bong-chinh-phu-4263144.html',
      ),
    ],
  },
}

const AUSTRALIA_AWARDS: CuratedGuide = {
  countryCode: 'AU',
  title: /^australia awards scholarships?$/i,
  guide: {
    timeline:
      'Mỗi năm một đợt cho bậc thạc sĩ: mở đơn 1 tháng 2 và đóng 11:00 ngày 30 tháng 4 (giờ Việt Nam), nhập học năm kế tiếp.',
    applyAt: link(
      'Australia Awards Việt Nam',
      'https://www.australiaawardsvietnam.org/index.php/en/scholarships/australia-awards-scholarships',
    ),
    steps: [
      step(
        'Kiểm tra điều kiện',
        'Công dân Việt Nam đang sống và nộp đơn tại Việt Nam; có bằng đại học chính quy; thường cần ít nhất 24 tháng làm việc toàn thời gian đúng chuyên môn tại Việt Nam tính đến hạn nộp (ứng viên vùng khó khăn hoặc khuyết tật được giảm); cam kết về Việt Nam ít nhất 2 năm sau khi học. Không xin học bậc bằng hoặc thấp hơn bằng đã có.',
        {
          link: link(
            'Điều kiện dự tuyển',
            'https://www.australiaawardsvietnam.org/index.php/en/scholarships/eligibility',
          ),
        },
      ),
      step(
        'Chọn ngành ưu tiên và khoá học',
        'Đối chiếu ngành của bạn với danh sách lĩnh vực ưu tiên và Country Profile của năm tuyển, rồi tra khoá thạc sĩ trên CRICOS để chọn khoá và trường.',
        { link: link('Tra cứu khoá học CRICOS', 'https://cricos.education.gov.au/') },
      ),
      step(
        'Nộp đơn trực tuyến',
        'Nộp đơn theo đường dẫn trên trang Australia Awards Việt Nam trong thời gian mở đơn, kèm đầy đủ giấy tờ theo danh sách của năm tuyển.',
        {
          duration: '1 tháng 2 đến 30 tháng 4',
          cost: 'Miễn phí',
          tips: ['Đọc Sổ tay chính sách học bổng (Policy Handbook) trước khi điền đơn.'],
        },
      ),
      step(
        'Vòng xét chọn',
        'Hồ sơ đạt điều kiện được chấm và ứng viên vào vòng trong được mời phỏng vấn. Lịch từng vòng được thông báo qua email.',
      ),
    ],
    documents: [
      PASSPORT,
      DEGREE_FILES,
      doc('Xác nhận kinh nghiệm làm việc', 'Chứng minh đủ thời gian làm việc theo yêu cầu.'),
      doc('CV'),
      optionalDoc('Chứng chỉ tiếng Anh', 'Theo yêu cầu của năm tuyển và của trường.'),
    ],
    sources: [
      official(
        'Australia Awards Việt Nam: học bổng',
        'https://www.australiaawardsvietnam.org/index.php/en/scholarships/australia-awards-scholarships',
      ),
      official(
        'Australia Awards Việt Nam: điều kiện',
        'https://www.australiaawardsvietnam.org/index.php/en/scholarships/eligibility',
      ),
      unofficial(
        'Scholars4Dev: Australia Awards Scholarships',
        'https://www.scholars4dev.com/australia-awards-scholarships/',
      ),
    ],
  },
}

const MANAAKI: CuratedGuide = {
  countryCode: 'NZ',
  title: /manaaki/i,
  guide: {
    timeline:
      'Nộp đơn trực tuyến mỗi năm một đợt; xét chọn kéo dài 6-10 tháng sau khi đóng đơn, phỏng vấn thường vào tháng 5-7, nhập học học kỳ 1 năm kế tiếp.',
    applyAt: link('Cổng nộp đơn Manaaki', 'https://mnzspapplicantportal.powerappsportals.com/'),
    steps: [
      step(
        'Kiểm tra điều kiện và ngành ưu tiên',
        'Việt Nam được xét các bậc chứng chỉ sau đại học (6 tháng), văn bằng sau đại học (1 năm), thạc sĩ (1-2 năm) và tiến sĩ (3,5 năm). Làm bảng hỏi kiểm tra điều kiện và xem các ngành được khuyến nghị cho Việt Nam.',
        {
          link: link(
            'Kiểm tra điều kiện',
            'https://www.nzscholarships.govt.nz/check-eligibility-criteria/',
          ),
        },
      ),
      step(
        'Chọn khoá học',
        'Tìm khoá học tại 8 trường đại học và 3 học viện công nghệ của New Zealand để khai nguyện vọng trong đơn.',
        {
          link: link(
            'Tra cứu khoá học',
            'https://www.nzscholarships.govt.nz/research-available-courses/',
          ),
        },
      ),
      step(
        'Nộp đơn trực tuyến',
        'Nộp trên cổng dành cho ứng viên, tải lên bảng điểm kèm thang điểm của trường.',
        {
          cost: 'Miễn phí',
          tips: [
            'Hệ thống có thể đóng sớm với nước có nhiều hồ sơ, nên nộp càng sớm càng tốt.',
            'Vào vòng trong bạn sẽ phải nộp bản dịch tiếng Anh có xác nhận của bảng điểm và bằng.',
          ],
          link: link(
            'Cách nộp đơn',
            'https://www.nzscholarships.govt.nz/how-to-apply-for-a-scholarship/',
          ),
        },
      ),
      step(
        'Bài kiểm tra tâm lý',
        'Ứng viên qua vòng sàng lọc nhận email kèm bài kiểm tra suy luận trừu tượng và tính cách, phải làm trong 10 ngày.',
        { tips: ['Kiểm tra email thường xuyên, kể cả hộp thư rác.'] },
      ),
      step(
        'Chứng minh tiếng Anh và phỏng vấn',
        'Sau vòng đánh giá chi tiết, bạn cần cung cấp trình độ tiếng Anh và phỏng vấn trực tuyến qua video. Ứng viên tiến sĩ phải có bằng chứng đã hoặc sắp có giáo sư hướng dẫn.',
        { duration: 'Thường tháng 5 đến tháng 7' },
      ),
      step(
        'Nhận kết quả và xin trường',
        'Kết quả gồm ứng viên ưu tiên, dự bị hoặc không đạt. Ứng viên ưu tiên nộp đơn xin học vào các khoá đã chọn.',
        {
          link: link(
            'Việc cần làm của ứng viên ưu tiên',
            'https://www.nzscholarships.govt.nz/7-preferred-candidates-what-next/',
          ),
        },
      ),
    ],
    documents: [
      PASSPORT,
      doc('Bảng điểm kèm thang điểm', 'Tải lên khi nộp đơn.'),
      doc('Bản dịch tiếng Anh có xác nhận của bảng điểm và bằng', 'Nộp khi vào vòng trong.'),
      doc('Kết quả tiếng Anh', 'IELTS hoặc tương đương, nộp trong quá trình xét chọn.'),
      optionalDoc('Xác nhận giáo sư hướng dẫn', 'Chỉ với ứng viên tiến sĩ, trước buổi phỏng vấn.'),
    ],
    sources: [
      official(
        'Manaaki: cách nộp đơn',
        'https://www.nzscholarships.govt.nz/how-to-apply-for-a-scholarship/',
      ),
      official(
        'Manaaki: quy trình xét chọn',
        'https://www.nzscholarships.govt.nz/6-how-we-select-scholars/',
      ),
      official(
        'Manaaki: quốc gia đủ điều kiện',
        'https://www.nzscholarships.govt.nz/check-eligible-countries/',
      ),
      unofficial(
        'Scholars4Dev: Manaaki New Zealand Scholarships',
        'https://www.scholars4dev.com/new-zealand-development-scholarships-for-africans-asians-latin-americans-and-pacific-islanders/',
      ),
    ],
  },
}

const STIPENDIUM_HUNGARICUM: CuratedGuide = {
  countryCode: 'HU',
  title: /stipendium hungaricum/i,
  guide: {
    timeline:
      'Hạn nộp khoảng 15 tháng 1; đề cử cuối tháng 2, thi tuyển của trường đến cuối tháng 5, kết quả cuối tháng 6, xin visa tháng 8 và nhập học tháng 9.',
    applyAt: link(
      'Hệ thống nộp đơn Stipendium Hungaricum',
      'https://apply.stipendiumhungaricum.hu/',
    ),
    steps: [
      step(
        'Đọc thông báo tuyển sinh và chọn chương trình',
        'Đọc thông báo (Call for Applications) của năm và tra các chương trình cử nhân, thạc sĩ, tiến sĩ mà trường Hungary nhận sinh viên Việt Nam.',
        { link: link('Trang hướng dẫn nộp đơn', 'https://stipendiumhungaricum.hu/apply/') },
      ),
      step(
        'Đăng ký với đối tác cử đi phía Việt Nam',
        'Học bổng xét theo hiệp định, nên ngoài đơn trực tuyến bạn phải đăng ký với cơ quan cử đi của Việt Nam (Bộ Giáo dục và Đào tạo) theo thông báo tuyển sinh đi học Hungary của năm đó.',
        { tips: ['Hạn của phía Việt Nam có thể sớm hơn hạn trên hệ thống của Hungary.'] },
      ),
      step(
        'Nộp đơn trực tuyến',
        'Tạo tài khoản trên hệ thống của Tempus Public Foundation, điền đơn và tải lên giấy tờ. Trang chính thức có bản hướng dẫn kỹ thuật giải thích từng mục, từng tab của đơn và danh sách kiểm tra giấy tờ.',
        {
          duration: 'Hạn khoảng 15 tháng 1',
          cost: 'Miễn phí',
          tips: ['Giấy khám sức khoẻ phải dùng đúng mẫu tải từ trang chính thức.'],
          link: link('Hệ thống nộp đơn', 'https://apply.stipendiumhungaricum.hu/'),
        },
      ),
      step(
        'Kiểm tra kỹ thuật và đề cử',
        'Hồ sơ được kiểm tra tính đầy đủ và phía Việt Nam gửi danh sách đề cử. Ứng viên tiến sĩ có thể phải nộp thư chấp thuận của giáo sư hướng dẫn trước giữa tháng 3.',
        { duration: 'Đến cuối tháng 2' },
      ),
      step(
        'Thi tuyển hoặc phỏng vấn của trường',
        'Trường Hungary tổ chức thi tuyển hoặc phỏng vấn trực tuyến theo từng chương trình.',
        { duration: 'Tháng 3 đến cuối tháng 5' },
      ),
      step(
        'Nhận kết quả và xin visa',
        'Kết quả có khoảng cuối tháng 6; xin visa trong tháng 8 và sang Hungary trong tháng 9.',
      ),
    ],
    documents: [
      PASSPORT,
      DEGREE_FILES,
      doc('Thư động lực', 'Theo yêu cầu trong thông báo tuyển sinh.'),
      doc('Chứng chỉ ngoại ngữ', 'Theo ngôn ngữ giảng dạy của chương trình.'),
      doc('Giấy khám sức khoẻ', 'Theo mẫu của Stipendium Hungaricum.'),
      optionalDoc('Đề cương nghiên cứu và thư của giáo sư hướng dẫn', 'Với ứng viên tiến sĩ.'),
    ],
    sources: [official('Stipendium Hungaricum: Apply', 'https://stipendiumhungaricum.hu/apply/')],
  },
}

const SWEDISH_INSTITUTE: CuratedGuide = {
  countryCode: 'SE',
  title: /\bSI scholarship|swedish institute/i,
  guide: {
    timeline:
      'Hai bước: xin học thạc sĩ trên University Admissions từ giữa tháng 10 đến 15 tháng 1, rồi nộp đơn học bổng trên cổng của SI trong 2 tuần của tháng 2; kết quả học bổng khoảng cuối tháng 4.',
    applyAt: link(
      'Trang học bổng SI',
      'https://si.se/en/apply/scholarships/swedish-institute-scholarships-for-global-professionals/',
    ),
    steps: [
      step(
        'Kiểm tra điều kiện',
        'Việt Nam nằm trong danh sách nước được xét. Bạn cần có kinh nghiệm làm việc và kinh nghiệm lãnh đạo (ở nơi làm việc, khởi nghiệp hoặc tổ chức xã hội). Học bổng dành cho thạc sĩ 1-2 năm thuộc các nhóm quản trị công, y tế công cộng, khởi nghiệp đổi mới và STEM.',
      ),
      step(
        'Xin học thạc sĩ trên University Admissions',
        'Nộp hồ sơ xin học vào chương trình thạc sĩ đủ điều kiện nhận học bổng SI. Danh sách chương trình đủ điều kiện và mẫu giấy tờ của SI được công bố vào giữa tháng 11.',
        {
          duration: 'Giữa tháng 10 đến 15 tháng 1',
          cost: 'Có phí hồ sơ của University Admissions',
          link: link('University Admissions', 'https://www.universityadmissions.se/'),
        },
      ),
      step(
        'Nộp đơn học bổng trên cổng của SI',
        'Cổng chỉ mở khoảng hai tuần trong tháng 2 và đóng lúc 14:59 giờ Trung Âu ngày cuối. Dùng đúng các mẫu của SI cho CV, thư giới thiệu và xác nhận kinh nghiệm.',
        {
          duration: 'Khoảng 8 đến 24 tháng 2',
          cost: 'Miễn phí',
          tips: ['Chuẩn bị giấy tờ theo mẫu từ tháng 11, vì cổng mở rất ngắn.'],
        },
      ),
      step(
        'Nhận kết quả',
        'Kết quả xin học có vào đầu tháng 4; SI công bố học bổng vào khoảng cuối tháng 4. Học bổng chi học phí, 12.000 SEK mỗi tháng và 15.000 SEK tiền đi lại, không gồm bảo hiểm.',
      ),
    ],
    documents: [
      PASSPORT,
      doc('CV theo mẫu của SI'),
      doc('Thư giới thiệu theo mẫu của SI'),
      doc(
        'Xác nhận kinh nghiệm làm việc và lãnh đạo',
        'Theo mẫu của SI, có chữ ký và dấu của tổ chức.',
      ),
      doc('Thư động lực'),
    ],
    sources: [
      official(
        'Swedish Institute: Scholarships for Global Professionals',
        'https://si.se/en/apply/scholarships/swedish-institute-scholarships-for-global-professionals/',
      ),
    ],
  },
}

const EIFFEL: CuratedGuide = {
  countryCode: 'FR',
  title: /eiffel/i,
  guide: {
    timeline:
      'Đợt tuyển mở vào tháng 10; trường Pháp nộp hồ sơ cho Campus France trước đầu tháng 1; kết quả công bố từ giữa tháng 4.',
    applyAt: link(
      'Campus France: học bổng Eiffel',
      'https://www.campusfrance.org/en/eiffel-scholarship-program-of-excellence',
    ),
    steps: [
      step(
        'Hiểu cách nộp: chỉ trường Pháp được nộp hồ sơ',
        'Sinh viên không tự nộp đơn Eiffel. Trường đại học Pháp chọn ứng viên và nộp hồ sơ thay bạn cho Campus France. Giới hạn tuổi là 29 với bậc thạc sĩ và 35 với bậc tiến sĩ.',
      ),
      step(
        'Xin học và đề nghị trường đề cử',
        'Liên hệ phòng quan hệ quốc tế của trường bạn muốn học, hỏi trường có tham gia Eiffel không và hạn nội bộ của trường. Nộp hồ sơ xin học kèm đề nghị được đề cử học bổng.',
        {
          duration: 'Tháng 9 đến tháng 11',
          tips: [
            'Hạn nội bộ của trường thường sớm hơn hạn của Campus France một đến hai tháng.',
            'Mỗi ứng viên chỉ được một trường đề cử, hãy chọn kỹ trường.',
          ],
        },
      ),
      step(
        'Trường nộp hồ sơ cho Campus France',
        'Trường hoàn thiện và nộp hồ sơ của bạn trước hạn đầu tháng 1. Bạn cung cấp giấy tờ theo đúng danh sách trường yêu cầu.',
        { duration: 'Trước đầu tháng 1' },
      ),
      step('Nhận kết quả', 'Campus France công bố kết quả từ giữa tháng 4; trường sẽ báo cho bạn.'),
    ],
    documents: [
      PASSPORT,
      DEGREE_FILES,
      doc('CV'),
      doc('Kế hoạch học tập hoặc dự án nghề nghiệp', 'Theo mẫu trường cung cấp.'),
      optionalDoc(
        'Chứng chỉ tiếng Pháp hoặc tiếng Anh',
        'Theo ngôn ngữ giảng dạy của chương trình.',
      ),
    ],
    sources: [
      official(
        'Campus France: France Excellence Eiffel',
        'https://www.campusfrance.org/en/eiffel-scholarship-program-of-excellence',
      ),
    ],
  },
}

const MEXT: CuratedGuide = {
  countryCode: 'JP',
  title: /\bMEXT\b/i,
  guide: {
    timeline:
      'Có hai đường: đại sứ quán tiến cử (tuyển tại Đại sứ quán Nhật Bản ở Việt Nam, thường thông báo vào mùa xuân) và trường đại học Nhật tiến cử (nhập học tháng 9-10 hoặc tháng 4).',
    applyAt: link(
      'Study in Japan: học bổng MEXT',
      'https://www.studyinjapan.go.jp/en/planning/scholarships/mext-scholarships/',
    ),
    steps: [
      step(
        'Chọn loại học bổng và đường nộp',
        'MEXT có các loại: nghiên cứu sinh (sau đại học), đại học, cao đẳng kỹ thuật, trung cấp chuyên môn, Nhật Bản học và bồi dưỡng giáo viên. Đường đại sứ quán tiến cử áp dụng cho hầu hết các loại; đường trường tiến cử chỉ dành cho trường Nhật có thoả thuận trao đổi với trường của bạn.',
      ),
      step(
        'Đọc thông báo tuyển của Đại sứ quán Nhật Bản tại Việt Nam',
        'Loại học bổng và ngành được tuyển khác nhau theo từng nước và từng năm. Tải bản hướng dẫn (application guidelines) mới nhất và mẫu đơn từ thông báo của đại sứ quán.',
        { tips: ['Khi thông tin khác nhau, bản hướng dẫn của năm tuyển là căn cứ cuối cùng.'] },
      ),
      step(
        'Nộp hồ sơ cho đại sứ quán',
        'Nộp đơn và giấy tờ theo mẫu cho Đại sứ quán hoặc Tổng lãnh sự quán Nhật Bản. Ứng viên sau đại học cần kế hoạch nghiên cứu.',
        { cost: 'Miễn phí' },
      ),
      step(
        'Thi viết và phỏng vấn tại đại sứ quán',
        'Đại sứ quán sơ tuyển bằng xét hồ sơ, thi viết và phỏng vấn. Trang Study in Japan đăng đề thi các năm trước để luyện tập.',
        {
          link: link(
            'Đề thi các năm trước',
            'https://www.studyinjapan.go.jp/en/planning/scholarships/mext-scholarships/',
          ),
        },
      ),
      step(
        'Xin thư chấp nhận của trường Nhật và chờ MEXT duyệt',
        'Ứng viên sau đại học qua vòng sơ tuyển liên hệ giáo sư hoặc trường ở Nhật để xin thư chấp nhận, sau đó MEXT xét duyệt lần cuối và xếp trường.',
      ),
    ],
    documents: [
      doc('Đơn theo mẫu của MEXT', 'Tải từ thông báo tuyển của năm.'),
      DEGREE_FILES,
      doc('Thư giới thiệu', 'Của trường hoặc giáo sư, theo mẫu.'),
      doc('Giấy khám sức khoẻ', 'Theo mẫu của MEXT.'),
      optionalDoc('Kế hoạch nghiên cứu', 'Với ứng viên sau đại học.'),
      optionalDoc('Chứng chỉ tiếng Nhật hoặc tiếng Anh', 'Nếu có.'),
    ],
    sources: [
      official(
        'Study in Japan: Japanese Government (MEXT) Scholarship',
        'https://www.studyinjapan.go.jp/en/planning/scholarships/mext-scholarships/',
      ),
      unofficial(
        'Scholars4Dev: Japanese Government Scholarships',
        'https://www.scholars4dev.com/japanese-government-scholarships-for-international-students/',
      ),
    ],
  },
}

const GKS_SOURCE = official(
  'Study in Korea: Global Korea Scholarship',
  'https://www.studyinkorea.go.kr/en/plan/scholarship.do?tab=gks-tab1',
)
const GKS_PORTAL = link('Study in Korea: GKS', GKS_SOURCE.url)
const GKS_DOCUMENTS = [
  doc('Đơn và các mẫu của NIIED', 'Tải cùng bản hướng dẫn tuyển sinh của năm.'),
  PASSPORT,
  DEGREE_FILES,
  doc('Giấy tờ chứng minh quốc tịch của bạn và bố mẹ', 'Cả ba đều không mang quốc tịch Hàn Quốc.'),
  doc('Thư giới thiệu'),
  optionalDoc('TOPIK hoặc chứng chỉ tiếng Anh', 'Không bắt buộc nhưng được ưu tiên.'),
]

function gksSteps(submission: string, results: string) {
  return [
    step(
      'Tải bản hướng dẫn tuyển sinh',
      'NIIED đăng thông báo, bản hướng dẫn (Application Guidelines) và danh sách trường trên bảng tin GKS. Mọi điều kiện và mẫu đơn theo bản hướng dẫn của năm.',
      { link: GKS_PORTAL },
    ),
    step(
      'Chọn đường nộp: đại sứ quán hoặc trường',
      'Đường đại sứ quán (Embassy Track) nộp trực tuyến qua Study in Korea và được Đại sứ quán Hàn Quốc sơ tuyển. Đường trường (University Track) nộp thẳng cho một trường thuộc danh sách GKS. Chỉ được chọn một đường.',
    ),
    step('Nộp hồ sơ', 'Hoàn thiện đơn và giấy tờ theo mẫu rồi nộp đúng hạn của đường đã chọn.', {
      duration: submission,
      cost: 'Miễn phí',
      tips: ['Hạn của từng trường và của đại sứ quán khác nhau, kiểm tra trên thông báo.'],
    }),
    step(
      'Vòng xét chọn',
      'Đại sứ quán hoặc trường sơ tuyển (xét hồ sơ, phỏng vấn), sau đó NIIED xét duyệt lần cuối.',
      { duration: results },
    ),
  ]
}

const GKS_GRADUATE: CuratedGuide = {
  countryCode: 'KR',
  title: /(GKS|global korea scholarship).*graduate(?!.*under)|^global korea scholarship$/i,
  guide: {
    timeline:
      'Bậc sau đại học: NIIED thông báo vào tháng 2, nộp hồ sơ ngay sau đó; kết quả cuối cùng vào khoảng giữa năm.',
    applyAt: GKS_PORTAL,
    steps: [
      step(
        'Kiểm tra điều kiện',
        'Bạn và bố mẹ không mang quốc tịch Hàn Quốc; dưới 40 tuổi; đã có bằng đại học (xin thạc sĩ) hoặc thạc sĩ (xin tiến sĩ); điểm trung bình của bậc học gần nhất từ 80% trở lên.',
      ),
      ...gksSteps('Tháng 2 đến tháng 3', 'Sau hạn nộp đến giữa năm'),
    ],
    documents: GKS_DOCUMENTS,
    sources: [GKS_SOURCE],
  },
}

const GKS_UNDERGRADUATE: CuratedGuide = {
  countryCode: 'KR',
  title: /(GKS|global korea scholarship).*undergraduate/i,
  guide: {
    timeline:
      'Bậc đại học: NIIED thông báo vào tháng 9; đường đại sứ quán nộp trong tháng 9, đường trường từ tháng 9 đến tháng 11; kết quả cuối cùng vào tháng 12.',
    applyAt: GKS_PORTAL,
    steps: gksSteps(
      'Đường đại sứ quán: tháng 9. Đường trường: tháng 9 đến tháng 11',
      'Tháng 10 đến tháng 12',
    ),
    documents: GKS_DOCUMENTS,
    sources: [GKS_SOURCE],
  },
}

const TAIWAN: CuratedGuide = {
  countryCode: 'TW',
  title: /taiwan scholarship/i,
  guide: {
    timeline:
      'Nộp hồ sơ học bổng cho Văn phòng Kinh tế và Văn hoá Đài Bắc tại Việt Nam theo thông báo hằng năm, song song với việc xin nhập học trường Đài Loan cho kỳ mùa thu.',
    applyAt: link(
      'Bộ Giáo dục Đài Loan: Taiwan Scholarship Program',
      'https://english.moe.gov.tw/cp-24-16833-23C09-1.html',
    ),
    steps: [
      step(
        'Kiểm tra điều kiện',
        'Người nước ngoài đã tốt nghiệp ít nhất trung học phổ thông, học lực tốt. Không được nhận nếu đang học tại Đài Loan, hoặc đã học tại Đài Loan cùng bậc với bậc định xin.',
      ),
      step(
        'Xin nhập học trường Đài Loan',
        'Học bổng và nhập học là hai hồ sơ riêng. Bạn tự nộp đơn xin học vào trường đại học Đài Loan theo hạn của từng trường.',
        { tips: ['Nhiều trường đóng đơn kỳ mùa thu trong khoảng tháng 2 đến tháng 4.'] },
      ),
      step(
        'Nộp hồ sơ học bổng cho văn phòng đại diện',
        'Nộp hồ sơ cho Văn phòng Kinh tế và Văn hoá Đài Bắc (Hà Nội hoặc Thành phố Hồ Chí Minh) theo mẫu và hạn trong thông báo của năm.',
        { cost: 'Miễn phí' },
      ),
      step(
        'Xét chọn và nhận học bổng',
        'Văn phòng đại diện xét hồ sơ và có thể phỏng vấn. Học bổng chi học phí và tạp phí tối đa 40.000 Đài tệ mỗi học kỳ, cùng sinh hoạt phí 15.000 Đài tệ (đại học) hoặc 20.000 Đài tệ (sau đại học) mỗi tháng.',
      ),
    ],
    documents: [
      doc('Đơn xin học bổng theo mẫu'),
      PASSPORT,
      doc('Bằng và bảng điểm bậc học cao nhất', 'Bản dịch tiếng Anh hoặc tiếng Trung có xác nhận.'),
      doc('Bằng chứng đã nộp đơn xin học', 'Bản sao đơn xin nhập học gửi trường Đài Loan.'),
      doc(
        'Chứng chỉ ngoại ngữ',
        'TOCFL với chương trình tiếng Trung, hoặc tiếng Anh với chương trình tiếng Anh.',
      ),
      doc('Hai thư giới thiệu'),
    ],
    sources: [
      official(
        'Bộ Giáo dục Đài Loan: Taiwan Scholarship Program',
        'https://english.moe.gov.tw/cp-24-16833-23C09-1.html',
      ),
    ],
  },
}

const ERASMUS_MUNDUS: CuratedGuide = {
  countryCode: 'EU',
  title: /^erasmus mundus joint master/i,
  guide: {
    timeline:
      'Mỗi chương trình tự đặt lịch; phần lớn mở đơn vào mùa thu và đóng từ tháng 12 đến tháng 2 cho khoá bắt đầu mùa thu năm sau.',
    applyAt: link(
      'Danh mục chương trình Erasmus Mundus',
      'https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en',
    ),
    steps: [
      step(
        'Chọn chương trình trong danh mục',
        'Mỗi chương trình thạc sĩ do một liên minh ít nhất 3 trường ở 3 nước cùng giảng dạy, kéo dài 1-2 năm. Tìm chương trình đúng ngành trong danh mục chính thức.',
      ),
      step(
        'Nộp đơn trực tiếp cho liên minh trường',
        'Không có cổng nộp chung. Bạn nộp trên trang riêng của từng chương trình; đơn xin học đồng thời là đơn xét học bổng.',
        {
          cost: 'Thường miễn phí',
          tips: [
            'Mỗi chương trình có danh sách giấy tờ và hạn riêng, đọc kỹ trang của chương trình.',
          ],
        },
      ),
      step(
        'Xét chọn',
        'Liên minh xếp hạng ứng viên; học bổng toàn phần dành cho nhóm xếp hạng cao nhất, chi phí tham gia, đi lại, visa và sinh hoạt phí.',
      ),
    ],
    documents: [
      PASSPORT,
      DEGREE_FILES,
      doc('CV', 'Nhiều chương trình yêu cầu mẫu Europass.'),
      doc('Thư động lực'),
      doc('Thư giới thiệu', 'Thường là hai thư.'),
      doc('Chứng chỉ tiếng Anh'),
      optionalDoc(
        'Giấy xác nhận nơi cư trú',
        'Nhiều chương trình yêu cầu để xét điều kiện học bổng.',
      ),
    ],
    sources: [
      official(
        'Uỷ ban châu Âu: Erasmus Mundus Joint Masters',
        'https://erasmus-plus.ec.europa.eu/opportunities/opportunities-for-individuals/students/erasmus-mundus-joint-masters',
      ),
      unofficial(
        'Optyhunting: kinh nghiệm nộp học bổng Erasmus Mundus và Chevening',
        'https://optyhunting.org/kinh-nghiem-nop-hoc-bong-do-erasmus-mundus-chevening/',
      ),
      unofficial(
        'Scholars4Dev: Erasmus Mundus Scholarships',
        'https://www.scholars4dev.com/erasmus-mundus-scholarships-for-developing-countries/',
      ),
    ],
  },
}

const DAAD: CuratedGuide = {
  countryCode: 'DE',
  title: /\bDAAD\b/i,
  guide: {
    timeline:
      'Mỗi chương trình học bổng của DAAD có hạn riêng, ghi trong cơ sở dữ liệu học bổng của DAAD.',
    applyAt: link(
      'Cơ sở dữ liệu học bổng DAAD',
      'https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/',
    ),
    steps: [
      step(
        'Tìm chương trình trong cơ sở dữ liệu học bổng',
        'Chọn quốc gia Việt Nam và bậc học để xem các chương trình bạn được nộp. DAAD chủ yếu cấp cho người đã tốt nghiệp đại học, nghiên cứu sinh và sau tiến sĩ; một số chương trình dành riêng cho nước đang phát triển như EPOS.',
        {
          link: link(
            'Cơ sở dữ liệu học bổng DAAD',
            'https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/',
          ),
        },
      ),
      step(
        'Đọc mục điều kiện và thủ tục nộp của chương trình',
        'Trang của từng chương trình ghi rõ điều kiện, giấy tờ, hạn nộp và nơi nộp (cổng DAAD hoặc nộp thẳng cho trường).',
      ),
      step('Nộp hồ sơ', 'Nộp đúng nơi và đúng hạn ghi trong trang chương trình.', {
        cost: 'Miễn phí',
      }),
    ],
    documents: [
      doc('CV'),
      doc('Thư động lực'),
      DEGREE_FILES,
      doc('Thư giới thiệu'),
      doc('Chứng chỉ tiếng Anh hoặc tiếng Đức', 'Theo ngôn ngữ giảng dạy.'),
    ],
    sources: [
      official(
        'DAAD: tổng quan học bổng',
        'https://www.daad.de/en/studying-in-germany/scholarships/daad-scholarships/',
      ),
    ],
  },
}

const CURATED_GUIDES: CuratedGuide[] = [
  CHEVENING,
  FULBRIGHT,
  AUSTRALIA_AWARDS,
  MANAAKI,
  STIPENDIUM_HUNGARICUM,
  SWEDISH_INSTITUTE,
  EIFFEL,
  MEXT,
  GKS_UNDERGRADUATE,
  GKS_GRADUATE,
  TAIWAN,
  ERASMUS_MUNDUS,
  DAAD,
  ...UNIVERSITY_CURATED_GUIDES,
]

function matchesCountry(entry: Pick<CuratedGuide, 'countryCode'>, countryCode: string): boolean {
  return entry.countryCode === null || entry.countryCode === countryCode
}

/** The hand-written guide for a major scholarship, or null when there is none. */
export function curatedScholarshipGuide(
  countryCode: string,
  title: string,
): ApplicationGuide | null {
  const match = CURATED_GUIDES.find(
    (entry) => matchesCountry(entry, countryCode) && entry.title.test(title),
  )
  return match ? { ...match.guide, origin: GuideOrigin.CURATED, reviewedAt: REVIEWED_AT } : null
}

interface CuratedEligibility {
  countryCode: string | null
  title: RegExp
  minWorkExpYears?: number
  /** Null when the page says there is no minimum */
  minGpa?: number | null
  gpaScale?: number
  minIelts?: number
  minToefl?: number
  maxAge?: number
}

function rule(
  guide: Pick<CuratedGuide, 'countryCode' | 'title'>,
  thresholds: Omit<CuratedEligibility, 'countryCode' | 'title'>,
): CuratedEligibility {
  return { countryCode: guide.countryCode, title: guide.title, ...thresholds }
}

/**
 * Eligibility rules read off the official eligibility pages. Hour-based work
 * rules are converted at 2,000 hours a year. Only what a page states as a
 * condition to apply is listed; a rule that depends on the host university is
 * left out.
 */
const CURATED_ELIGIBILITY: CuratedEligibility[] = [
  // "Two years", defined as 2,800 hours
  rule(CHEVENING, { minWorkExpYears: 1.4 }),
  // Two years after the bachelor's degree; TOEFL iBT 80 or IELTS 6.5; no minimum GPA
  rule(FULBRIGHT, { minWorkExpYears: 2, minGpa: null, minIelts: 6.5, minToefl: 80 }),
  // 24 months of relevant full-time work in Vietnam. GPA and English depend on
  // the employment group, which the profile does not capture: 6.5 is the lowest
  // GPA any standard group may apply with, and the English cutoff runs from an
  // optional test (public sector) to IELTS 6.5 (international NGOs), so none is set.
  rule(AUSTRALIA_AWARDS, { minWorkExpYears: 2, minGpa: 6.5, gpaScale: 10 }),
  // 3,000 hours for applicants from Vietnam
  rule(SWEDISH_INSTITUTE, { minWorkExpYears: 1.5 }),
  // 3 years of paid development-related work since the bachelor's degree
  rule(JJ_WBGSP, { minWorkExpYears: 3 }),
  // Two years of full-time professional work after a university degree
  { countryCode: null, title: /ADB.*japan scholarship/i, minWorkExpYears: 2, maxAge: 35 },
  // Two years of related professional work after the bachelor's degree
  { countryCode: 'DE', title: /\bEPOS\b|development-related postgraduate/i, minWorkExpYears: 2 },
]

/** The hand-checked eligibility rules of a major scholarship, or null when there are none. */
export function curatedEligibility(
  countryCode: string,
  title: string,
): Omit<CuratedEligibility, 'countryCode' | 'title'> | null {
  const match = CURATED_ELIGIBILITY.find(
    (entry) => matchesCountry(entry, countryCode) && entry.title.test(title),
  )
  if (!match) return null
  const { countryCode: _country, title: _title, ...thresholds } = match
  return thresholds
}
