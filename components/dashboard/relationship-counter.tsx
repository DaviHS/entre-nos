'use client'

import { useEffect, useState } from 'react'

type Props = {
  startDate: string
  initial: { years: number; months: number; days: number; totalDays: number }
}

function pad(n: number) {
  return String(n).padStart(2, '0')
}

export function RelationshipCounter({ startDate, initial }: Props) {
  const [live, setLive] = useState<{ days: number; time: string } | null>(null)

  useEffect(() => {
    const [y, m, d] = startDate.slice(0, 10).split('-').map(Number)
    const start = new Date(y, m - 1, d)

    function tick() {
      const diff = Math.max(0, Date.now() - start.getTime())
      const days = Math.floor(diff / 86400000)
      const rest = Math.floor((diff % 86400000) / 1000)
      const h = Math.floor(rest / 3600)
      const min = Math.floor((rest % 3600) / 60)
      const s = rest % 60
      setLive({ days, time: `${pad(h)}:${pad(min)}:${pad(s)}` })
    }

    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [startDate])

  const parts = [
    { value: initial.years, label: initial.years === 1 ? 'ano' : 'anos' },
    { value: initial.months, label: initial.months === 1 ? 'mês' : 'meses' },
    { value: initial.days, label: initial.days === 1 ? 'dia' : 'dias' },
  ]

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end gap-6 sm:gap-8">
        {parts.map((part) => (
          <div key={part.label} className="flex flex-col gap-1">
            <span className="font-display text-4xl leading-none tabular-nums sm:text-5xl">
              {part.value}
            </span>
            <span className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
              {part.label}
            </span>
          </div>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        Juntos há{' '}
        <span className="font-medium text-foreground tabular-nums">
          {(live?.days ?? initial.totalDays).toLocaleString('pt-BR')} dias
        </span>
        {live && (
          <>
            {' '}
            e contando · <span className="tabular-nums">{live.time}</span>
          </>
        )}
      </p>
    </div>
  )
}
