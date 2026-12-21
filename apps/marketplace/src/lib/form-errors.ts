import { toast } from 'sonner'

import { ApiClientError } from '@/lib/api-error'

import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'

/**
 * Maps backend validation errors onto form fields.
 * Errors for fields the form does not render are toasted so they are never lost;
 * errors without `errors[]` are already toasted by the global MutationCache handler.
 */
export function applyFieldErrors<TValues extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<TValues>,
  fields: readonly Path<TValues>[],
) {
  if (!(error instanceof ApiClientError)) return
  for (const fieldError of error.errors) {
    const field = fields.find((name) => name === fieldError.field)
    if (field) setError(field, { message: fieldError.message })
    else toast.error(fieldError.message)
  }
}
