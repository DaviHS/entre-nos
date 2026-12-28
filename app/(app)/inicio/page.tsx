import Link from 'next/link'
import Image from 'next/image'
import { and, asc, desc, eq, gte, sql } from 'drizzle-orm'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Gem,
  Heart,
  Images,
  ListChecks,
  PiggyBank,
  Wallet,
} from 'lucide-react'
import { db } from '@/lib/db'
import {
  events,
  goalContributions,
  memories,
  savingsGoals,
  specialDates,
  transactions,
  vendors,
  vendorPayments,
  weddingTasks,
} from '@/lib/db/schema'
import { requireCouple } from '@/lib/session'
import {
  brl,
  daysUntilLabel,
  formatDate,
  formatDateLong,
  formatTime,
  nextOccurrence,
  parseWall,
  relationshipDuration,
  todayISO,
} from '@/lib/format'
import { fileUrl, isVideoPath } from '@/lib/files'
import { EVENT_CATEGORIES, ROMANTIC_QUOTES, WEEKDAYS_LONG, MONTH_NAMES } from '@/lib/constants'
import { RelationshipCounter } from '@/components/dashboard/relationship-counter'
import { StatCard } from '@/components/stat-card'
import { ProgressBar } from '@/components/progress-bar'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardAction } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/empty-state'

function monthRange(now: Date) {
  const y = now.getFullYear()
  const m = now.getMonth()
  const first = new Date(y, m, 1)
  const last = new Date(y, m + 1, 0)
  const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return { start: iso(first), end: iso(last) }
}

function categoryColor(value: string) {
  return EVENT_CATEGORIES.find((c) => c.value === value)?.color ?? '#B77C74'
}
function categoryLabel(value: string) {
  return EVENT_CATEGORIES.find((c) => c.value === value)?.label ?? 'Casal'
}

export default async function DashboardPage() {
  const { couple, member } = await requireCouple()
  const now = new Date()
  const { start, end } = monthRange(now)
  const today = todayISO()

  const [monthTx, goals, contribs, upcomingEvents, dates, tasks, allMemories, vendorRows, paymentRows] =
    await Promise.all([
      db
        .select()
        .from(transactions)
        .where(
          and(
            eq(transactions.coupleId, couple.id),
            gte(transactions.date, start),
            sql`${transactions.date} <= ${end}`,
          ),
        ),
      db.select().from(savingsGoals).where(eq(savingsGoals.coupleId, couple.id)),
      db.select().from(goalContributions).where(eq(goalContributions.coupleId, couple.id)),
      db
        .select()
        .from(events)
        .where(eq(events.coupleId, couple.id))
        .orderBy(asc(events.startAt))
        .limit(60),
      db.select().from(specialDates).where(eq(specialDates.coupleId, couple.id)),
      db
        .select()
        .from(weddingTasks)
        .where(eq(weddingTasks.coupleId, couple.id))
        .orderBy(asc(weddingTasks.dueDate), desc(weddingTasks.createdAt)),
      db
        .select()
        .from(memories)
        .where(eq(memories.coupleId, couple.id))
        .orderBy(desc(memories.date), desc(memories.createdAt))
        .limit(200),
      db.select().from(vendors).where(eq(vendors.coupleId, couple.id)),
      db.select().from(vendorPayments).where(eq(vendorPayments.coupleId, couple.id)),
    ])

  const income = monthTx
    .filter((t) => t.kind === 'income')
    .reduce((sum, t) => sum + Number(t.amount), 0)
  const expense = monthTx
    .filter((t) => t.kind === 'expense')
    .reduce((sum, t) => sum + Number(t.amount), 0)
  const balance = income - expense

  const goalBalances = goals
    .map((goal) => {
      const rows = contribs.filter((c) => c.goalId === goal.id)
      const saved = rows.reduce((sum, c) => {
        const amount = Number(c.amount)
        return c.kind === 'deposit' || c.kind === 'transfer_in' ? sum + amount : sum - amount
      }, 0)
      const pct = goal.targetAmount > 0 ? (saved / Number(goal.targetAmount)) * 100 : 0
      return { ...goal, saved, pct }
    })
    .sort((a, b) => b.pct - a.pct)
  const totalSaved = goalBalances.reduce((sum, g) => sum + g.saved, 0)

  const nextEvents = upcomingEvents
    .filter((e) => parseWall(e.startAt).getTime() >= now.getTime() - 3600000)
    .slice(0, 4)

  const nextDates = dates
    .map((d) => ({ ...d, ...nextOccurrence(d.date, d.recurring, now) }))
    .sort((a, b) => a.daysUntil - b.daysUntil)
    .slice(0, 4)

  const openTasks = tasks.filter((t) => !t.done)
  const doneTasks = tasks.filter((t) => t.done)
  const taskPct = tasks.length ? (doneTasks.length / tasks.length) * 100 : 0

  const contracted = vendorRows.reduce((sum, v) => sum + Number(v.contractAmount ?? 0), 0)
  const paidVendors = paymentRows.reduce((sum, p) => sum + Number(p.amount), 0)
  const weddingBudget = Number(couple.weddingBudget ?? 0)
  const weddingProgress = weddingBudget > 0 ? (paidVendors / weddingBudget) * 100 : 0

  let weddingDays: number | null = null
  if (couple.weddingDate) {
    const [wy, wm, wd] = couple.weddingDate.split('-').map(Number)
    const wedding = new Date(wy, wm - 1, wd)
    const diff = Math.ceil(
      (wedding.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) /
        86400000,
    )
    if (diff >= 0) weddingDays = diff
  }

  const duration = relationshipDuration(couple.startDate, now)

  const monthDay = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const thisDay = allMemories.find((m) => m.date?.slice(5, 10) === monthDay)
  const recentMemories = allMemories.slice(0, 4)

  const dayOfYear = Math.floor(
    (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(now.getFullYear(), 0, 0)) /
      86400000,
  )
  const quote = ROMANTIC_QUOTES[dayOfYear % ROMANTIC_QUOTES.length]

  const greetingNames = `${couple.partnerA} e ${couple.partnerB}`
  const coverSrc = fileUrl(couple.coverPath) || '/seed/capa.jpg'

  return (
    <div className="flex flex-col gap-8">
      {/* Saudação + contador */}
      <section className="rise overflow-hidden rounded-3xl border border-border/80 bg-card">
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.35fr_1fr] lg:items-center">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
                {WEEKDAYS_LONG[now.getDay()]}, {now.getDate()} de {MONTH_NAMES[now.getMonth()]}
              </p>
              <h1 className="font-display text-4xl leading-tight text-balance sm:text-[2.75rem]">
                Olá, {greetingNames} ❤️
              </h1>
              <p className="max-w-lg text-sm leading-relaxed text-muted-foreground">
                {quote}
              </p>
            </div>
            <RelationshipCounter
              startDate={couple.startDate}
              initial={{
                years: duration.years,
                months: duration.months,
                days: duration.days,
                totalDays: duration.totalDays,
              }}
            />
          </div>
          <div className="relative min-h-64 overflow-hidden rounded-2xl lg:min-h-72">
            <Image
              src={coverSrc}
              alt={`Foto de ${greetingNames}`}
              fill
              sizes="(min-width: 1024px) 420px, 100vw"
              priority
              className="object-cover"
            />
            {couple.weddingDate && weddingDays !== null && (
              <div className="absolute right-3 bottom-3 left-3 flex items-center justify-between gap-3 rounded-xl bg-card/90 px-4 py-3 backdrop-blur">
                <div className="flex items-center gap-2">
                  <Gem className="size-4 text-primary" aria-hidden="true" />
                  <div className="leading-tight">
                    <p className="text-xs text-muted-foreground">Nosso casamento</p>
                    <p className="text-sm font-medium">{formatDate(couple.weddingDate)}</p>
                  </div>
                </div>
                <Badge variant="secondary" className="rounded-full">
                  {weddingDays === 0 ? 'É hoje!' : `Faltam ${weddingDays} dias`}
                </Badge>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Resumo financeiro */}
      <section aria-label="Resumo do mês" className="rise rise-1 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Entradas do mês"
          value={brl(income)}
          hint={`Receitas registradas em ${MONTH_NAMES[now.getMonth()]}`}
          tone="sage"
          icon={<Wallet className="size-4 text-sage" aria-hidden="true" />}
        />
        <StatCard
          label="Saídas do mês"
          value={brl(expense)}
          hint={`Despesas registradas em ${MONTH_NAMES[now.getMonth()]}`}
          tone="rose"
          icon={<ArrowUpRight className="size-4 text-rose" aria-hidden="true" />}
        />
        <StatCard
          label="Saldo do mês"
          value={brl(balance)}
          hint={balance >= 0 ? 'Sobrou para as caixinhas' : 'Mês apertado, vamos com calma'}
          tone={balance >= 0 ? 'neutral' : 'gold'}
        />
        <StatCard
          label="Guardado nas caixinhas"
          value={brl(totalSaved)}
          hint={goals.length ? `${goals.length} objetivos ativos` : 'Crie a primeira caixinha'}
          icon={<PiggyBank className="size-4 text-primary" aria-hidden="true" />}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="flex flex-col gap-6">
          {/* Próximos compromissos */}
          <Card className="rounded-3xl border-border/80">
            <CardHeader>
              <div>
                <CardTitle className="font-display text-xl">Próximos compromissos</CardTitle>
                <CardDescription>O que vem por aí na agenda de vocês.</CardDescription>
              </div>
              <CardAction>
                <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/agenda" />}>
                  Ver agenda
                  <ArrowRight data-icon="inline-end" aria-hidden="true" />
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              {nextEvents.length === 0 ? (
                <EmptyState
                  icon={<CalendarDays aria-hidden="true" />}
                  title="Agenda livre por aqui"
                  description="Quando marcarem algo, aparece nesta lista."
                />
              ) : (
                <ul className="flex flex-col divide-y divide-border/70">
                  {nextEvents.map((event) => {
                    const d = parseWall(event.startAt)
                    return (
                      <li key={event.id} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                        <div
                          className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl text-center"
                          style={{
                            backgroundColor: `${categoryColor(event.category)}22`,
                            color: categoryColor(event.category),
                          }}
                        >
                          <span className="font-display text-lg leading-none">{d.getDate()}</span>
                          <span className="text-[10px] tracking-wide uppercase">
                            {MONTH_NAMES[d.getMonth()].slice(0, 3)}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{event.title}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {event.allDay ? 'Dia inteiro' : formatTime(event.startAt)}
                            {event.location ? ` · ${event.location}` : ''}
                          </p>
                        </div>
                        <Badge variant="secondary" className="hidden rounded-full sm:inline-flex">
                          {categoryLabel(event.category)}
                        </Badge>
                      </li>
                    )
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Checklist do casamento */}
          <Card className="rounded-3xl border-border/80">
            <CardHeader>
              <div>
                <CardTitle className="font-display text-xl">Checklist do casamento</CardTitle>
                <CardDescription>
                  {doneTasks.length} de {tasks.length} tarefas concluídas
                </CardDescription>
              </div>
              <CardAction>
                <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/casamento" />}>
                  Ver tudo
                  <ArrowRight data-icon="inline-end" aria-hidden="true" />
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <ProgressBar value={taskPct} color="var(--rose)" />
              {openTasks.length === 0 && tasks.length > 0 ? (
                <p className="text-sm text-muted-foreground">
                  Tudo pronto por aqui. Que orgulho!
                </p>
              ) : openTasks.length === 0 ? (
                <EmptyState
                  icon={<ListChecks aria-hidden="true" />}
                  title="Nenhuma tarefa ainda"
                  description="Monte o checklist de vocês na área do casamento."
                />
              ) : (
                <ul className="flex flex-col gap-2">
                  {openTasks.slice(0, 4).map((task) => (
                    <li
                      key={task.id}
                      className="flex items-center gap-3 rounded-xl bg-secondary/50 px-3 py-2.5"
                    >
                      <CheckCircle2 className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate text-sm">{task.title}</span>
                      {task.dueDate && (
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {formatDate(task.dueDate)}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          {/* Caixinhas */}
          <Card className="rounded-3xl border-border/80">
            <CardHeader>
              <div>
                <CardTitle className="font-display text-xl">Nossas caixinhas</CardTitle>
                <CardDescription>Objetivos que vocês constroem juntos.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {goalBalances.length === 0 ? (
                <EmptyState
                  icon={<PiggyBank aria-hidden="true" />}
                  title="Sem caixinhas ainda"
                  description="Crie um objetivo para começar a guardar."
                  action={
                    <Button size="sm" className="rounded-lg" nativeButton={false} render={<Link href="/caixinhas" />}>
                      Criar caixinha
                    </Button>
                  }
                />
              ) : (
                goalBalances.slice(0, 3).map((goal) => (
                  <div key={goal.id} className="flex flex-col gap-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-sm font-medium">{goal.name}</p>
                      <p className="shrink-0 text-xs text-muted-foreground tabular-nums">
                        {brl(goal.saved)} de {brl(goal.targetAmount)}
                      </p>
                    </div>
                    <ProgressBar value={goal.pct} color={goal.color} />
                  </div>
                ))
              )}
              {goalBalances.length > 0 && (
                <Button variant="outline" size="sm" className="rounded-xl" nativeButton={false} render={<Link href="/caixinhas" />}>
                  Ver todas as caixinhas
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Datas especiais */}
          <Card className="rounded-3xl border-border/80">
            <CardHeader>
              <div>
                <CardTitle className="font-display text-xl">Datas especiais</CardTitle>
                <CardDescription>Contando os dias para celebrar.</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {nextDates.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Adicione aniversários e datas do casal no Nosso Cantinho.
                </p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {nextDates.map((d) => (
                    <li key={d.id} className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <Heart className="size-4 shrink-0 text-rose" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{d.title}</p>
                          <p className="text-xs text-muted-foreground">{formatDateLong(d.date)}</p>
                        </div>
                      </div>
                      <Badge variant="secondary" className="shrink-0 rounded-full">
                        {daysUntilLabel(d.daysUntil)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Memórias recentes */}
      <section aria-label="Memórias recentes" className="flex flex-col gap-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl">Últimas memórias</h2>
            <p className="text-sm text-muted-foreground">Momentos que vocês guardaram.</p>
          </div>
          <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/memorias" />}>
            Ver memórias
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Button>
        </div>

        {thisDay && (
          <div className="flex items-center gap-4 rounded-2xl border border-rose/30 bg-rose-soft/50 p-4">
            <div className="relative size-16 shrink-0 overflow-hidden rounded-xl">
              {thisDay.mediaType === 'video' && !isVideoPath(thisDay.mediaPath) ? null : (
                <Image
                  src={fileUrl(thisDay.mediaPath)}
                  alt={thisDay.title ?? 'Memória'}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium tracking-[0.14em] text-primary uppercase">
                Neste dia, em {thisDay.date?.slice(0, 4)}
              </p>
              <p className="truncate text-sm font-medium">{thisDay.title}</p>
              {thisDay.caption && (
                <p className="line-clamp-1 text-sm text-muted-foreground">{thisDay.caption}</p>
              )}
            </div>
          </div>
        )}

        {recentMemories.length === 0 ? (
          <EmptyState
            icon={<Images aria-hidden="true" />}
            title="Nenhuma memória ainda"
            description="Adicione fotos e legendas para começar a nossa galeria."
            action={
              <Button size="sm" className="rounded-lg" nativeButton={false} render={<Link href="/memorias" />}>
                Adicionar memória
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {recentMemories.map((memory) => (
              <Link
                key={memory.id}
                href="/memorias"
                className="group relative aspect-[4/5] overflow-hidden rounded-2xl border border-border/70 bg-muted"
              >
                {memory.mediaType === 'video' && isVideoPath(memory.mediaPath) ? (
                  <video
                    src={fileUrl(memory.mediaPath)}
                    muted
                    playsInline
                    className="size-full object-cover"
                  />
                ) : (
                  <Image
                    src={fileUrl(memory.mediaPath)}
                    alt={memory.title ?? 'Memória do casal'}
                    fill
                    sizes="(min-width: 640px) 240px, 45vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent p-3">
                  <p className="line-clamp-1 text-xs font-medium text-white">
                    {memory.title ?? 'Memória'}
                  </p>
                  {memory.date && (
                    <p className="text-[11px] text-white/80">{formatDate(memory.date)}</p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Atalhos */}
      <section aria-label="Atalhos" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { href: '/financeiro', label: 'Registrar gasto', hint: 'Financeiro', icon: Wallet },
          { href: '/memorias', label: 'Guardar memória', hint: 'Memórias', icon: Images },
          { href: '/cantinho', label: 'Escrever um recado', hint: 'Nosso Cantinho', icon: Heart },
          { href: '/sonhos', label: 'Adicionar um sonho', hint: 'Sonhos', icon: ArrowUpRight },
        ].map((shortcut) => {
          const Icon = shortcut.icon
          return (
            <Link
              key={shortcut.href}
              href={shortcut.href}
              className="flex items-center gap-3 rounded-2xl border border-border/80 bg-card p-4 transition-colors hover:bg-secondary/60"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="flex flex-col leading-tight">
                <span className="text-sm font-medium">{shortcut.label}</span>
                <span className="text-xs text-muted-foreground">{shortcut.hint}</span>
              </span>
            </Link>
          )
        })}
      </section>

      {member.slot === 'b' && (
        <p className="text-center text-xs text-muted-foreground">
          Você entrou como {couple.partnerB} neste espaço.
        </p>
      )}
    </div>
  )
}
