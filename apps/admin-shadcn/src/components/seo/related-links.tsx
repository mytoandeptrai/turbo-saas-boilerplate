import Link from 'next/link'

interface RelatedLinksProps {
  title: string
  links: { href: string; label: string }[]
}

/** Server-rendered internal links, so crawlers can reach related pages. */
export function RelatedLinks({ title, links }: RelatedLinksProps) {
  if (links.length === 0) return null

  return (
    <nav aria-label={title} className="mx-4 mb-8 border-t border-stone-200 pt-4 text-slate-900">
      <h2 className="text-sm font-semibold">{title}</h2>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="text-slate-600 underline underline-offset-4 hover:text-slate-900"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
