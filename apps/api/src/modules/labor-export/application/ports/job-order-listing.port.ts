import type { JobOrderSource } from '@/modules/labor-export/application/ports/labor-source-catalog'

/** Reads the listing page of a job-order source. */
export interface JobOrderListing {
  /** URLs of the source's current job-order pages, newest first, at most `limit`. */
  list(source: JobOrderSource, limit: number): Promise<string[]>
}

export const JOB_ORDER_LISTING = Symbol('JOB_ORDER_LISTING')
