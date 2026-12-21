'use client'

import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@workspace/ui/components/chart'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'

import type { ChartConfig } from '@workspace/ui/components/chart'

const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)']

/** Daily series as stacked-free area lines; `series` maps data keys to legend labels */
export function TrendChart({
  data,
  series,
}: Readonly<{
  data: ({ date: string } & Record<string, number | string>)[]
  series: Record<string, string>
}>) {
  const keys = Object.keys(series)
  const config: ChartConfig = Object.fromEntries(
    keys.map((key, index) => [key, { label: series[key], color: COLORS[index % COLORS.length] }]),
  )

  return (
    <ChartContainer config={config} className="aspect-auto h-64 w-full">
      <AreaChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          minTickGap={24}
          tickFormatter={(value: string) => value.slice(5)}
        />
        <YAxis tickLine={false} axisLine={false} width={48} />
        <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
        {keys.map((key) => (
          <Area
            key={key}
            dataKey={key}
            type="monotone"
            stroke={`var(--color-${key})`}
            fill={`var(--color-${key})`}
            fillOpacity={0.12}
            strokeWidth={2}
          />
        ))}
      </AreaChart>
    </ChartContainer>
  )
}
