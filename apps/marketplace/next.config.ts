import path from 'node:path'

import createNextIntlPlugin from 'next-intl/plugin'

import type { NextConfig } from 'next'

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')

const nextConfig: NextConfig = {
  reactCompiler: true,
  devIndicators: false,
  transpilePackages: ['@workspace/ui'],
  images: {
    remotePatterns: [{ hostname: 'picsum.photos' }, { hostname: 'fastly.picsum.photos' }],
  },
  turbopack: {
    root: path.resolve(__dirname, '../..'),
  },
}

export default withNextIntl(nextConfig)
