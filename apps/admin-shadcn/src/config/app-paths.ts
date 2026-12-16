// Single source of truth for all Next.js route paths

import {
  BotIcon,
  GraduationCapIcon,
  UsersIcon,
  ShieldCheckIcon,
  ListChecksIcon,
  LogInIcon,
  SettingsIcon,
} from 'lucide-react'

import { ROLES } from '@/lib/rbac'

import type { RoleType } from '@/lib/rbac'
import type { LucideIcon } from 'lucide-react'

export const appPaths = {
  home: {
    href: '/',
  },
  scholarships: {
    href: '/scholarships',
    label: 'Học bổng',
    detail: { getHref: (slug: string) => `/scholarships/${encodeURIComponent(slug)}` },
    country: { getHref: (countrySlug: string) => `/scholarships/quoc-gia/${countrySlug}` },
  },
  programs: {
    href: '/scholarships?view=programs',
    label: 'Chương trình',
    detail: { getHref: (id: string) => `/programs/${id}` },
  },
  visaPathways: {
    href: '/visa-pathways',
    label: 'Lộ trình visa',
    detail: { getHref: (slug: string) => `/visa-pathways/${slug}` },
    country: { getHref: (countrySlug: string) => `/visa-pathways/quoc-gia/${countrySlug}` },
  },
  laborExport: {
    href: '/xuat-khau-lao-dong',
    label: 'Xuất khẩu lao động',
    programs: {
      getHref: (slug: string) => `/xuat-khau-lao-dong/chuong-trinh/${slug}`,
    },
    jobOrders: {
      href: '/xuat-khau-lao-dong/don-hang',
      label: 'Đơn hàng',
      getHref: (id: string) => `/xuat-khau-lao-dong/don-hang/${id}`,
    },
    agencies: {
      href: '/xuat-khau-lao-dong/tra-cuu-cong-ty',
      label: 'Tra cứu công ty phái cử',
    },
  },
  about: {
    href: '/gioi-thieu',
    label: 'Giới thiệu',
  },
  contact: {
    href: '/lien-he',
    label: 'Liên hệ',
  },
  privacy: {
    href: '/chinh-sach-bao-mat',
    label: 'Chính sách bảo mật',
  },
  terms: {
    href: '/dieu-khoan-su-dung',
    label: 'Điều khoản sử dụng',
  },
  crawlers: {
    href: '/crawlers',
    label: 'Crawlers',
  },
  auth: {
    register: {
      getHref: (redirectTo?: string | null) =>
        `/register${redirectTo ? `?redirectTo=${encodeURIComponent(redirectTo)}` : ''}`,
    },
    login: {
      getHref: (redirectTo?: string | null) =>
        `/login${redirectTo ? `?redirectTo=${encodeURIComponent(redirectTo)}` : ''}`,
    },
  },
  users: {
    href: '/users',
    label: 'Users',
  },
  roles: {
    href: '/roles',
    label: 'Roles',
  },
  loginLogs: {
    href: '/login-logs',
    label: 'Login Logs',
  },
  auditLogs: {
    href: '/audit-logs',
    label: 'Audit Logs',
  },
  settings: {
    href: '/settings',
    label: 'Settings',
    general: { href: '/settings/general', label: 'General' },
    sessions: { href: '/settings/sessions', label: 'Sessions' },
  },
} as const

export type NavItem = {
  title: string
  url: string
  icon: LucideIcon
  isActive?: boolean
  requiredRole?: RoleType
  items?: { title: string; url: string }[]
}

export const managementNavItems: NavItem[] = [
  {
    title: 'Crawlers',
    url: appPaths.crawlers.href,
    icon: BotIcon,
    requiredRole: ROLES.ADMIN,
  },
  {
    title: 'Cổng du học',
    url: appPaths.scholarships.href,
    icon: GraduationCapIcon,
  },
  {
    title: 'Users',
    url: appPaths.users.href,
    icon: UsersIcon,
    requiredRole: 'ADMIN',
  },
  {
    title: 'Roles',
    url: appPaths.roles.href,
    icon: ShieldCheckIcon,
    requiredRole: 'ADMIN',
  },
  {
    title: 'Audit Logs',
    url: appPaths.auditLogs.href,
    icon: ListChecksIcon,
    requiredRole: 'ADMIN',
  },
  {
    title: 'Login Logs',
    url: appPaths.loginLogs.href,
    icon: LogInIcon,
    requiredRole: 'ADMIN',
  },
]

export const settingsNavItems: NavItem[] = [
  {
    title: 'Settings',
    url: appPaths.settings.general.href,
    icon: SettingsIcon,
    items: [
      { title: 'General', url: appPaths.settings.general.href },
      { title: 'Sessions', url: appPaths.settings.sessions.href },
    ],
  },
]

function kebabToCamel(str: string): string {
  return str.replaceAll(/-([a-z])/g, (_, c: string) => c.toUpperCase())
}

// Walk the appPaths tree by href segments to resolve a label (used for breadcrumbs)
export function getLabelByHref(href: string): string | undefined {
  const segments = href.split('/').filter(Boolean)
  let node: Record<string, unknown> = appPaths
  for (const segment of segments) {
    node = node[kebabToCamel(segment)] as Record<string, unknown>
    if (!node) return undefined
  }
  return typeof node.label === 'string' ? node.label : undefined
}
