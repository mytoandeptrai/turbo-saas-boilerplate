import { DegreeLevel } from '@/modules/scholarship/domain/enums/degree-level.enum'
import {
  doc,
  link,
  official,
  optionalDoc,
  step,
} from '@/modules/scholarship/domain/guides/guide-builders'
import { GuideOrigin } from '@/modules/scholarship/domain/models/application-guide'

import type {
  ApplicationGuide,
  ApplicationGuideDocument,
  ApplicationGuideStep,
  GuideLink,
  GuideSource,
} from '@/modules/scholarship/domain/models/application-guide'

interface CountryRoute {
  timeline: string
  /** Where the application is submitted, per degree level */
  portal: (degree: DegreeLevel) => GuideLink | null
  /** Country-specific steps placed between choosing a program and the visa */
  steps: (degree: DegreeLevel) => ApplicationGuideStep[]
  documents: ApplicationGuideDocument[]
  visa: string
  sources: GuideSource[]
}

const REVIEWED_AT = '2026-12-04'

const isBachelor = (degree: DegreeLevel) => degree === DegreeLevel.BACHELOR

const UCAS = link('UCAS', 'https://www.ucas.com/')
const UNI_ASSIST = link('uni-assist', 'https://www.uni-assist.de/en/')
const COMMON_APP = link('Common App', 'https://www.commonapp.org/')

const ROUTES: Record<string, CountryRoute> = {
  GB: {
    timeline:
      'Bậc cử nhân nộp qua UCAS, hạn chính vào giữa tháng 1 cho kỳ tháng 9 (Oxford, Cambridge và phần lớn ngành y, nha, thú y vào 15 tháng 10 năm trước). Bậc thạc sĩ nộp thẳng cho trường, nhận hồ sơ quanh năm cho tới khi đủ chỗ.',
    portal: (degree) => (isBachelor(degree) ? UCAS : null),
    steps: (degree) =>
      isBachelor(degree)
        ? [
            step(
              'Nộp đơn qua UCAS',
              'Tạo tài khoản UCAS, chọn tối đa 5 khoá học, điền học vấn, viết bài luận cá nhân (personal statement) và mời một người viết thư giới thiệu.',
              {
                duration: 'Nhận đơn từ đầu tháng 9, hạn chính giữa tháng 1',
                cost: 'Có phí hồ sơ UCAS',
                tips: [
                  'Một bài luận dùng chung cho cả 5 lựa chọn, nên chọn các khoá cùng hướng ngành.',
                ],
                link: UCAS,
              },
            ),
            step(
              'Nhận thư mời và chọn trường',
              'Trường trả lời bằng thư mời có điều kiện hoặc không điều kiện. Bạn chọn một lựa chọn chính (firm) và một dự phòng (insurance) trên UCAS.',
            ),
          ]
        : [
            step(
              'Nộp đơn trên cổng của trường',
              'Bậc sau đại học nộp thẳng trên trang tuyển sinh của trường, gồm bài luận cá nhân, hai thư giới thiệu, bằng và bảng điểm. Bậc tiến sĩ thường cần đề cương nghiên cứu và liên hệ trước với giáo sư hướng dẫn.',
              {
                cost: 'Một số trường thu phí hồ sơ',
                tips: [
                  'Nộp sớm nếu bạn định xin học bổng, vì nhiều học bổng yêu cầu đã có thư mời.',
                ],
              },
            ),
          ],
    documents: [optionalDoc('IELTS for UKVI', 'Khi trường yêu cầu bài thi được UKVI công nhận.')],
    visa: 'Sau khi đáp ứng mọi điều kiện, trường cấp mã CAS để bạn xin visa Student. Từ ngoài nước Anh, bạn nộp sớm nhất 6 tháng trước ngày khai giảng.',
    sources: [
      official(
        'UCAS: các mốc và hạn nộp',
        'https://www.ucas.com/applying/applying-to-university/dates-and-deadlines-for-uni-applications',
      ),
      official('GOV.UK: Student visa', 'https://www.gov.uk/student-visa'),
    ],
  },
  DE: {
    timeline:
      'Kỳ mùa đông (bắt đầu tháng 10) thường hạn 15 tháng 7; kỳ mùa hè (bắt đầu tháng 4) thường hạn 15 tháng 1. Nhiều chương trình thạc sĩ quốc tế đóng đơn sớm hơn.',
    portal: () => UNI_ASSIST,
    steps: () => [
      step(
        'Xin chứng chỉ APS',
        'Người học có bằng cấp Việt Nam phải có chứng chỉ APS do Đại sứ quán Đức tại Hà Nội cấp trước khi xin học bậc cử nhân hoặc thạc sĩ. Bậc tiến sĩ không cần APS. Nộp hồ sơ thẩm tra càng sớm càng tốt.',
        {
          duration: 'Thường mất vài tháng',
          cost: 'Có lệ phí thẩm tra',
        },
      ),
      step(
        'Nộp đơn qua uni-assist hoặc cổng của trường',
        'Kiểm tra trên trang chương trình xem trường nhận hồ sơ qua uni-assist hay cổng riêng. Với uni-assist, bạn tạo tài khoản, chọn chương trình, tải giấy tờ và nộp phí; uni-assist thẩm định rồi chuyển hồ sơ cho trường.',
        {
          cost: 'uni-assist thu phí theo số nguyện vọng',
          tips: [
            'uni-assist thường cần 4-6 tuần để thẩm định và khuyên nộp trước hạn ít nhất 8 tuần.',
          ],
          link: UNI_ASSIST,
        },
      ),
    ],
    documents: [
      doc('Chứng chỉ APS'),
      optionalDoc('Chứng chỉ tiếng Đức (TestDaF, DSH)', 'Với chương trình dạy bằng tiếng Đức.'),
    ],
    visa: 'Có thư nhập học, bạn mở tài khoản phong toả để chứng minh tài chính rồi xin visa du học Đức.',
    sources: [
      official(
        'uni-assist: quy trình chuẩn',
        'https://www.uni-assist.de/en/how-to-apply/plan-your-application/standard-procedure/',
      ),
      official(
        'DAAD: quy trình nộp hồ sơ',
        'https://www.daad.de/en/studying-in-germany/requirements/application-process/',
      ),
      official(
        'Đại sứ quán Đức: APS tại Việt Nam',
        'https://vietnam.diplo.de/vn-de/willkommen/aktuelles/aps-1236800',
      ),
    ],
  },
  US: {
    timeline:
      'Kỳ mùa thu: bậc cử nhân nộp sớm vào đầu tháng 11 hoặc nộp thường vào tháng 1; bậc sau đại học thường hạn từ tháng 12 đến tháng 2.',
    portal: (degree) => (isBachelor(degree) ? COMMON_APP : null),
    steps: (degree) =>
      isBachelor(degree)
        ? [
            step(
              'Nộp đơn qua Common App hoặc cổng của trường',
              'Điền hồ sơ, hoạt động ngoại khoá, bài luận chính và các bài luận riêng của từng trường; mời giáo viên và trường phổ thông nộp thư giới thiệu và học bạ.',
              {
                cost: 'Mỗi trường thu phí hồ sơ, có thể xin miễn',
                tips: ['Kiểm tra trường có yêu cầu SAT/ACT hay cho phép không nộp điểm.'],
                link: COMMON_APP,
              },
            ),
          ]
        : [
            step(
              'Nộp đơn trên cổng sau đại học của trường',
              'Mỗi trường có cổng riêng. Hồ sơ gồm bài luận mục tiêu học tập (statement of purpose), ba thư giới thiệu, bảng điểm và điểm GRE/GMAT nếu ngành yêu cầu.',
              {
                cost: 'Mỗi trường thu phí hồ sơ',
                tips: ['Bậc tiến sĩ nên liên hệ giáo sư cùng hướng nghiên cứu trước khi nộp.'],
              },
            ),
          ],
    documents: [
      optionalDoc('Điểm SAT/ACT hoặc GRE/GMAT', 'Theo yêu cầu của trường và ngành.'),
      doc('Giấy tờ chứng minh tài chính', 'Trường cần để cấp mẫu I-20.'),
    ],
    visa: 'Trường cấp mẫu I-20; bạn đóng phí SEVIS, điền đơn DS-160 và phỏng vấn visa F-1.',
    sources: [
      official(
        'EducationUSA: 5 bước du học Mỹ',
        'https://educationusa.state.gov/your-5-steps-us-study',
      ),
      official('Study in the States (DHS)', 'https://studyinthestates.dhs.gov/students'),
      official(
        'Bộ Ngoại giao Mỹ: visa du học',
        'https://travel.state.gov/content/travel/en/us-visas/study/student-visa.html',
      ),
      official('Common App (bậc cử nhân)', 'https://www.commonapp.org/'),
    ],
  },
  AU: {
    timeline:
      'Hai kỳ nhập học chính vào tháng 2-3 và tháng 7. Nên nộp trước kỳ học 4-6 tháng để kịp xin visa.',
    portal: () => null,
    steps: () => [
      step(
        'Nộp đơn trên cổng của trường',
        'Sinh viên quốc tế nộp thẳng cho trường trên cổng tuyển sinh quốc tế, hoặc qua đại diện tuyển sinh được trường uỷ quyền.',
        { cost: 'Một số trường thu phí hồ sơ' },
      ),
      step(
        'Nhận thư mời và xác nhận nhập học',
        'Chấp nhận thư mời, đóng tiền đặt cọc học phí và mua bảo hiểm y tế du học sinh (OSHC) để trường cấp xác nhận nhập học (CoE).',
      ),
    ],
    documents: [
      doc(
        'Bài viết Genuine Student',
        'Trình bày lý do chọn khoá học và hoàn cảnh cá nhân khi xin visa.',
      ),
    ],
    visa: 'Dùng CoE để nộp visa du học (subclass 500) trên ImmiAccount.',
    sources: [official('Study Australia', 'https://www.studyaustralia.gov.au/')],
  },
  CA: {
    timeline:
      'Kỳ chính bắt đầu tháng 9; đa số trường đóng đơn từ tháng 12 đến tháng 3. Một số chương trình có kỳ tháng 1 và tháng 5.',
    portal: () => null,
    steps: () => [
      step(
        'Nộp đơn trên cổng của trường hoặc của tỉnh bang',
        'Phần lớn trường nhận đơn trên cổng riêng. Trường ở Ontario bậc cử nhân nộp qua OUAC, ở British Columbia có thể nộp qua EducationPlannerBC.',
        { cost: 'Mỗi trường thu phí hồ sơ' },
      ),
      step(
        'Nhận thư chấp nhận (LOA)',
        'Chấp nhận thư mời và đóng đặt cọc. Phần lớn hồ sơ xin giấy phép du học cần thư xác nhận của tỉnh bang (PAL/TAL); bậc thạc sĩ và tiến sĩ tại trường công được miễn, còn Quebec dùng chứng nhận CAQ.',
      ),
    ],
    documents: [doc('Giấy tờ chứng minh tài chính', 'Theo mức yêu cầu khi xin giấy phép du học.')],
    visa: 'Dùng thư chấp nhận để xin giấy phép du học (study permit) trên trang của IRCC.',
    sources: [
      official('EduCanada', 'https://www.educanada.ca/'),
      official(
        'IRCC: thư xác nhận của tỉnh bang (PAL/TAL)',
        'https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/study-permit/get-documents/provincial-attestation-letter.html',
      ),
    ],
  },
  KR: {
    timeline:
      'Kỳ mùa xuân (tháng 3) nhận hồ sơ khoảng tháng 9-11 năm trước; kỳ mùa thu (tháng 9) nhận hồ sơ khoảng tháng 3-6.',
    portal: () => link('Study in Korea', 'https://www.studyinkorea.go.kr/'),
    steps: () => [
      step(
        'Nộp đơn trên cổng của trường',
        'Nộp trực tuyến trên trang tuyển sinh quốc tế của trường, sau đó gửi bản giấy nếu trường yêu cầu. Bằng và bảng điểm thường phải hợp pháp hoá lãnh sự.',
        {
          cost: 'Mỗi trường thu phí hồ sơ',
          tips: ['Làm hợp pháp hoá lãnh sự sớm vì mất vài tuần.'],
        },
      ),
    ],
    documents: [
      doc('Chứng chỉ TOPIK hoặc tiếng Anh', 'Theo ngôn ngữ giảng dạy.'),
      doc('Giấy tờ chứng minh tài chính', 'Sổ tiết kiệm theo mức trường yêu cầu.'),
      doc('Giấy tờ chứng minh quan hệ gia đình'),
    ],
    visa: 'Trường cấp giấy báo nhập học để bạn xin visa D-2.',
    sources: [official('Study in Korea', 'https://www.studyinkorea.go.kr/')],
  },
  TW: {
    timeline:
      'Kỳ mùa thu (tháng 9) nhận hồ sơ khoảng tháng 1-4; kỳ mùa xuân (tháng 2) nhận hồ sơ khoảng tháng 9-11.',
    portal: () => link('Study in Taiwan', 'https://www.studyintaiwan.org/'),
    steps: () => [
      step(
        'Nộp đơn trên cổng của trường',
        'Nộp trực tuyến trên hệ thống tuyển sinh sinh viên quốc tế của trường. Bằng và bảng điểm cần được Văn phòng Kinh tế và Văn hoá Đài Bắc xác thực.',
        { cost: 'Mỗi trường thu phí hồ sơ' },
      ),
    ],
    documents: [
      doc('Chứng chỉ TOCFL hoặc tiếng Anh', 'Theo ngôn ngữ giảng dạy.'),
      doc('Giấy tờ chứng minh tài chính'),
    ],
    visa: 'Có giấy báo nhập học, bạn xin visa cư trú tại Văn phòng Kinh tế và Văn hoá Đài Bắc.',
    sources: [official('Study in Taiwan', 'https://www.studyintaiwan.org/')],
  },
  HU: {
    timeline:
      'Kỳ tháng 9 thường nhận hồ sơ tự túc đến khoảng tháng 5-7; nếu xin học bổng Stipendium Hungaricum thì hạn là giữa tháng 1.',
    portal: () => link('Study in Hungary', 'https://studyinhungary.hu/'),
    steps: () => [
      step(
        'Nộp đơn trên cổng của trường',
        'Nộp trực tuyến cho trường; nhiều chương trình có bài thi đầu vào hoặc phỏng vấn trực tuyến.',
        { cost: 'Trường thu phí hồ sơ và phí thi đầu vào' },
      ),
    ],
    documents: [doc('Giấy khám sức khoẻ')],
    visa: 'Có thư nhập học, bạn xin giấy phép cư trú mục đích học tập tại Đại sứ quán Hungary.',
    sources: [official('Study in Hungary', 'https://studyinhungary.hu/')],
  },
}

const COMMON_DOCUMENTS: ApplicationGuideDocument[] = [
  doc('Hộ chiếu', 'Còn hạn ít nhất đến hết năm học đầu.'),
  doc('Bằng tốt nghiệp và bảng điểm', 'Bản dịch công chứng sang ngôn ngữ trường yêu cầu.'),
  doc('Chứng chỉ ngoại ngữ', 'IELTS, TOEFL hoặc chứng chỉ theo ngôn ngữ giảng dạy.'),
  doc('Bài luận cá nhân hoặc thư động lực'),
  doc('Thư giới thiệu', 'Thường 1-3 thư tuỳ bậc học.'),
  doc('CV'),
]

/** The usual admission route for a program's country and degree level. */
export function programApplicationGuide(
  countryCode: string,
  degreeLevel: DegreeLevel,
): ApplicationGuide | null {
  const route = ROUTES[countryCode]
  if (!route) return null
  return {
    origin: GuideOrigin.GENERAL,
    timeline: route.timeline,
    applyAt: route.portal(degreeLevel),
    steps: [
      step(
        'Kiểm tra yêu cầu đầu vào của chương trình',
        'Mở trang tuyển sinh của trường cho đúng chương trình này để xem điều kiện học lực, ngoại ngữ, hạn nộp và danh sách giấy tờ. Yêu cầu của từng trường và từng ngành khác nhau.',
      ),
      ...route.steps(degreeLevel),
      step('Xin visa du học', route.visa),
    ],
    documents: [...COMMON_DOCUMENTS, ...route.documents],
    sources: route.sources,
    reviewedAt: REVIEWED_AT,
  }
}
