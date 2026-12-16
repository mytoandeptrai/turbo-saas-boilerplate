import {
  LaborAgencyStatus,
  LaborProgramType,
  LaborSourceType,
} from '@/modules/labor-export/domain/enums/labor.enums'

export interface LaborProgramSource {
  url: string
  /** Stable identity, so a re-crawl always updates the same record */
  slug: string
  /** ISO 3166-1 alpha-2 */
  country: string
  name: string
  programType: LaborProgramType
  sourceType: LaborSourceType
  /** Body running the programme, when the page itself does not name it */
  operator?: string
}

const COLAB = 'Trung tâm Lao động ngoài nước (COLAB), Bộ Nội vụ'

/**
 * One page per programme. DOLAB (dolab.gov.vn) refuses connections from
 * outside Vietnam and several destination governments block crawlers, so
 * the catalogue holds the pages that can actually be fetched.
 */
export const LABOR_PROGRAM_SOURCES: LaborProgramSource[] = [
  {
    url: 'https://colab.moha.gov.vn/tin-tuc/642/Cac-quy-dinh-dieu-kien-doi-voi-nguoi-lao-dong-khi-tham-gia-chuong-trinh.aspx',
    slug: 'kr-eps',
    country: 'KR',
    name: 'Chương trình EPS Hàn Quốc',
    programType: LaborProgramType.GOVERNMENT,
    sourceType: LaborSourceType.OFFICIAL,
    operator: COLAB,
  },
  {
    url: 'https://colab.moha.gov.vn/tin-tuc/1310/Cach-thuc-tham-gia-chuong-trinh-Nam.aspx',
    slug: 'jp-im-japan',
    country: 'JP',
    name: 'Thực tập sinh kỹ thuật IM Japan',
    programType: LaborProgramType.GOVERNMENT,
    sourceType: LaborSourceType.OFFICIAL,
    operator: COLAB,
  },
  {
    url: 'https://colab.moha.gov.vn/tin-tuc/708/Dieu-kien-tham-gia-chuong-trinh.aspx',
    slug: 'de-dieu-duong-vien',
    country: 'DE',
    name: 'Điều dưỡng viên CHLB Đức',
    programType: LaborProgramType.GOVERNMENT,
    sourceType: LaborSourceType.OFFICIAL,
    operator: COLAB,
  },
  {
    url: 'https://www.ssw.go.jp/vi/about/sswv/',
    slug: 'jp-ky-nang-dac-dinh',
    country: 'JP',
    name: 'Kỹ năng đặc định (Tokutei Ginou)',
    programType: LaborProgramType.PRIVATE,
    sourceType: LaborSourceType.OFFICIAL,
  },
  {
    url: 'https://vieclamdailoan.com/xuat-khau-lao-dong-dai-loan',
    slug: 'tw-lao-dong-pho-thong',
    country: 'TW',
    name: 'Lao động phổ thông tại Đài Loan',
    programType: LaborProgramType.PRIVATE,
    sourceType: LaborSourceType.THIRD_PARTY,
  },
]

export interface JobOrderSource {
  /** Shown as the origin of every order taken from this source */
  name: string
  sourceType: LaborSourceType
  listingUrl: string
  /** `html`: anchors of a listing page; `sitemap`: `<url>` entries, newest first */
  listingKind: 'html' | 'sitemap'
  /** Job-order pages among the links of the listing */
  linkPattern: RegExp
  /** Keeps only the links whose text matches, for listings mixing in other news */
  titlePattern?: RegExp
  /** Destination country when every order of the source shares it */
  country?: string
  /** Sending organisation when the source is one organisation's own site */
  agencyName?: string
}

export const JOB_ORDER_SOURCES: JobOrderSource[] = [
  {
    name: 'Trung tâm Lao động ngoài nước (COLAB)',
    sourceType: LaborSourceType.OFFICIAL,
    listingUrl: 'https://colab.moha.gov.vn/',
    listingKind: 'html',
    linkPattern: /^https:\/\/colab\.moha\.gov\.vn\/tin-tuc\/\d+\//,
    titlePattern: /tiếp nhận hồ sơ.*làm việc|tuyển chọn.*làm việc/i,
    agencyName: 'Trung tâm Lao động ngoài nước (COLAB)',
  },
  {
    name: 'topdonhang.com',
    sourceType: LaborSourceType.THIRD_PARTY,
    listingUrl: 'https://topdonhang.com/don-hang/',
    listingKind: 'html',
    linkPattern: /^https:\/\/topdonhang\.com\/don-hang-[^/]+\/$/,
    country: 'JP',
  },
  {
    name: 'vieclamdailoan.com',
    sourceType: LaborSourceType.THIRD_PARTY,
    listingUrl: 'https://vieclamdailoan.com/sitemap.xml',
    listingKind: 'sitemap',
    linkPattern: /^https:\/\/vieclamdailoan\.com\/don-hang-dai-loan\/don-hang-[^/]+$/,
    country: 'TW',
  },
]

export interface AgencyRegistrySource {
  /** Identity of the list within the crawl feed */
  url: string
  registry: string
  /** ISO 3166-1 alpha-2 country the listed organisations may send workers to */
  country: string
  /** Page linking to the current file, whose name changes with every revision */
  indexUrl: string
  /** The file among the links of the index page */
  filePattern: RegExp
  status: LaborAgencyStatus
}

const OTIT_INDEX = 'https://www.otit.go.jp/system/sender/list_sender/'

/**
 * Vietnamese sending organisations approved for Japan's technical intern
 * training, published by Japan's Organization for Technical Intern Training.
 */
export const AGENCY_REGISTRY_SOURCES: AgencyRegistrySource[] = [
  {
    url: `${OTIT_INDEX}#vietnam-approved`,
    registry: 'OTIT',
    country: 'JP',
    indexUrl: OTIT_INDEX,
    filePattern: /\/\d+r?_VNM\.pdf$/,
    status: LaborAgencyStatus.LISTED,
  },
  {
    url: `${OTIT_INDEX}#vietnam-removed`,
    registry: 'OTIT',
    country: 'JP',
    indexUrl: OTIT_INDEX,
    filePattern: /\/\d+r?_VNM2\.pdf$/,
    status: LaborAgencyStatus.REMOVED,
  },
]
