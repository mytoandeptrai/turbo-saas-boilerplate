import { z } from 'zod'

/**
 * Environment variable schema definition
 *
 * Uses Zod for type-safe environment variable validation
 */
export const envSchema = z.object({
  // Application environment
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),

  // Application port
  PORT: z
    .string()
    .default('3000')
    .transform((value) => Number.parseInt(value, 10))
    .refine((value) => value > 0 && value < 65_536, {
      message: 'PORT must be between 1 and 65535',
    }),

  // Database connection string
  DATABASE_URL: z.url().default('postgres://postgres:postgres@localhost:5432/vsa_m_nest'),

  // Database connection pool configuration
  DB_POOL_MAX: z
    .string()
    .default('20')
    .transform((value) => Number.parseInt(value, 10))
    .refine((value) => value > 0 && value <= 100, {
      message: 'DB_POOL_MAX must be between 1 and 100',
    }),

  DB_POOL_MIN: z
    .string()
    .default('5')
    .transform((value) => Number.parseInt(value, 10))
    .refine((value) => value >= 0 && value <= 50, {
      message: 'DB_POOL_MIN must be between 0 and 50',
    }),

  DB_POOL_IDLE_TIMEOUT: z
    .string()
    .default('30000')
    .transform((value) => Number.parseInt(value, 10))
    .refine((value) => value >= 1000, {
      message: 'DB_POOL_IDLE_TIMEOUT must be at least 1000ms',
    }),

  DB_POOL_CONNECTION_TIMEOUT: z
    .string()
    .default('10000')
    .transform((value) => Number.parseInt(value, 10))
    .refine((value) => value >= 1000, {
      message: 'DB_POOL_CONNECTION_TIMEOUT must be at least 1000ms',
    }),

  // JWT configuration
  JWT_SECRET: z
    .string()
    .min(32, {
      message: 'JWT_SECRET must be at least 32 characters long (use a randomly generated key)',
    })
    .default('your-secret-key-change-me-in-production-min-32-chars'),

  JWT_EXPIRES_IN: z
    .string()
    .default('15m')
    .refine((value) => /^\d+[smhd]$/.test(value), {
      message: 'JWT_EXPIRES_IN format is invalid (e.g. 60s, 15m, 2h, 7d)',
    }),

  JWT_REFRESH_EXPIRES_IN: z
    .string()
    .default('7d')
    .refine((value) => /^\d+[smhd]$/.test(value), {
      message: 'JWT_REFRESH_EXPIRES_IN format is invalid (e.g. 60s, 15m, 2h, 7d)',
    }),

  // CORS configuration
  ALLOWED_ORIGINS: z
    .string()
    .optional()
    .transform((value) =>
      value
        ?.split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    ),

  // Redis configuration (supports redis:// and rediss:// for TLS encrypted connections)
  REDIS_URL: z
    .string()
    .refine((value) => /^rediss?:\/\/.+/.test(value), {
      message: 'REDIS_URL must start with redis:// or rediss://',
    })
    .default('redis://localhost:6379'),

  REDIS_TTL: z
    .string()
    .default('3600')
    .transform((value) => Number.parseInt(value, 10))
    .refine((value) => value > 0, {
      message: 'REDIS_TTL must be greater than 0',
    }),

  // API base URL (used as the type URI for RFC 9457 Problem Details)
  API_BASE_URL: z.url().default('https://api.example.com'),

  // OAuth configuration (optional; OAuth login is disabled when not set)
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GITHUB_CLIENT_ID: z.string().optional(),
  GITHUB_CLIENT_SECRET: z.string().optional(),
  OAUTH_CALLBACK_BASE_URL: z.url().default('http://localhost:3000/api/auth/oauth'),
  FRONTEND_URL: z.url().default('http://localhost:3001'),

  // Rate limiting configuration (tighten in production; no limit if unset in local/CI)
  THROTTLE_TTL: z
    .string()
    .default('60000')
    .transform((value) => Number.parseInt(value, 10))
    .refine((value) => value > 0, { message: 'THROTTLE_TTL must be greater than 0' }),

  THROTTLE_LIMIT: z
    .string()
    .default('100000')
    .transform((value) => Number.parseInt(value, 10))
    .refine((value) => value > 0, { message: 'THROTTLE_LIMIT must be greater than 0' }),

  // Scholarship ingestion: primary LLM provider (OpenAI-compatible endpoint)
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_BASE_URL: z.url().default('https://generativelanguage.googleapis.com/v1beta/openai'),
  GEMINI_MODEL: z.string().default('gemini-3-flash-preview'),

  // Scholarship ingestion: fallback LLM provider (DeepSeek via an OpenAI-compatible endpoint)
  AGNES_API_KEY: z.string().optional(),
  LLM_BASE_URL: z.url().default('https://opencode.ai/inference/go/openai/v1'),
  LLM_MODEL: z.string().default('deepseek-v4.1-flash'),
  // Scholarship ingestion: further fallbacks, tried in this order after the two above
  COARENA_API_KEY: z.string().optional(),
  COARENA_BASE_URL: z.url().default('https://coarena.ai/api/v1'),
  COARENA_MODEL: z.string().default('deepseek-v4-1-flash-1017'),
  CROWLLM_API_KEY: z.string().optional(),
  CROWLLM_BASE_URL: z.url().default('https://crowllm.com/v1'),
  CROWLLM_MODEL: z.string().default('deepseek-v4-flash-0731:free'),
  NUMES_API_KEY: z.string().optional(),
  NUMES_BASE_URL: z.url().default('https://api.numes.ai/api/v1'),
  NUMES_MODEL: z.string().default('deepseek/deepseek-v4.1-flash:free'),

  // Run the full crawl every day at 02:00 Vietnam time; off unless set to "true"
  SCHEDULED_CRAWL_ENABLED: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),

  LLM_TIMEOUT_MS: z
    .string()
    .default('250000')
    .transform((value) => Number.parseInt(value, 10))
    .refine((value) => value >= 1000, { message: 'LLM_TIMEOUT_MS must be at least 1000ms' }),

  // VND per one unit of each currency, e.g. "USD:26000,EUR:30000"
  EXCHANGE_RATES_VND: z
    .string()
    .default(
      'USD:26000,EUR:30000,GBP:35000,AUD:17500,CAD:19000,JPY:170,KRW:18,TWD:820,HUF:78,CNY:3650,SGD:20000',
    )
    .transform((value) =>
      Object.fromEntries(
        value
          .split(',')
          .map((pair) => pair.trim())
          .filter(Boolean)
          .map((pair) => {
            const [currency = '', rate = ''] = pair.split(':')
            return [currency.trim().toUpperCase(), Number(rate)] as const
          }),
      ),
    )
    .refine(
      (rates) =>
        Object.entries(rates).every(
          ([currency, rate]) => /^[A-Z]{3}$/.test(currency) && Number.isFinite(rate) && rate > 0,
        ),
      { message: 'EXCHANGE_RATES_VND must look like "USD:26000,EUR:30000"' },
    ),
})

/**
 * Environment variable type
 */
export type Env = z.infer<typeof envSchema>

/**
 * Validate environment variables
 *
 * @throws {z.ZodError} if environment variable validation fails
 */
export function validateEnv(config: Record<string, unknown>): Env {
  try {
    return envSchema.parse(config)
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues
        .map((error_: z.core.$ZodIssue) => `${error_.path.join('.')}: ${error_.message}`)
        .join('\n')

      throw new Error(
        `Environment variable validation failed:\n${errorMessages}\n\nPlease check your .env file or environment variable configuration`,
        { cause: error },
      )
    }
    throw error
  }
}
