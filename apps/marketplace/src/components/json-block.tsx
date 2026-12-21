import { cn } from '@workspace/ui/lib/utils'

export function JsonBlock({ value, className }: Readonly<{ value: unknown; className?: string }>) {
  return (
    <pre
      className={cn(
        'max-h-80 overflow-auto rounded-md bg-muted p-3 font-mono text-xs leading-relaxed',
        className,
      )}
    >
      {typeof value === 'string' ? value : JSON.stringify(value, null, 2)}
    </pre>
  )
}
