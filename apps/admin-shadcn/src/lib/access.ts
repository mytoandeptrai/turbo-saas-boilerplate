import { hasRequiredRole, ROLES } from '@/lib/rbac'

import type { RoleType } from '@/lib/rbac'

/** Portal sections open to visitors */
const PUBLIC_SECTIONS = [
  '/scholarships',
  '/programs',
  '/visa-pathways',
  '/xuat-khau-lao-dong',
  '/gioi-thieu',
  '/lien-he',
  '/chinh-sach-bao-mat',
  '/dieu-khoan-su-dung',
]

/** Sections open to any signed-in account; everything else is the admin console */
const ACCOUNT_SECTIONS = ['/settings']

function isWithin(pathname: string, sections: string[]): boolean {
  return sections.some((section) => pathname === section || pathname.startsWith(`${section}/`))
}

/** Files crawlers and link previews fetch without a session */
const PUBLIC_FILES =
  /^\/(?:robots\.txt|sitemap\.xml|manifest\.webmanifest|icon\.svg|apple-icon\.png|logo\.png|icon-(?:192|512|maskable-512)\.png|opengraph-image(?:-[\w-]+)?)$/

export function isPublicPath(pathname: string): boolean {
  return pathname === '/' || PUBLIC_FILES.test(pathname) || isWithin(pathname, PUBLIC_SECTIONS)
}

/** Whether an account with `role` can open `pathname` without hitting a 404. */
export function canOpen(role: RoleType | null | undefined, pathname: string): boolean {
  return (
    hasRequiredRole(role, ROLES.ADMIN) ||
    isPublicPath(pathname) ||
    isWithin(pathname, ACCOUNT_SECTIONS)
  )
}
