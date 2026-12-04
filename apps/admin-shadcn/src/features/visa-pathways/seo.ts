import { countryName } from '@/features/scholarships/format'
import { CATEGORY_LABELS, formatAgeRange, formatVnd } from '@/features/visa-pathways/format'

import type { VisaPathway } from '@/features/visa-pathways/format'

export function visaTitle(pathway: VisaPathway): string {
  return `Visa ${countryName(pathway.country)} ${pathway.visaSubclass}`
}

export function visaDescription(pathway: VisaPathway): string {
  const facts = [
    `${CATEGORY_LABELS[pathway.category]} tại ${countryName(pathway.country)}`,
    `độ tuổi ${formatAgeRange(pathway.minAge, pathway.maxAge).toLowerCase()}`,
    pathway.guide?.fee && `lệ phí ${pathway.guide.fee}`,
    pathway.guide?.processingTime && `thời gian xử lý ${pathway.guide.processingTime}`,
  ].filter(Boolean)
  return `Hướng dẫn từng bước xin ${visaTitle(pathway)} cho người Việt: ${facts.join(', ')}. Kèm danh sách giấy tờ, cách điền form và nguồn chính thức.`
}

/** Questions answered from the pathway's own data; a fact that is missing gets no question. */
export function visaFaq(pathway: VisaPathway): { question: string; answer: string }[] {
  const name = visaTitle(pathway)
  const { guide } = pathway
  const required = guide?.documents.filter((document) => document.required) ?? []

  return [
    {
      question: `Ai đủ điều kiện xin ${name}?`,
      answer: [
        `Độ tuổi: ${formatAgeRange(pathway.minAge, pathway.maxAge)}.`,
        pathway.educationMin && `Học vấn: ${pathway.educationMin}.`,
        pathway.englishRequirement && `Ngoại ngữ: ${pathway.englishRequirement}.`,
      ]
        .filter(Boolean)
        .join(' '),
    },
    ...(pathway.financialProofMinVnd > 0
      ? [
          {
            question: `Cần chứng minh tài chính bao nhiêu khi xin ${name}?`,
            answer: `Tối thiểu khoảng ${formatVnd(pathway.financialProofMinVnd)}.${
              pathway.financialProofAlternative ? ` ${pathway.financialProofAlternative}` : ''
            }`,
          },
        ]
      : []),
    ...(guide?.fee ? [{ question: `Lệ phí ${name} là bao nhiêu?`, answer: guide.fee }] : []),
    ...(guide?.processingTime
      ? [{ question: `${name} xử lý trong bao lâu?`, answer: guide.processingTime }]
      : []),
    ...(required.length > 0
      ? [
          {
            question: `Xin ${name} cần những giấy tờ gì?`,
            answer: required.map((document) => document.name).join('; '),
          },
        ]
      : []),
  ]
}
