import Link from 'next/link'
import { and, asc, eq, gte, lte } from 'drizzle-orm'
import { CalendarDays, ChevronLeft, ChevronRight, Clock, MapPin, Pencil, Plus, Repeat } from 'lucide-react'
import { db } from '@/lib/db'
import { events, type CalendarEvent } from '@/lib/db/schema'
import { requireCouple } from '@/lib/session'
import { formatDateLong, formatTime, parseWall } from '@/lib/format'
import {
  EVENT_CATEGORIES,
  MONTH_NAMES,
  WEEKDAYS_LONG,
  WEEKDAYS_SHORT,
} from '@/lib/constants'
import { deleteEventAction } from '@/app/actions/events'
import { PageHeader } from '@/components/page-header'
import { EmptyState } from '@/components/empty-state'
import { EventDialog, type EventValue } from '@/components/agenda/event-dialog'
import { ConfirmDelete } from '@/components/confirm-delete'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export const metadata = { title: 'Agenda · Entre Nós' }

type SearchParams = Promise<{ visao?: string; data?: string }>

function isoDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
function parseISO(value: string) {
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, m - 1, d)
}
function addDays(d: Date, n: number) {
  const c = new Date(d)
  c.setDate(c.getDate() + n)
  return c
}
function catColor(category: string) {
  return EVENT_CATEGORIES.find((c) => c.value === category)?.color ?? '#B77C74'
}
function catLabel(category: string) {
  return EVENT_CATEGORIES.find((c) => c.value === category)?.label ?? 'Casal'
}
function toValue(event: CalendarEvent): EventValue {
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    location: event.location,
    startAt: event.startAt,
    endAt: event.endAt,
    allDay: event.allDay,
    category: event.category,
    ownerSlot: event.ownerSlot,
    reminderMinutes: event.reminderMinutes,
  }
}

export default async function AgendaPage({ searchParams }: { searchParams: SearchParams }) {
  const { couple, member } = await requireCouple()
  const sp = await searchParams

  const visao = ['mes', 'semana', 'dia'].includes(sp.visao ?? '') ? (sp.visao as string) : 'mes'
  const now = new Date()
  const todayStr = isoDate(now)
  const anchorStr = /^\d{4}-\d{2}-\d{2}$/.test(sp.data ?? '') ? (sp.data as string) : todayStr
  const anchor = parseISO(anchorStr)

  let rangeStart: Date
  let rangeEnd: Date
  let prevDate: Date
  let nextDate: Date
  let periodLabel: string

  if (visao === 'mes') {
    const firstOfMonth = new Date(anchor.getFullYear(), anchor.getMonth(), 1)
    rangeStart = addDays(firstOfMonth, -firstOfMonth.getDay())
    rangeEnd = addDays(rangeStart, 41)
    prevDate = new Date(anchor.getFullYear(), anchor.getMonth() - 1, 1)
    nextDate = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1)
    const name = MONTH_NAMES[anchor.getMonth()]
    periodLabel = `${name[0].toUpperCase()}${name.slice(1)} de ${anchor.getFullYear()}`
  } else if (visao === 'semana') {
    rangeStart = addDays(anchor, -anchor.getDay())
    rangeEnd = addDays(rangeStart, 6)
    prevDate = addDays(rangeStart, -7)
    nextDate = addDays(rangeStart, 7)
    periodLabel = `${rangeStart.getDate()} ${MONTH_NAMES[rangeStart.getMonth()].slice(0, 3)} – ${rangeEnd.getDate()} ${MONTH_NAMES[rangeEnd.getMonth()].slice(0, 3)}`
  } else {
    rangeStart = anchor
    rangeEnd = anchor
    prevDate = addDays(anchor, -1)
    nextDate = addDays(anchor, 1)
    periodLabel = formatDateLong(isoDate(anchor))
  }

  const [rangeRows, upcoming] = await Promise.all([
    db
      .select()
      .from(events)
      .where(
        and(
          eq(events.coupleId, couple.id),
          gte(events.startAt, `${isoDate(rangeStart)} 00:00:00`),
          lte(events.startAt, `${isoDate(rangeEnd)} 23:59:59`),
        ),
      )
      .orderBy(asc(events.startAt)),
    db
      .select()
      .from(events)
      .where(and(eq(events.coupleId, couple.id), gte(events.startAt, `${todayStr} 00:00:00`)))
      .orderBy(asc(events.startAt))
      .limit(6),
  ])

  const byDay = new Map<string, CalendarEvent[]>()
  for (const row of rangeRows) {
    const key = row.startAt.slice(0, 10)
    const list = byDay.get(key)
    if (list) list.push(row)
    else byDay.set(key, [row])
  }

  const viewHref = (nextView: string, date: string) => `/agenda?visao=${nextView}&data=${date}`
  const ownerLabel = (slot: string) =>
    slot === 'a' ? couple.partnerA : slot === 'b' ? couple.partnerB : 'Dos dois'

  const days: Date[] = []
  if (visao === 'mes') {
    for (let i = 0; i < 42; i++) days.push(addDays(rangeStart, i))
  } else if (visao === 'semana') {
    for (let i = 0; i < 7; i++) days.push(addDays(rangeStart, i))
  } else {
    days.push(anchor)
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Nosso tempo"
        title="Agenda"
        description="Compromissos do casal, individuais e dos preparativos — tudo no mesmo calendário."
        action={
          <EventDialog
            partnerA={couple.partnerA}
            partnerB={couple.partnerB}
            defaultDate={anchorStr}
            defaultSlot={member.slot}
            trigger={
              <Button className="h-10 rounded-xl">
                <Plus data-icon="inline-start" aria-hidden="true" />
                Novo compromisso
              </Button>
            }
          />
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_330px]">
        <Card className="rounded-3xl border-border/80">
          <CardHeader className="gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon-sm"
                  className="rounded-lg"
                  aria-label="Período anterior"
                  nativeButton={false} render={<Link href={viewHref(visao, isoDate(prevDate))} />}
                >
                  <ChevronLeft aria-hidden="true" />
                </Button>
                <span className="min-w-40 px-2 text-center text-sm font-medium">{periodLabel}</span>
                <Button
                  variant="outline"
                  size="icon-sm"
                  className="rounded-lg"
                  aria-label="Próximo período"
                  nativeButton={false} render={<Link href={viewHref(visao, isoDate(nextDate))} />}
                >
                  <ChevronRight aria-hidden="true" />
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex rounded-xl bg-muted p-1">
                  {[
                    { value: 'mes', label: 'Mês' },
                    { value: 'semana', label: 'Semana' },
                    { value: 'dia', label: 'Dia' },
                  ].map((option) => (
                    <Link
                      key={option.value}
                      href={viewHref(option.value, anchorStr)}
                      aria-current={visao === option.value ? 'page' : undefined}
                      className={cn(
                        'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                        visao === option.value
                          ? 'bg-card text-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {option.label}
                    </Link>
                  ))}
                </div>
                <Button variant="ghost" size="sm" className="rounded-lg" nativeButton={false} render={<Link href="/agenda" />}>
                  Hoje
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent>
            {visao === 'mes' && (
              <div className="flex flex-col gap-1">
                <div className="grid grid-cols-7 gap-1 pb-1">
                  {WEEKDAYS_SHORT.map((day) => (
                    <span
                      key={day}
                      className="text-center text-[11px] font-medium tracking-wide text-muted-foreground uppercase"
                    >
                      {day}
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {days.map((day) => {
                    const key = isoDate(day)
                    const inMonth = day.getMonth() === anchor.getMonth()
                    const isToday = key === todayStr
                    const dayEvents = byDay.get(key) ?? []
                    return (
                      <Link
                        key={key}
                        href={viewHref('dia', key)}
                        className={cn(
                          'flex min-h-16 flex-col gap-1 rounded-xl border p-1.5 transition-colors sm:min-h-24',
                          inMonth ? 'border-border/70 bg-card hover:bg-secondary/50' : 'border-transparent bg-muted/40 text-muted-foreground hover:bg-secondary/40',
                          isToday && 'border-primary/50 ring-1 ring-primary/30',
                        )}
                        aria-label={`Ver compromissos de ${formatDateLong(key)}`}
                      >
                        <span
                          className={cn(
                            'flex size-6 items-center justify-center rounded-full text-xs',
                            isToday && 'bg-primary font-semibold text-primary-foreground',
                          )}
                        >
                          {day.getDate()}
                        </span>
                        <span className="flex flex-wrap gap-0.5 sm:hidden">
                          {dayEvents.slice(0, 4).map((ev) => (
                            <span
                              key={ev.id}
                              aria-hidden="true"
                              className="size-1.5 rounded-full"
                              style={{ backgroundColor: catColor(ev.category) }}
                            />
                          ))}
                        </span>
                        <span className="hidden flex-col gap-0.5 sm:flex">
                          {dayEvents.slice(0, 2).map((ev) => (
                            <span
                              key={ev.id}
                              title={ev.allDay ? ev.title : `${formatTime(ev.startAt)} · ${ev.title}`}
                              className="truncate rounded-md px-1 py-0.5 text-[10px] leading-tight"
                              style={{
                                backgroundColor: `${catColor(ev.category)}20`,
                                color: catColor(ev.category),
                              }}
                            >
                              {ev.title}
                            </span>
                          ))}
                          {dayEvents.length > 2 && (
                            <span className="px-1 text-[10px] text-muted-foreground">
                              +{dayEvents.length - 2} mais
                            </span>
                          )}
                        </span>
                      </Link>
                    )
                  })}
                </div>
              </div>
            )}

            {visao === 'semana' && (
              <div className="grid gap-3 sm:grid-cols-7">
                {days.map((day) => {
                  const key = isoDate(day)
                  const isToday = key === todayStr
                  const dayEvents = byDay.get(key) ?? []
                  return (
                    <div
                      key={key}
                      className={cn(
                        'flex min-h-40 flex-col gap-2 rounded-2xl border p-3',
                        isToday ? 'border-primary/50 bg-secondary/40' : 'border-border/70 bg-card',
                      )}
                    >
                      <Link href={viewHref('dia', key)} className="flex flex-col gap-0.5">
                        <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                          {WEEKDAYS_SHORT[day.getDay()]}
                        </span>
                        <span
                          className={cn(
                            'flex size-7 items-center justify-center rounded-full font-display text-lg',
                            isToday && 'bg-primary text-primary-foreground',
                          )}
                        >
                          {day.getDate()}
                        </span>
                      </Link>
                      {dayEvents.length === 0 ? (
                        <span className="text-xs text-muted-foreground">Livre</span>
                      ) : (
                        <ul className="flex flex-col gap-1.5">
                          {dayEvents.map((ev) => (
                            <li
                              key={ev.id}
                              className="rounded-lg border-l-2 bg-secondary/50 px-2 py-1.5 text-xs"
                              style={{ borderColor: catColor(ev.category) }}
                            >
                              <p className="font-medium">
                                {ev.allDay ? 'Dia inteiro' : formatTime(ev.startAt)}
                              </p>
                              <p className="truncate text-muted-foreground">{ev.title}</p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {visao === 'dia' && (
              <div className="flex flex-col gap-4">
                <h2 className="font-display text-2xl">
                  {WEEKDAYS_LONG[anchor.getDay()]}, {formatDateLong(anchorStr)}
                </h2>
                {(byDay.get(anchorStr) ?? []).length === 0 ? (
                  <EmptyState
                    icon={<CalendarDays aria-hidden="true" />}
                    title="Nenhum compromisso neste dia"
                    description="Aproveitem para marcar algo ou descansar juntos."
                    action={
                      <EventDialog
                        partnerA={couple.partnerA}
                        partnerB={couple.partnerB}
                        defaultDate={anchorStr}
                        defaultSlot={member.slot}
                        trigger={
                          <Button size="sm" className="rounded-lg">
                            <Plus data-icon="inline-start" aria-hidden="true" />
                            Adicionar neste dia
                          </Button>
                        }
                      />
                    }
                  />
                ) : (
                  <ul className="flex flex-col gap-3">
                    {(byDay.get(anchorStr) ?? []).map((ev) => (
                      <li
                        key={ev.id}
                        className="flex items-start gap-4 rounded-2xl border border-border/70 bg-card p-4"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-1 h-full w-1 shrink-0 self-stretch rounded-full"
                          style={{ backgroundColor: catColor(ev.category) }}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-medium">{ev.title}</p>
                          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Clock className="size-3.5" aria-hidden="true" />
                              {ev.allDay ? 'Dia inteiro' : formatTime(ev.startAt)}
                              {ev.endAt && !ev.allDay ? ` – ${formatTime(ev.endAt)}` : ''}
                            </span>
                            {ev.location && (
                              <span className="flex items-center gap-1">
                                <MapPin className="size-3.5" aria-hidden="true" />
                                {ev.location}
                              </span>
                            )}
                            {ev.reminderMinutes ? (
                              <span className="flex items-center gap-1">
                                <Repeat className="size-3.5" aria-hidden="true" />
                                Lembrete
                              </span>
                            ) : null}
                          </p>
                          {ev.description && (
                            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                              {ev.description}
                            </p>
                          )}
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Badge variant="secondary" className="rounded-full">
                              {catLabel(ev.category)}
                            </Badge>
                            <Badge variant="outline" className="rounded-full">
                              {ownerLabel(ev.ownerSlot)}
                            </Badge>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center">
                          <EventDialog
                            event={toValue(ev)}
                            partnerA={couple.partnerA}
                            partnerB={couple.partnerB}
                            trigger={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Editar ${ev.title}`}
                                className="rounded-lg text-muted-foreground"
                              >
                                <Pencil aria-hidden="true" />
                              </Button>
                            }
                          />
                          <ConfirmDelete
                            id={ev.id}
                            action={deleteEventAction}
                            title="Excluir este compromisso?"
                            description={`"${ev.title}" sairá da agenda de vocês.`}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="rounded-3xl border-border/80">
            <CardHeader>
              <div>
                <CardTitle className="font-display text-xl">Próximos</CardTitle>
                <CardDescription>Os próximos compromissos da agenda.</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {upcoming.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nada marcado por enquanto. A agenda de vocês está livre.
                </p>
              ) : (
                <ul className="flex flex-col gap-4">
                  {upcoming.map((ev) => {
                    const d = parseWall(ev.startAt)
                    return (
                      <li key={ev.id} className="flex items-start gap-3">
                        <div
                          className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl"
                          style={{
                            backgroundColor: `${catColor(ev.category)}20`,
                            color: catColor(ev.category),
                          }}
                        >
                          <span className="font-display text-base leading-none">{d.getDate()}</span>
                          <span className="text-[10px] uppercase">
                            {MONTH_NAMES[d.getMonth()].slice(0, 3)}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{ev.title}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {ev.allDay ? 'Dia inteiro' : formatTime(ev.startAt)}
                            {ev.location ? ` · ${ev.location}` : ''}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {ownerLabel(ev.ownerSlot)}
                          </p>
                        </div>
                        <ConfirmDelete
                          id={ev.id}
                          action={deleteEventAction}
                          title="Excluir este compromisso?"
                          description={`"${ev.title}" sairá da agenda de vocês.`}
                        />
                      </li>
                    )
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-border/80 bg-rose-soft/40">
            <CardContent className="flex flex-col gap-2 pt-6">
              <p className="text-xs font-medium tracking-[0.14em] text-primary uppercase">
                Dica de carinho
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Reservem um momento juntos por semana — sem telas, só vocês dois. O compromisso
                mais importante também pode entrar na agenda.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
