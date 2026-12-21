import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import * as z from 'zod'

import { applyFieldErrors } from '@/lib/form-errors'

const businessProfileSchema = z.object({
  name: z.string().trim().min(1).max(80),
  category: z.string().max(60),
  description: z.string().max(500),
})

export type BusinessProfileValues = z.infer<typeof businessProfileSchema>

const FIELDS = ['name', 'category', 'description'] as const

/** Shared by business registration and the profile editor: same fields, same rules */
export function useBusinessProfileForm(defaultValues: BusinessProfileValues) {
  const form = useForm<BusinessProfileValues>({
    resolver: zodResolver(businessProfileSchema),
    defaultValues,
  })

  return {
    ...form,
    applyServerErrors: (error: unknown) => applyFieldErrors(error, form.setError, FIELDS),
  }
}
