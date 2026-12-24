import million from 'million/compiler'
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_SERVER } from 'next/constants.js'

import { checkBaseUrl } from './src/lib/check-base-url.mjs'

/** @type {import('next').NextConfig} */
const nextConfig = {
  logging: {
    fetches: {
      fullUrl: process.env.NODE_ENV === 'development'
    }
  },
  compiler: {
    removeConsole: {
      exclude: ['error', 'info']
    }
  },
  trailingSlash: false,
  images: {
    deviceSizes: [390, 435, 768, 1024, 1280],
    formats: ['image/avif']
  },
  async rewrites() {
    return {
      beforeFiles: [
        // Keep the original PNG URL available to bookmarks and link previews.
        { source: '/icon', destination: '/apple-icon.png' },
        // Standalone letters keep their own language, direction and typography outside the CMS layout.
        { source: '/ashtad', destination: '/ashtad/en.html' },
        { source: '/ashtad/fa', destination: '/ashtad/fa.html' }
      ]
    }
  },
  async redirects() {
    return [
      { source: '/assistant', destination: '/ashtad', permanent: true },
      {
        source: '/links',
        destination: 'https://t.me/+3CqRmaAHDj5lOTE0',
        permanent: false
      },
      {
        source: '/tg',
        destination: 'https://t.me/+3WJX7dt-ov85ZDhk',
        permanent: false
      },
      {
        source: '/yt',
        destination: 'https://youtube.com/@aliir74',
        permanent: false
      }
    ]
  },
  experimental: {
    optimizePackageImports: ['framer-motion', '@supabase/supabase-js', 'react-tweet'],
    webVitalsAttribution: ['FCP', 'LCP', 'CLS', 'FID', 'TTFB', 'INP']
  }
}

const millionConfig = {
  auto: {
    rsc: true
  },
  server: true,
  rsc: true
}

const config = million.next(nextConfig, millionConfig)

// Next.js has loaded the .env files by now. Builds are left alone, only `next dev` and `next start` serve pages.
export default function getConfig(phase) {
  if ([PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_SERVER].includes(phase)) checkBaseUrl(process.env.BASE_URL)
  return config
}
