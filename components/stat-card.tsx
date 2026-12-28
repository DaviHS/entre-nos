import { cn } from '@/lib/utils'

type Tone = 'neutral' | 'sage' | 'rose' | 'gold'

const toneStyles: Record<Tone, string> = {
  neutral: 'bg-card',
  sage: 'bg-sage-soft/70',
  rose: 'bg-rose-soft/70',
  gold: 'bg-gold-soft/70',
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'neutral',
  className,
}: {
  label: string
  value: string
  hint?: string
  icon?: React.ReactNode
  tone?: Tone
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-2xl border border-border/70 p-4 sm:p-5',
        toneStyles[tone],
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</p>
        {icon}
      </div>
      <p className="font-display text-2xl leading-none tabular-nums sm:text-3xl">{value}</p>
      {hint && <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>}
    </div>
  )
}
