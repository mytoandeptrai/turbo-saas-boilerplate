import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { ImageResponse } from 'next/og'

import { SITE_NAME, SITE_URL } from '@/lib/seo/site'

export const OG_SIZE = { width: 1200, height: 630 }
export const OG_CONTENT_TYPE = 'image/png'

/** The default font of `next/og` has no Vietnamese glyphs. */
async function loadFont(weight: 'Regular' | 'Bold'): Promise<Buffer> {
  return readFile(path.join(process.cwd(), 'assets/fonts', `BeVietnamPro-${weight}.ttf`))
}

interface OgImageInput {
  /** Small label above the title, e.g. "Học bổng" */
  eyebrow: string
  title: string
  /** Short facts shown as chips under the title */
  facts?: string[]
}

/** Share card drawn for social networks and chat apps. */
export async function renderOgImage({
  eyebrow,
  title,
  facts = [],
}: OgImageInput): Promise<ImageResponse> {
  const [regular, bold] = await Promise.all([loadFont('Regular'), loadFont('Bold')])

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 72,
        backgroundColor: '#FAF9F6',
        color: '#0f172a',
        fontFamily: 'Be Vietnam Pro',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontSize: 30, color: '#b45309', fontWeight: 700 }}>{eyebrow}</div>
        <div
          style={{
            marginTop: 20,
            fontSize: title.length > 60 ? 54 : 68,
            fontWeight: 700,
            lineHeight: 1.15,
          }}
        >
          {title.length > 110 ? `${title.slice(0, 109)}…` : title}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', marginTop: 36 }}>
          {facts.slice(0, 4).map((fact) => (
            <div
              key={fact}
              style={{
                marginRight: 16,
                marginBottom: 12,
                padding: '10px 22px',
                border: '2px solid #d6d3d1',
                borderRadius: 999,
                fontSize: 28,
                backgroundColor: '#ffffff',
              }}
            >
              {fact}
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 30 }}>
        <div style={{ display: 'flex', alignItems: 'center', fontWeight: 700 }}>
          <svg width="52" height="52" viewBox="0 0 64 64" style={{ marginRight: 16 }}>
            <rect width="64" height="64" rx="14" fill="#0f172a" />
            <g
              transform="translate(10 10) scale(1.8333)"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" />
              <path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" />
              <path d="M22 10v6" stroke="#f59e0b" />
            </g>
          </svg>
          {SITE_NAME}
        </div>
        <div style={{ color: '#57534e' }}>{new URL(SITE_URL).host}</div>
      </div>
    </div>,
    {
      ...OG_SIZE,
      fonts: [
        { name: 'Be Vietnam Pro', data: regular, weight: 400, style: 'normal' },
        { name: 'Be Vietnam Pro', data: bold, weight: 700, style: 'normal' },
      ],
    },
  )
}
