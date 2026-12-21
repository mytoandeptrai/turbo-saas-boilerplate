/** Right-aligned header or cell content for numeric and action columns */
export function AlignRight({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className="text-right">{children}</div>
}
