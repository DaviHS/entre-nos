'use client'

import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from 'recharts'
import { brl } from '@/lib/format'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'

const barConfig = {
  entradas: { label: 'Entradas', color: 'var(--chart-3)' },
  saidas: { label: 'Saídas', color: 'var(--chart-1)' },
} satisfies ChartConfig

export function MonthlyFlowChart({
  data,
}: {
  data: { mes: string; entradas: number; saidas: number }[]
}) {
  return (
    <ChartContainer config={barConfig} className="aspect-auto h-64 w-full">
      <BarChart data={data} barGap={6} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} strokeDasharray="4 6" />
        <XAxis dataKey="mes" tickLine={false} axisLine={false} tickMargin={10} />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={52}
          tickFormatter={(value: number) =>
            value >= 1000 ? `R$ ${(value / 1000).toLocaleString('pt-BR')} mil` : `R$ ${value}`
          }
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              formatter={(value) => brl(Number(value))}
              indicator="dot"
            />
          }
        />
        <Bar dataKey="entradas" fill="var(--color-entradas)" radius={[8, 8, 4, 4]} />
        <Bar dataKey="saidas" fill="var(--color-saidas)" radius={[8, 8, 4, 4]} />
      </BarChart>
    </ChartContainer>
  )
}

export function CategoryDonutChart({
  data,
}: {
  data: { nome: string; valor: number; cor: string }[]
}) {
  const config: ChartConfig = Object.fromEntries(
    data.map((item) => [item.nome, { label: item.nome, color: item.cor }]),
  )
  const total = data.reduce((sum, item) => sum + item.valor, 0)

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <ChartContainer config={config} className="aspect-square h-52 w-52 shrink-0">
        <PieChart>
          <ChartTooltip
            content={
              <ChartTooltipContent
                hideLabel
                formatter={(value, name) => (
                  <span className="flex w-full items-center justify-between gap-4">
                    <span>{String(name)}</span>
                    <span className="font-medium tabular-nums">{brl(Number(value))}</span>
                  </span>
                )}
              />
            }
          />
          <Pie
            data={data}
            dataKey="valor"
            nameKey="nome"
            innerRadius={58}
            outerRadius={86}
            paddingAngle={2}
            strokeWidth={2}
            stroke="var(--card)"
          >
            {data.map((item) => (
              <Cell key={item.nome} fill={item.cor} />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>

      <ul className="flex w-full flex-col gap-2.5">
        {data.map((item) => (
          <li key={item.nome} className="flex items-center gap-3 text-sm">
            <span
              aria-hidden="true"
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: item.cor }}
            />
            <span className="min-w-0 flex-1 truncate">{item.nome}</span>
            <span className="shrink-0 text-muted-foreground tabular-nums">
              {brl(item.valor)}
            </span>
            <span className="w-10 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
              {total > 0 ? Math.round((item.valor / total) * 100) : 0}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
