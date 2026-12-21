import { cn } from '@workspace/ui/lib/utils'

/** Tiny bar chart of a daily series; decorative, so the caller labels the numbers */
export function Sparkline({
  values,
  className,
}: Readonly<{ values: number[]; className?: string }>) {
  const max = Math.max(1, ...values)
  const step = 100 / values.length
  return (
    <svg
      viewBox="0 0 100 24"
      preserveAspectRatio="none"
      aria-hidden
      className={cn('h-6 w-24 text-signal', className)}
    >
      {values.map((value, index) => {
        const height = Math.max(1.5, (value / max) * 24)
        return (
          <rect
            // oxlint-disable-next-line react/no-array-index-key -- fixed-length positional series
            key={index}
            x={index * step + step * 0.15}
            y={24 - height}
            width={step * 0.7}
            height={height}
            rx={0.8}
            fill="currentColor"
            opacity={value === 0 ? 0.25 : 0.9}
          />
        )
      })}
    </svg>
  )
}
