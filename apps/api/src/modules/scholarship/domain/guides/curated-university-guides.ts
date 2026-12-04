import {
  doc,
  link,
  official,
  optionalDoc,
  step,
  unofficial,
} from '@/modules/scholarship/domain/guides/guide-builders'

import type { CuratedGuide } from '@/modules/scholarship/domain/guides/curated-guide'

const TRANSCRIPTS = doc('Bằng tốt nghiệp và bảng điểm', 'Kèm bản dịch tiếng Anh có xác nhận.')
const CV = doc('CV')

const GATES_PORTAL = link(
  'Cổng nộp hồ sơ sau đại học của Cambridge',
  'https://www.postgraduate.study.cam.ac.uk/',
)

const GATES_CAMBRIDGE: CuratedGuide = {
  countryCode: 'GB',
  title: /gates cambridge/i,
  guide: {
    timeline:
      'Mở đơn tháng 9; hạn theo khoá học, thường đầu tháng 12 hoặc đầu tháng 1; báo kết quả vòng khoa đầu tháng 3, hội đồng xét chọn cuối tháng 3, trao học bổng đầu tháng 4.',
    applyAt: GATES_PORTAL,
    steps: [
      step(
        'Kiểm tra khoá học có được xét',
        'Gates Cambridge dành cho công dân mọi nước ngoài Vương quốc Anh, học PhD, MLitt hoặc khoá sau đại học một năm toàn thời gian tại Cambridge. Không xét MBA, MFin, MASt, PGCE và bậc cử nhân.',
        {
          link: link(
            'Gates Cambridge: điều kiện',
            'https://www.gatescambridge.org/apply/eligibility/',
          ),
        },
      ),
      step(
        'Nộp một đơn chung cho nhập học và học bổng',
        'Không có đơn học bổng riêng. Trên cổng nộp hồ sơ sau đại học của Cambridge, bạn điền phần xin nhập học (khoá học và College) rồi điền mục Gates Cambridge trong phần tài trợ.',
        {
          duration: 'Từ tháng 9 đến hạn tài trợ của khoá học',
          tips: [
            'Hạn nộp ghi ở mục "Course Funding Deadline" trong Course Directory; nếu hạn nhập học của khoá sớm hơn thì phải nộp theo hạn sớm hơn.',
          ],
          link: link(
            'Gates Cambridge: cách nộp',
            'https://www.gatescambridge.org/apply/how-to-apply/',
          ),
        },
      ),
      step(
        'Trả lời bốn câu hỏi tuyển chọn',
        'Bốn câu hỏi ứng với bốn tiêu chí: thành tích học thuật (khoảng 200 từ), lý do chọn khoá học (khoảng 200 từ), cam kết cải thiện cuộc sống của người khác (khoảng 300 từ) và năng lực lãnh đạo (khoảng 300 từ). Ứng viên PhD nộp thêm đề cương nghiên cứu.',
        { tips: ['Dùng ví dụ cụ thể từ trải nghiệm của bạn cho từng tiêu chí.'] },
      ),
      step(
        'Xin thư giới thiệu',
        'Ngoài hai thư giới thiệu học thuật cho hồ sơ nhập học, bạn cần thêm một thư giới thiệu riêng cho Gates Cambridge, nói về việc bạn đáp ứng bốn tiêu chí của học bổng.',
        {
          tips: [
            'Giải thích tiêu chí của học bổng cho người viết thư để thư không lặp lại thư học thuật.',
            'Cả ba thư phải được gửi trước hạn nộp hồ sơ.',
          ],
        },
      ),
      step(
        'Xét chọn',
        'Khoa xếp hạng ứng viên và đề cử lên Gates Cambridge; mọi ứng viên được báo kết quả vòng này, sau đó hội đồng của Gates Cambridge xét chọn. Người được trao học bổng có 72 giờ để nhận.',
        {
          duration: 'Tháng 12 đến đầu tháng 4',
          link: link(
            'Gates Cambridge: lịch tuyển chọn',
            'https://www.gatescambridge.org/apply/timeline/',
          ),
        },
      ),
    ],
    documents: [
      TRANSCRIPTS,
      CV,
      doc('Hai thư giới thiệu học thuật', 'Cho hồ sơ nhập học.'),
      doc('Thư giới thiệu Gates Cambridge', 'Thư thứ ba, viết theo tiêu chí học bổng.'),
      doc('Câu trả lời bốn câu hỏi tuyển chọn', 'Điền trong phần tài trợ của đơn.'),
      optionalDoc('Đề cương nghiên cứu', 'Chỉ với ứng viên PhD.'),
      optionalDoc('Chứng chỉ tiếng Anh', 'Theo yêu cầu của khoá học.'),
    ],
    sources: [
      official('Gates Cambridge: cách nộp', 'https://www.gatescambridge.org/apply/how-to-apply/'),
      official(
        'Gates Cambridge: lịch tuyển chọn',
        'https://www.gatescambridge.org/apply/timeline/',
      ),
      official('Gates Cambridge: điều kiện', 'https://www.gatescambridge.org/apply/eligibility/'),
    ],
  },
}

const CLARENDON_URL = 'https://www.ox.ac.uk/clarendon'

const CLARENDON: CuratedGuide = {
  countryCode: 'GB',
  title: /clarendon/i,
  guide: {
    timeline:
      'Nộp hồ sơ nhập học Oxford trước hạn tháng 12 hoặc tháng 1 của khoá học để được tự động xét.',
    applyAt: link(
      'Tuyển sinh sau đại học Oxford',
      'https://www.ox.ac.uk/admissions/graduate/applying-to-oxford',
    ),
    steps: [
      step(
        'Chọn khoá sau đại học tại Oxford',
        'Clarendon xét mọi khoá thạc sĩ và DPhil, toàn thời gian lẫn bán thời gian, không giới hạn quốc tịch hay ngành học.',
        { link: link('Clarendon Fund', CLARENDON_URL) },
      ),
      step(
        'Nộp hồ sơ nhập học đúng hạn tháng 12 hoặc tháng 1',
        'Không có đơn học bổng riêng: ai nộp hồ sơ nhập học trước hạn tháng 12 hoặc tháng 1 (tuỳ khoá học) đều được tự động xét Clarendon.',
      ),
      step(
        'Chờ kết quả',
        'Học bổng được trao dựa trên thành tích và tiềm năng học thuật, cạnh tranh rất cao; hơn 200 suất mới mỗi năm, gồm học phí và sinh hoạt phí.',
      ),
    ],
    documents: [
      doc(
        'Hồ sơ nhập học Oxford đầy đủ',
        'Theo yêu cầu của khoá học; không cần giấy tờ riêng cho học bổng.',
      ),
    ],
    sources: [
      official('Đại học Oxford: Clarendon Fund', CLARENDON_URL),
      unofficial(
        'Scholars4Dev: Clarendon Fund Scholarships',
        'https://www.scholars4dev.com/clarendon-scholarships-at-university-of-oxford/',
      ),
    ],
  },
}

const GREAT_VIETNAM_URL =
  'https://study-uk.britishcouncil.org/scholarships-funding/great-scholarships/vietnam'

const GREAT: CuratedGuide = {
  countryCode: 'GB',
  title: /^GREAT scholarships?/i,
  guide: {
    timeline: 'Mỗi trường tự đặt hạn nộp, ghi trên trang GREAT Scholarships của trường đó.',
    applyAt: link('Study UK: GREAT Scholarships cho Việt Nam', GREAT_VIETNAM_URL),
    steps: [
      step(
        'Xem danh sách trường cấp cho Việt Nam',
        'GREAT Scholarships cấp ít nhất 10.000 bảng Anh học phí cho khoá thạc sĩ giảng dạy một năm. Trang Việt Nam của Study UK liệt kê các trường tham gia từng năm và khoá học được cấp.',
        { link: link('Study UK: GREAT Scholarships cho Việt Nam', GREAT_VIETNAM_URL) },
      ),
      step(
        'Kiểm tra điều kiện',
        'Bạn phải mang hộ chiếu và thường trú tại Việt Nam, có bằng đại học đủ điều kiện vào khoá sau đại học, đạt yêu cầu tiếng Anh của trường, và có kinh nghiệm làm việc hoặc mối quan tâm rõ ràng với ngành học.',
      ),
      step(
        'Nộp theo hướng dẫn của từng trường',
        'Học bổng do từng trường xét. Vào trang của trường để xem khoá nào được cấp, cách nộp và hạn nộp.',
      ),
    ],
    documents: [
      doc('Hộ chiếu Việt Nam'),
      TRANSCRIPTS,
      doc('Chứng chỉ tiếng Anh', 'Theo yêu cầu của trường.'),
      optionalDoc('Thư mời nhập học', 'Khi trường yêu cầu có trước khi xét học bổng.'),
    ],
    sources: [
      official(
        'Study UK: GREAT Scholarships',
        'https://study-uk.britishcouncil.org/scholarships-funding/great-scholarships',
      ),
      official('Study UK: GREAT Scholarships cho Việt Nam', GREAT_VIETNAM_URL),
      unofficial(
        'Scholars4Dev: GREAT Scholarships',
        'https://www.scholars4dev.com/great-scholarships-in-uk-for-international-students/',
      ),
    ],
  },
}

const UCL_GLOBAL_URL = 'https://www.ucl.ac.uk/scholarships/ucl-global-masters-scholarship'

const UCL_GLOBAL_MASTERS: CuratedGuide = {
  countryCode: 'GB',
  title: /UCL global masters?/i,
  guide: {
    timeline:
      'Hạn nộp vào khoảng đầu tháng 5; giữa tháng 5 trường liên hệ ứng viên vào vòng trong, kết quả thường có cuối tháng 6.',
    applyAt: link('UCL Global Masters Scholarship', UCL_GLOBAL_URL),
    steps: [
      step(
        'Nộp hồ sơ nhập học thạc sĩ toàn thời gian tại UCL',
        'Bạn phải nộp xong hồ sơ nhập học, kể cả thư giới thiệu, cho một khoá thạc sĩ toàn thời gian học trực tiếp tại UCL trước khi xin học bổng. Khoá học từ xa không được xét.',
      ),
      step(
        'Nộp đơn học bổng',
        "Học bổng trị giá 15.000 bảng Anh cho một năm, dành cho sinh viên đóng học phí mức quốc tế có thu nhập gia đình thấp. Cách nộp nằm ở trang International Master's Awards của UCL.",
        { link: link('UCL Global Masters Scholarship', UCL_GLOBAL_URL) },
      ),
      step(
        'Nộp bằng chứng tài chính khi được yêu cầu',
        'Ứng viên vào vòng trong phải nộp giấy tờ chứng minh hoàn cảnh tài chính. Học bổng xét theo nhu cầu tài chính.',
        { duration: 'Giữa tháng 5 đến cuối tháng 6' },
      ),
    ],
    documents: [
      doc('Hồ sơ nhập học UCL đã nộp đủ', 'Bao gồm thư giới thiệu.'),
      doc('Giấy tờ chứng minh thu nhập gia đình', 'Nộp khi được vào vòng trong.'),
    ],
    sources: [official('UCL: Global Masters Scholarship', UCL_GLOBAL_URL)],
  },
}

const KTH_URL =
  'https://www.kth.se/en/studies/master/admissions/scholarships/kth-scholarship-1.72827'

const KTH: CuratedGuide = {
  countryCode: 'SE',
  title: /^KTH scholarship/i,
  guide: {
    timeline:
      'Mở đơn 1/12, đóng 15/1; hạn nộp giấy tờ trên universityadmissions.se là 1/2; công bố kết quả 1/4.',
    applyAt: link('KTH Scholarship', KTH_URL),
    steps: [
      step(
        'Nộp hồ sơ thạc sĩ KTH trên universityadmissions.se',
        'Bạn phải đăng ký một chương trình thạc sĩ của KTH làm nguyện vọng 1 và đóng phí xét tuyển. Chương trình ở nguyện vọng 2 đến 4 không được xét học bổng.',
        {
          link: link('University Admissions Sweden', 'https://www.universityadmissions.se/'),
          tips: ['Chương trình liên kết Erasmus+ và EIT không thuộc diện học bổng này.'],
        },
      ),
      step(
        'Điền đơn học bổng trên trang KTH',
        'Khi đơn mở, điền mẫu trên trang KTH Scholarship. Không cần nộp thêm giấy tờ; KTH dùng hồ sơ bạn đã nộp trên universityadmissions.se.',
        {
          duration: '1/12 đến 15/1',
          tips: [
            'Trong đơn bạn cần nêu sẽ đóng góp gì cho phát triển bền vững với bằng thạc sĩ của KTH.',
          ],
        },
      ),
      step(
        'Chờ kết quả',
        'Học bổng xét song song với tuyển sinh, dựa trên điểm, thứ hạng trường đại học đã học, kinh nghiệm nghiên cứu hoặc làm việc liên quan và động lực về phát triển bền vững. Học bổng miễn toàn bộ học phí, không gồm sinh hoạt phí.',
        { duration: 'Kết quả 1/4' },
      ),
    ],
    documents: [
      doc('Hồ sơ tuyển sinh trên universityadmissions.se', 'Nộp đủ giấy tờ trước 1/2.'),
      doc('Đơn học bổng KTH', 'Mẫu trực tuyến trên trang KTH.'),
    ],
    sources: [
      official('KTH: KTH Scholarship', KTH_URL),
      unofficial(
        'Scholarships Corner: KTH Scholarship',
        'https://scholarshipscorner.website/kth-scholarship-sweden/',
      ),
    ],
  },
}

const ISTA_URL = 'https://phd.pages.ist.ac.at/phd-application-admission/'

const ISTA_PHD: CuratedGuide = {
  countryCode: 'AT',
  title: /institute of science and technology austria|\bISTA\b/i,
  guide: {
    timeline:
      'Cổng nộp mở từ nửa sau tháng 10 đến đầu tháng 1; báo kết quả vòng hồ sơ đầu tháng 3, phỏng vấn cuối tháng 2 đến đầu tháng 3, trả lời thư mời trước 15/4, nhập học 15/9.',
    applyAt: link('ISTA: tuyển sinh PhD', ISTA_URL),
    steps: [
      step(
        'Tìm hiểu các nhóm nghiên cứu',
        'ISTA nhận người có bằng cử nhân hoặc thạc sĩ ngành sinh học, hoá học, khoa học thần kinh, toán, khoa học máy tính, vật lý, khoa học dữ liệu và ngành gần. Trong đơn bạn nêu tối đa ba nhóm nghiên cứu muốn tham gia.',
        {
          tips: ['Chỉ các nhóm có tên trên cổng nộp hồ sơ mới nhận nghiên cứu sinh trong đợt đó.'],
        },
      ),
      step(
        'Tạo tài khoản và điền đơn trực tuyến',
        'ISTA tuyển mỗi năm một đợt và chỉ nhận hồ sơ qua cổng trực tuyến. Điền đơn bằng trình duyệt trên máy tính; thiết bị di động không được hỗ trợ.',
        {
          duration: 'Nửa sau tháng 10 đến đầu tháng 1',
          tips: ['Email kích hoạt và mã đăng nhập hay rơi vào thư rác.'],
          link: link('ISTA: tuyển sinh PhD', ISTA_URL),
        },
      ),
      step(
        'Nhờ người giới thiệu gửi thư',
        'Người giới thiệu gửi thư trực tiếp trên hệ thống, hạn chậm hơn hạn nộp đơn vài ngày. Thư từ giảng viên, nhà khoa học được ưu tiên; chấp nhận một thư từ doanh nghiệp.',
      ),
      step(
        'Phỏng vấn và nhận kết quả',
        'Ứng viên vào vòng trong được phỏng vấn, phần lớn trực tuyến. Thư mời được gửi sau đợt phỏng vấn.',
        { duration: 'Cuối tháng 2 đến 15/4' },
      ),
    ],
    documents: [
      CV,
      doc('Statement of purpose', 'Nêu kinh nghiệm nghiên cứu, động lực và kỹ năng liên quan.'),
      doc('Câu trả lời các câu hỏi bổ sung', 'Mỗi câu 5 đến 8 dòng, điền trong đơn.'),
      doc('Bảng điểm đại học', 'Bằng tiếng Anh, kèm bản gốc.'),
      doc('Thư giới thiệu', 'Do người giới thiệu gửi qua hệ thống.'),
    ],
    sources: [
      official('ISTA: tuyển sinh PhD', ISTA_URL),
      unofficial(
        'Scholars4Dev: ISTA PhD Program',
        'https://www.scholars4dev.com/ista-fully-funded-phd-program-austria/',
      ),
    ],
  },
}

const JJWBGSP_URL = 'https://www.worldbank.org/en/programs/scholarships/jj-wbgsp'

export const JJ_WBGSP: CuratedGuide = {
  // Tenable at universities in many countries
  countryCode: null,
  title: /joint japan.*world bank/i,
  guide: {
    timeline:
      'Hai đợt mỗi năm: đợt 1 khoảng giữa tháng 1 đến cuối tháng 2, đợt 2 khoảng cuối tháng 3 đến cuối tháng 5.',
    applyAt: link('Ngân hàng Thế giới: JJ/WBGSP', JJWBGSP_URL),
    steps: [
      step(
        'Kiểm tra điều kiện',
        'Bạn phải là công dân nước đang phát triển trong danh sách của chương trình, có bằng cử nhân từ ít nhất 3 năm trước hạn nộp, đang làm việc toàn thời gian và có ít nhất 3 năm kinh nghiệm được trả lương trong lĩnh vực phát triển, tích luỹ trong 6 năm gần nhất.',
        {
          tips: ['Danh sách nước đủ điều kiện được cập nhật mỗi đợt tuyển.'],
          link: link('Ngân hàng Thế giới: JJ/WBGSP', JJWBGSP_URL),
        },
      ),
      step(
        'Xin nhập học một chương trình thạc sĩ tham gia',
        'Học bổng chỉ cấp cho các chương trình thạc sĩ tham gia JJ/WBGSP. Bạn phải được nhận học vô điều kiện (trừ điều kiện tài chính) vào một chương trình ở ngoài nước mình.',
      ),
      step(
        'Được trường đưa vào danh sách rút gọn',
        'Đường dẫn đơn học bổng chỉ được gửi cho ứng viên đã trúng tuyển và được trường xác nhận đủ điều kiện. Hãy hỏi trực tiếp chương trình bạn nộp.',
      ),
      step(
        'Nộp đơn học bổng trong đợt mở',
        'Điền đơn trực tuyến theo Application Guidelines của đợt, tải thư nhập học và các giấy tờ được yêu cầu trước hạn.',
        { duration: 'Theo đợt 1 hoặc đợt 2' },
      ),
      step(
        'Xét chọn',
        'Hai người chấm độc lập cho điểm theo: kinh nghiệm chuyên môn (30%), thư giới thiệu chuyên môn (30%), cam kết với đất nước (30%) và nền tảng học vấn (10%). Người nhận học bổng cam kết về nước sau khi tốt nghiệp.',
      ),
    ],
    documents: [
      doc('Thư nhập học vô điều kiện', 'Từ một chương trình thạc sĩ tham gia JJ/WBGSP.'),
      doc('Bằng cử nhân', 'Cấp từ ít nhất 3 năm trước hạn nộp.'),
      doc('Bằng chứng việc làm', 'Ít nhất 3 năm trong lĩnh vực phát triển.'),
      doc('Thư giới thiệu chuyên môn'),
    ],
    sources: [official('Ngân hàng Thế giới: JJ/WBGSP', JJWBGSP_URL)],
  },
}

export const UNIVERSITY_CURATED_GUIDES: CuratedGuide[] = [
  GATES_CAMBRIDGE,
  CLARENDON,
  GREAT,
  UCL_GLOBAL_MASTERS,
  KTH,
  ISTA_PHD,
  JJ_WBGSP,
]
