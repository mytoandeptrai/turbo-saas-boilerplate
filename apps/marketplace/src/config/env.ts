import { createEnv } from '@t3-oss/env-nextjs'
import { z } from 'zod'

const flag = z
  .enum(['true', 'false'])
  .optional()
  .default('false')
  .transform((value) => value === 'true')

export const env = createEnv({
  server: {},
  client: {
    NEXT_PUBLIC_APP_NAME: z.string().optional().default('Agent Data Marketplace'),
    NEXT_PUBLIC_APP_URL: z.url().optional().default('http://localhost:8081'),
    NEXT_PUBLIC_API_URL: z.url().optional().default('http://localhost:3000'),
    NEXT_PUBLIC_FEATURE_ECOMMERCE: flag,
    NEXT_PUBLIC_FEATURE_CREDITS: flag,
    NEXT_PUBLIC_FEATURE_SOURCING: flag,
    NEXT_PUBLIC_FEATURE_MULTI_MERCHANT: flag,
    NEXT_PUBLIC_FEATURE_ACCOUNTING: flag,
  },
  shared: {
    NODE_ENV: z.enum(['development', 'test', 'production']),
  },
  runtimeEnv: {
    NODE_ENV: process.env.NODE_ENV,
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_FEATURE_ECOMMERCE: process.env.NEXT_PUBLIC_FEATURE_ECOMMERCE,
    NEXT_PUBLIC_FEATURE_CREDITS: process.env.NEXT_PUBLIC_FEATURE_CREDITS,
    NEXT_PUBLIC_FEATURE_SOURCING: process.env.NEXT_PUBLIC_FEATURE_SOURCING,
    NEXT_PUBLIC_FEATURE_MULTI_MERCHANT: process.env.NEXT_PUBLIC_FEATURE_MULTI_MERCHANT,
    NEXT_PUBLIC_FEATURE_ACCOUNTING: process.env.NEXT_PUBLIC_FEATURE_ACCOUNTING,
  },
})
