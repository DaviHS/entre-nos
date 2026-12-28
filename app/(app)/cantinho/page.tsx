import Link from 'next/link'
import { desc, eq } from 'drizzle-orm'
import { CalendarHeart, Heart, PenLine, Plus } from 'lucide-react'
import { db } from '@/lib/db'
import {
  challenges,
  diaryEntries,
  letters,
  loveNotes,
  questionAnswers,
  specialDates,
} from '@/lib/db/schema'
import { partnerName, requireCouple } from '@/lib/session'
import {
  daysUntilLabel,
  formatDate,
  formatDateLong,
  nextOccurrence,
  todayISO,
} from '@/lib/format'
import { DAILY_QUESTIONS, SPECIAL_DATE_KINDS, WEEKDAYS_LONG } from '@/lib/constants'
import { deleteDiaryEntryAction, deleteSpecialDateAction, deleteLoveNoteAction } from '@/app/actions/corner'
import { PageHeader } from '@/components/page-header'
import { EmptyState } from '@/components/empty-state'
import { ConfirmDelete } from '@/components/confirm-delete'
import {
  ChallengeDialog,
  ChallengesList,
  DiaryDialog,
  LetterDialog,
  LettersList,
  LoveNoteDialog,
  QuestionForm,
  SpecialDateDialog,
} from '@/components/corner/corner-ui'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export const metadata = { title: 'Nosso Cantinho · Entre Nós' }

type SearchParams = Promise<{ secao?: string }>

function startOfWeek(d: Date) {
  const c = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  c.setDate(c.getDate() - c.getDay())
  return c
}
function isoDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default async function CornerPage({ searchParams }: { searchParams: SearchParams }) {
  const { couple, member } = await requireCouple()
  const sp = await searchParams
  const sections = ['cartas', 'diario', 'pergunta', 'desafios', 'datas', 'amamos']
  const secao = sections.includes(sp.secao ?? '') ? (sp.secao as string) : 'cartas'

  const [letterRows, diaryRows, answerRows, challengeRows, dateRows, noteRows] = await Promise.all([
    db.select().from(letters).where(eq(letters.coupleId, couple.id)).orderBy(desc(letters.createdAt)),
    db
      .select()
      .from(diaryEntries)
      .where(eq(diaryEntries.coupleId, couple.id))
      .orderBy(desc(diaryEntries.date), desc(diaryEntries.createdAt)),
    db
      .select()
      .from(questionAnswers)
      .where(eq(questionAnswers.coupleId, couple.id))
      .orderBy(desc(questionAnswers.date)),
    db
      .select()
      .from(challenges)
      .where(eq(challenges.coupleId, couple.id))
      .orderBy(desc(challenges.weekStart)),
    db.select().from(specialDates).where(eq(specialDates.coupleId, couple.id)),
    db.select().from(loveNotes).where(eq(loveNotes.coupleId, couple.id)).orderBy(desc(loveNotes.createdAt)),
  ])

  const now = new Date()
  const today = todayISO()
  const dayOfYear = Math.floor(
    (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(now.getFullYear(), 0, 0)) / 86400000,
  )
  const todayQuestion = DAILY_QUESTIONS[dayOfYear % DAILY_QUESTIONS.length]
  const myAnswerToday =
    answerRows.find((a) => a.date === today && a.authorSlot === member.slot)?.answer ?? null
  const otherSlot = member.slot === 'a' ? 'b' : 'a'
  const myName = partnerName(couple, member.slot)
  const partner = partnerName(couple, otherSlot)

  const unreadCount = letterRows.filter(
    (l) => l.recipientSlot === member.slot && !l.readAt,
  ).length
  const weekStart = isoDate(startOfWeek(now))

  // Histórico da pergunta do dia agrupado por data
  const answersByDate = new Map<string, typeof answerRows>()
  for (const row of answerRows) {
    const list = answersByDate.get(row.date)
    if (list) list.push(row)
    else answersByDate.set(row.date, [row])
  }
  const pastDates = Array.from(answersByDate.keys())
    .filter((date) => date !== today)
    .slice(0, 8)

  const datesWithNext = dateRows
    .map((d) => ({ ...d, ...nextOccurrence(d.date, d.recurring, now) }))
    .sort((a, b) => a.daysUntil - b.daysUntil)

  const tabs = [
    { value: 'cartas', label: 'Cartas', count: unreadCount > 0 ? unreadCount : null },
    { value: 'diario', label: 'Diário', count: null },
    { value: 'pergunta', label: 'Pergunta do dia', count: null },
    { value: 'desafios', label: 'Desafios', count: null },
    { value: 'datas', label: 'Datas especiais', count: null },
    { value: 'amamos', label: 'Coisas que amamos', count: null },
  ]

  const aboutColumns = [
    { about: 'b', author: 'a' },
    { about: 'a', author: 'b' },
  ]

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Só nosso"
        title="Nosso Cantinho"
        description="Cartas, diário, desafios e carinhos — o lugar mais íntimo da história de vocês."
      />

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <Link
            key={tab.value}
            href={`/cantinho?secao=${tab.value}`}
            aria-current={secao === tab.value ? 'page' : undefined}
            className={cn(
              'flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors',
              secao === tab.value
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary/70 text-secondary-foreground hover:bg-secondary',
            )}
          >
            {tab.label}
            {tab.count !== null && (
              <span
                className={cn(
                  'flex size-5 items-center justify-center rounded-full text-[11px]',
                  secao === tab.value ? 'bg-primary-foreground text-primary' : 'bg-primary text-primary-foreground',
                )}
              >
                {tab.count}
              </span>
            )}
          </Link>
        ))}
      </div>

      {secao === 'cartas' && (
        <Card className="rounded-3xl border-border/80">
          <CardHeader className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <CardTitle className="font-display text-xl">Cartas entre nós</CardTitle>
              <CardDescription>
                {unreadCount > 0
                  ? `${unreadCount} ${unreadCount === 1 ? 'carta esperando' : 'cartas esperando'} para serem abertas por você.`
                  : 'Escrevam cartas para abrir hoje ou daqui a muitos anos.'}
              </CardDescription>
            </div>
            <LetterDialog
              trigger={
                <Button size="sm" className="rounded-xl">
                  <PenLine data-icon="inline-start" aria-hidden="true" />
                  Escrever carta
                </Button>
              }
            />
          </CardHeader>
          <CardContent>
            {letterRows.length === 0 ? (
              <EmptyState
                icon={<PenLine aria-hidden="true" />}
                title="Nenhuma carta ainda"
                description={`Que tal a primeira carta de ${myName} para ${partner}?`}
              />
            ) : (
              <LettersList
                letters={letterRows.map((l) => ({
                  id: l.id,
                  authorSlot: l.authorSlot,
                  recipientSlot: l.recipientSlot,
                  title: l.title,
                  content: l.content,
                  readAt: l.readAt ? l.readAt.toISOString() : null,
                  createdAt: l.createdAt.toISOString(),
                }))}
                memberSlot={member.slot}
                partnerA={couple.partnerA}
                partnerB={couple.partnerB}
              />
            )}
          </CardContent>
        </Card>
      )}

      {secao === 'diario' && (
        <Card className="rounded-3xl border-border/80">
          <CardHeader className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <CardTitle className="font-display text-xl">Diário compartilhado</CardTitle>
              <CardDescription>Pequenas notas sobre o nosso dia a dia.</CardDescription>
            </div>
            <DiaryDialog
              today={today}
              trigger={
                <Button size="sm" className="rounded-xl">
                  <PenLine data-icon="inline-start" aria-hidden="true" />
                  Escrever no diário
                </Button>
              }
            />
          </CardHeader>
          <CardContent>
            {diaryRows.length === 0 ? (
              <EmptyState
                icon={<PenLine aria-hidden="true" />}
                title="Diário em branco"
                description="Escrevam a primeira página sobre o dia de hoje."
              />
            ) : (
              <ul className="flex flex-col gap-4">
                {diaryRows.map((entry) => {
                  const d = new Date(`${entry.date}T00:00:00`)
                  const mine = entry.authorSlot === member.slot
                  return (
                    <li
                      key={entry.id}
                      className="flex gap-4 rounded-2xl border border-border/80 bg-card p-4"
                    >
                      <div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-secondary text-center">
                        <span className="font-display text-xl leading-none">{d.getDate()}</span>
                        <span className="text-[10px] tracking-wide text-muted-foreground uppercase">
                          {d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-medium">
                            {mine ? 'Você' : partnerName(couple, entry.authorSlot)}
                          </p>
                          {entry.mood && (
                            <Badge variant="secondary" className="rounded-full capitalize">
                              {entry.mood}
                            </Badge>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {formatDateLong(entry.date)}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line">
                          {entry.content}
                        </p>
                      </div>
                      {mine && (
                        <ConfirmDelete
                          id={entry.id}
                          action={deleteDiaryEntryAction}
                          title="Apagar este registro?"
                          description="Ele sairá do diário de vocês."
                        />
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {secao === 'pergunta' && (
        <div className="flex flex-col gap-6">
          <Card className="rounded-3xl border-border/80">
            <CardHeader>
              <div>
                <CardTitle className="font-display text-xl">Pergunta do dia</CardTitle>
                <CardDescription>
                  Uma pergunta por dia para se conhecerem cada vez mais.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              <QuestionForm
                question={todayQuestion}
                today={today}
                existingAnswer={myAnswerToday}
                partnerName={partner}
              />

              {(() => {
                const todays = answersByDate.get(today) ?? []
                const theirs = todays.find((a) => a.authorSlot !== member.slot)
                if (!theirs) {
                  return (
                    <p className="rounded-2xl bg-secondary/50 px-4 py-3 text-sm text-muted-foreground">
                      {partner} ainda não respondeu a pergunta de hoje. Assim que responder,
                      aparece aqui.
                    </p>
                  )
                }
                return (
                  <div className="rounded-2xl border border-rose/30 bg-rose-soft/40 p-4">
                    <p className="text-xs font-medium tracking-[0.14em] text-primary uppercase">
                      Resposta de {partnerName(couple, theirs.authorSlot)}
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line">
                      {theirs.answer}
                    </p>
                  </div>
                )
              })()}
            </CardContent>
          </Card>

          {pastDates.length > 0 && (
            <Card className="rounded-3xl border-border/80">
              <CardHeader>
                <div>
                  <CardTitle className="font-display text-xl">Respostas anteriores</CardTitle>
                  <CardDescription>Revejam o que já descobriram um sobre o outro.</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="flex flex-col gap-5">
                  {pastDates.map((date) => {
                    const rows = answersByDate.get(date) ?? []
                    return (
                      <li key={date} className="flex flex-col gap-2">
                        <p className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
                          {WEEKDAYS_LONG[new Date(`${date}T00:00:00`).getDay()]}, {formatDateLong(date)}
                        </p>
                        <p className="font-display text-lg leading-snug">{rows[0]?.question}</p>
                        <div className="grid gap-3 sm:grid-cols-2">
                          {rows.map((row) => (
                            <div
                              key={row.id}
                              className="rounded-2xl bg-secondary/50 px-4 py-3 text-sm leading-relaxed"
                            >
                              <p className="mb-1 text-xs font-medium text-muted-foreground">
                                {partnerName(couple, row.authorSlot)}
                              </p>
                              {row.answer}
                            </div>
                          ))}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {secao === 'desafios' && (
        <Card className="rounded-3xl border-border/80">
          <CardHeader className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <CardTitle className="font-display text-xl">Desafios de viver juntos</CardTitle>
              <CardDescription>Um desafio por semana para sair da rotina a dois.</CardDescription>
            </div>
            <ChallengeDialog
              weekStart={weekStart}
              trigger={
                <Button size="sm" className="rounded-xl">
                  <Plus data-icon="inline-start" aria-hidden="true" />
                  Novo desafio
                </Button>
              }
            />
          </CardHeader>
          <CardContent>
            {challengeRows.length === 0 ? (
              <EmptyState
                icon={<Heart aria-hidden="true" />}
                title="Nenhum desafio ainda"
                description="Sorteiem uma ideia e combinem como vão cumpri-la nesta semana."
              />
            ) : (
              <ChallengesList
                challenges={challengeRows.map((c) => ({
                  id: c.id,
                  title: c.title,
                  description: c.description,
                  weekStart: c.weekStart,
                  doneA: c.doneA,
                  doneB: c.doneB,
                }))}
                memberSlot={member.slot}
                partnerA={couple.partnerA}
                partnerB={couple.partnerB}
              />
            )}
          </CardContent>
        </Card>
      )}

      {secao === 'datas' && (
        <Card className="rounded-3xl border-border/80">
          <CardHeader className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <CardTitle className="font-display text-xl">Datas especiais</CardTitle>
              <CardDescription>As datas que contam a nossa história.</CardDescription>
            </div>
            <SpecialDateDialog
              trigger={
                <Button size="sm" className="rounded-xl">
                  <Plus data-icon="inline-start" aria-hidden="true" />
                  Nova data
                </Button>
              }
            />
          </CardHeader>
          <CardContent>
            {datesWithNext.length === 0 ? (
              <EmptyState
                icon={<CalendarHeart aria-hidden="true" />}
                title="Nenhuma data cadastrada"
                description="Adicionem aniversários, o dia em que se conheceram, o noivado..."
              />
            ) : (
              <ul className="flex flex-col divide-y divide-border/70">
                {datesWithNext.map((d) => (
                  <li key={d.id} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-rose-soft text-rose">
                      <Heart className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{d.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(d.date)} ·{' '}
                        {SPECIAL_DATE_KINDS.find((k) => k.value === d.kind)?.label ?? 'Outro'}
                        {d.recurring ? ' · todo ano' : ''}
                      </p>
                    </div>
                    <Badge variant="secondary" className="shrink-0 rounded-full">
                      {daysUntilLabel(d.daysUntil)}
                    </Badge>
                    <ConfirmDelete
                      id={d.id}
                      action={deleteSpecialDateAction}
                      title="Remover esta data?"
                      description={`"${d.title}" sairá das datas especiais.`}
                    />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {secao === 'amamos' && (
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Um mural com os pequenos e grandes motivos de amor entre vocês.
            </p>
            <LoveNoteDialog
              partnerName={partner}
              trigger={
                <Button size="sm" className="rounded-xl">
                  <Plus data-icon="inline-start" aria-hidden="true" />
                  Guardar um carinho sobre {partner}
                </Button>
              }
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {aboutColumns.map(({ about, author }) => {
              const notes = noteRows.filter((n) => n.aboutSlot === about)
              return (
                <Card key={about} className="rounded-3xl border-border/80">
                  <CardHeader>
                    <div>
                      <CardTitle className="font-display text-xl">
                        O que {partnerName(couple, author)} ama em {partnerName(couple, about)}
                      </CardTitle>
                      <CardDescription>
                        {notes.length === 0
                          ? 'Nenhum carinho escrito ainda.'
                          : notes.length === 1
                            ? '1 motivo guardado'
                            : `${notes.length} motivos guardados`}
                      </CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {notes.length === 0 ? (
                      <p className="rounded-2xl bg-secondary/50 px-4 py-6 text-center text-sm text-muted-foreground">
                        Os carinhos de {partnerName(couple, author)} aparecem aqui.
                      </p>
                    ) : (
                      <ul className="flex flex-col gap-3">
                        {notes.map((note) => (
                          <li
                            key={note.id}
                            className="flex items-start gap-2 rounded-2xl border border-border/70 bg-card p-4"
                          >
                            <Heart className="mt-0.5 size-4 shrink-0 text-rose" aria-hidden="true" />
                            <p className="min-w-0 flex-1 font-serif text-[15px] leading-relaxed">
                              {note.content}
                            </p>
                            {note.authorSlot === member.slot && (
                              <ConfirmDelete
                                id={note.id}
                                action={deleteLoveNoteAction}
                                title="Remover este carinho?"
                                description="Ele sairá do mural."
                              />
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
