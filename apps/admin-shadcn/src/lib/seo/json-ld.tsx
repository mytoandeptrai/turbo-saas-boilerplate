import { absoluteUrl, LOGO_PATH, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/seo/site'

type JsonLdObject = Record<string, unknown>

/** Embeds schema.org data; "<" is escaped so the content cannot close the script tag. */
export function JsonLd({ data }: { data: JsonLdObject | JsonLdObject[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replaceAll('<', String.raw`\u003c`) }}
    />
  )
}

export function siteJsonLd(): JsonLdObject[] {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      'name': SITE_NAME,
      'url': SITE_URL,
      'logo': {
        '@type': 'ImageObject',
        'url': absoluteUrl(LOGO_PATH),
        'width': 512,
        'height': 512,
      },
      'image': absoluteUrl(LOGO_PATH),
      'description': SITE_DESCRIPTION,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      'name': SITE_NAME,
      'url': SITE_URL,
      'inLanguage': 'vi',
      'publisher': { '@id': `${SITE_URL}/#organization` },
    },
  ]
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    'itemListElement': items.map((item, index) => ({
      '@type': 'ListItem',
      'position': index + 1,
      'name': item.name,
      'item': absoluteUrl(item.path),
    })),
  }
}

export function itemListJsonLd(
  name: string,
  items: { name: string; path: string }[],
): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    'numberOfItems': items.length,
    'itemListElement': items.map((item, index) => ({
      '@type': 'ListItem',
      'position': index + 1,
      'name': item.name,
      'url': absoluteUrl(item.path),
    })),
  }
}

export function howToJsonLd(input: {
  name: string
  description: string
  path: string
  steps: { title: string; detail: string }[]
  supplies: string[]
}): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    'name': input.name,
    'description': input.description,
    'inLanguage': 'vi',
    'url': absoluteUrl(input.path),
    'supply': input.supplies.map((name) => ({ '@type': 'HowToSupply', name })),
    'step': input.steps.map((step, index) => ({
      '@type': 'HowToStep',
      'position': index + 1,
      'name': step.title,
      'text': step.detail,
    })),
  }
}

export function faqJsonLd(questions: { question: string; answer: string }[]): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    'mainEntity': questions.map((item) => ({
      '@type': 'Question',
      'name': item.question,
      'acceptedAnswer': { '@type': 'Answer', 'text': item.answer },
    })),
  }
}
