import { cn } from '@workspace/ui/lib/utils'

/** The site mark; the same drawing as `app/icon.svg`. */
export function BrandLogo({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      className={cn('size-6 shrink-0', className)}
      aria-hidden
    >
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
  )
}
