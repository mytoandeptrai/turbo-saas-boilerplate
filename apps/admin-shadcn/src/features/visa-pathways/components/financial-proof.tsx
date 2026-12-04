import { formatMoney } from '@/features/scholarships/format'
import { formatVnd } from '@/features/visa-pathways/format'

import type { VisaPathway } from '@/features/visa-pathways/format'

/** Proof of funds in the authority's own currency, with the VND equivalent. */
export function FinancialProof({ pathway }: { pathway: VisaPathway }) {
  const { financialProof, financialProofMinVnd, financialProofAlternative } = pathway
  if (financialProofMinVnd <= 0) {
    return (
      <span className="text-slate-600">
        Không nêu mức cố định
        {financialProofAlternative && (
          <span className="block text-xs text-slate-500">{financialProofAlternative}</span>
        )}
      </span>
    )
  }
  return (
    <span className="tabular-nums">
      {financialProof && financialProof.currency !== 'VND' && (
        <>
          <span className="font-semibold text-slate-900">
            {formatMoney(financialProof.amount, financialProof.currency)}
          </span>
          <span className="text-slate-500"> ≈ </span>
        </>
      )}
      <span className={financialProof ? 'text-slate-700' : 'font-semibold text-slate-900'}>
        {formatVnd(financialProofMinVnd)}
      </span>
      {financialProofAlternative && (
        <span className="block text-xs text-slate-500">hoặc {financialProofAlternative}</span>
      )}
    </span>
  )
}
