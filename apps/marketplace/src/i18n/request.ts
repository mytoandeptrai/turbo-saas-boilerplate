import { getRequestConfig } from 'next-intl/server'
import { cookies, headers } from 'next/headers'

import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE } from './config'

import type { Locale } from './config'

/** Locale comes from the cookie, then the browser language; URLs stay unprefixed */
async function resolveLocale(): Promise<Locale> {
  const stored = (await cookies()).get(LOCALE_COOKIE)?.value
  if (isLocale(stored)) return stored
  const accepted = (await headers()).get('accept-language') ?? ''
  return accepted.toLowerCase().startsWith('vi') ? 'vi' : DEFAULT_LOCALE
}

export default getRequestConfig(async () => {
  const locale = await resolveLocale()
  const messages = (await import(`../../messages/${locale}.json`)) as {
    default: Record<string, Record<string, string>>
  }
  return { locale, messages: messages.default, timeZone: 'Asia/Ho_Chi_Minh' }
})
