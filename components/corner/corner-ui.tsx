'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Check, Mail, MailOpen, Shuffle } from 'lucide-react'
import {
  answerQuestionAction,
  createChallengeAction,
  createDiaryEntryAction,
  createLetterAction,
  createLoveNoteAction,
  createSpecialDateAction,
  deleteChallengeAction,
  deleteDiaryEntryAction,
  deleteLetterAction,
  markLetterReadAction,
  toggleChallengeAction,
} from '@/app/actions/corner'
import { CHALLENGE_IDEAS } from '@/lib/constants'
import { formatDateLong } from '@/lib/format'
import { cn } from '@/lib/utils'
import { FormDialog } from '@/components/form-dialog'
import { ConfirmDelete } from '@/components/confirm-delete'
import { NativeSelect } from '@/components/native-select'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field, FieldLabel } from '@/components/ui/field'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'

// --- Cartas -----------------------------------------------------------------

export type LetterValue = {
  id: string
  authorSlot: string
  recipientSlot: string
  title: string
  content: string
  readAt: string | null
  createdAt: string
}

export function LetterDialog({ trigger }: { trigger: React.ReactElement }) {
  return (
    <FormDialog
      trigger={trigger}
      title="Escrever uma carta"
      description="Palavras que ficam guardadas para sempre."
      action={createLetterAction}
      submitLabel="Selar carta"
    >
      <Field>
        <FieldLabel htmlFor="letter-title">Título</FieldLabel>
        <Input
          id="letter-title"
          name="title"
          required
          maxLength={140}
          placeholder="Ex.: Para ler numa manhã de domingo"
          className="h-10 rounded-xl bg-card px-3"
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="letter-content">Sua carta</FieldLabel>
        <Textarea
          id="letter-content"
          name="content"
          rows={8}
          required
          maxLength={6000}
          placeholder="Escreva com calma, do jeito que você falaria com carinho..."
          className="rounded-xl bg-card px-3 leading-relaxed"
        />
      </Field>
    </FormDialog>
  )
}

export function LettersList({
  letters,
  memberSlot,
  partnerA,
  partnerB,
}: {
  letters: LetterValue[]
  memberSlot: string
  partnerA: string
  partnerB: string
}) {
  const [pending, startTransition] = useTransition()
  const [openLetter, setOpenLetter] = useState<LetterValue | null>(null)

  const nameFor = (slot: string) => (slot === 'a' ? partnerA : partnerB)

  function open(letter: LetterValue) {
    setOpenLetter(letter)
    if (letter.recipientSlot === memberSlot && !letter.readAt) {
      const formData = new FormData()
      formData.set('id', letter.id)
      startTransition(async () => {
        await markLetterReadAction(formData)
      })
    }
  }

  return (
    <>
      <ul className="flex flex-col gap-4">
        {letters.map((letter) => {
          const mine = letter.authorSlot === memberSlot
          const unread = !mine && !letter.readAt
          return (
            <li
              key={letter.id}
              className={cn(
                'flex items-center gap-4 rounded-2xl border p-4 transition-colors',
                unread ? 'border-primary/40 bg-rose-soft/40' : 'border-border/80 bg-card',
              )}
            >
              <button
                type="button"
                onClick={() => open(letter)}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-4 text-left"
                aria-label={`Abrir carta ${letter.title}`}
              >
                <span
                  className={cn(
                    'flex size-11 shrink-0 items-center justify-center rounded-full',
                    unread ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground',
                  )}
                >
                  {unread ? (
                    <Mail className="size-5" aria-hidden="true" />
                  ) : (
                    <MailOpen className="size-5" aria-hidden="true" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-display text-lg leading-tight">{letter.title}</span>
                    {unread && (
                      <Badge className="rounded-full bg-primary text-primary-foreground hover:bg-primary">
                        Nova
                      </Badge>
                    )}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {mine
                      ? `De você para ${nameFor(letter.recipientSlot)}`
                      : `De ${nameFor(letter.authorSlot)} para você`}{' '}
                    · {formatDateLong(letter.createdAt.slice(0, 10))}
                  </span>
                </span>
              </button>
              {mine && (
                <ConfirmDelete
                  id={letter.id}
                  action={deleteLetterAction}
                  title="Excluir esta carta?"
                  description="A carta será removida para vocês dois."
                />
              )}
            </li>
          )
        })}
      </ul>

      <Dialog
        open={Boolean(openLetter)}
        onOpenChange={(next) => {
          if (!next) setOpenLetter(null)
        }}
      >
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
          {openLetter && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-2xl">{openLetter.title}</DialogTitle>
                <DialogDescription>
                  De {nameFor(openLetter.authorSlot)} para {nameFor(openLetter.recipientSlot)} ·{' '}
                  {formatDateLong(openLetter.createdAt.slice(0, 10))}
                </DialogDescription>
              </DialogHeader>
              <div className="paper rounded-2xl border border-border/80 p-5">
                <p className="text-[15px] leading-relaxed whitespace-pre-line">{openLetter.content}</p>
              </div>
              <p className="text-right text-xs text-muted-foreground">
                {pending ? 'Guardando leitura...' : 'Com carinho, de quem te ama.'}
              </p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

// --- Diário -----------------------------------------------------------------

export function DiaryDialog({ trigger, today }: { trigger: React.ReactElement; today: string }) {
  return (
    <FormDialog
      trigger={trigger}
      title="Escrever no diário"
      description="Um registro simples do dia de hoje — para relerem daqui a alguns anos."
      action={createDiaryEntryAction}
      submitLabel="Salvar no diário"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="diary-date">Dia</FieldLabel>
          <Input
            id="diary-date"
            name="date"
            type="date"
            required
            defaultValue={today}
            className="h-10 rounded-xl bg-card px-3"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="diary-mood">Como foi?</FieldLabel>
          <NativeSelect id="diary-mood" name="mood" defaultValue="grato">
            <option value="grato">Grato</option>
            <option value="feliz">Feliz</option>
            <option value="calmo">Calmo</option>
            <option value="saudade">Com saudade</option>
            <option value="cansado">Cansado</option>
            <option value="emocionado">Emocionado</option>
          </NativeSelect>
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor="diary-content">O que aconteceu hoje?</FieldLabel>
        <Textarea
          id="diary-content"
          name="content"
          rows={5}
          required
          maxLength={4000}
          placeholder="Conte um detalhe do dia que vale a pena lembrar..."
          className="rounded-xl bg-card px-3 leading-relaxed"
        />
      </Field>
    </FormDialog>
  )
}

// --- Pergunta do dia --------------------------------------------------------

export function QuestionForm({
  question,
  today,
  existingAnswer,
  partnerName,
}: {
  question: string
  today: string
  existingAnswer: string | null
  partnerName: string
}) {
  const [pending, startTransition] = useTransition()
  const [answer, setAnswer] = useState(existingAnswer ?? '')

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    startTransition(async () => {
      const res = await answerQuestionAction(null, formData)
      if (res.ok) toast.success(res.message ?? 'Resposta registrada.')
      else toast.error(res.error ?? 'Não foi possível salvar.')
    })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <input type="hidden" name="question" value={question} />
      <input type="hidden" name="date" value={today} />
      <blockquote className="rounded-2xl border border-border/80 bg-card p-5">
        <p className="text-xs font-medium tracking-[0.14em] text-primary uppercase">Pergunta de hoje</p>
        <p className="mt-2 font-display text-2xl leading-snug text-balance">{question}</p>
      </blockquote>
      <Field>
        <FieldLabel htmlFor="question-answer">Sua resposta</FieldLabel>
        <Textarea
          id="question-answer"
          name="answer"
          rows={3}
          required
          maxLength={1000}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder={`Responda do seu jeito — ${partnerName} vai adorar ler.`}
          className="rounded-xl bg-card px-3 leading-relaxed"
        />
      </Field>
      <Button type="submit" className="w-fit rounded-xl" disabled={pending}>
        {existingAnswer ? 'Atualizar resposta' : 'Salvar resposta'}
      </Button>
    </form>
  )
}

// --- Desafios ---------------------------------------------------------------

export function ChallengeDialog({
  trigger,
  weekStart,
}: {
  trigger: React.ReactElement
  weekStart: string
}) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')

  function shuffleIdea() {
    const idea = CHALLENGE_IDEAS[Math.floor(Math.random() * CHALLENGE_IDEAS.length)]
    setTitle(idea.title)
    setDescription(idea.description)
  }

  return (
    <FormDialog
      trigger={trigger}
      title="Desafio da semana"
      description="Escolham um desafio para viverem juntos nos próximos dias."
      action={createChallengeAction}
      submitLabel="Lançar desafio"
    >
      <input type="hidden" name="weekStart" value={weekStart} />
      <Button type="button" variant="outline" size="sm" className="w-fit rounded-xl" onClick={shuffleIdea}>
        <Shuffle data-icon="inline-start" aria-hidden="true" />
        Sortear uma ideia
      </Button>
      <Field>
        <FieldLabel htmlFor="challenge-title">Desafio</FieldLabel>
        <Input
          id="challenge-title"
          name="title"
          required
          maxLength={140}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex.: Noite sem telas"
          className="h-10 rounded-xl bg-card px-3"
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="challenge-description">Como fazer?</FieldLabel>
        <Textarea
          id="challenge-description"
          name="description"
          rows={2}
          maxLength={500}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Opcional"
          className="rounded-xl bg-card px-3"
        />
      </Field>
    </FormDialog>
  )
}

export type ChallengeValue = {
  id: string
  title: string
  description: string | null
  weekStart: string
  doneA: boolean
  doneB: boolean
}

export function ChallengesList({
  challenges,
  memberSlot,
  partnerA,
  partnerB,
}: {
  challenges: ChallengeValue[]
  memberSlot: string
  partnerA: string
  partnerB: string
}) {
  const [pending, startTransition] = useTransition()

  function toggle(challenge: ChallengeValue) {
    const mine = memberSlot === 'a' ? challenge.doneA : challenge.doneB
    const formData = new FormData()
    formData.set('id', challenge.id)
    formData.set('done', mine ? 'false' : 'true')
    startTransition(async () => {
      const res = await toggleChallengeAction(formData)
      if (res.ok) toast.success(res.message ?? 'Atualizado.')
      else toast.error(res.error ?? 'Não foi possível atualizar.')
    })
  }

  return (
    <ul className="flex flex-col gap-4">
      {challenges.map((challenge) => {
        const mine = memberSlot === 'a' ? challenge.doneA : challenge.doneB
        const both = challenge.doneA && challenge.doneB
        return (
          <li
            key={challenge.id}
            className={cn(
              'flex items-start gap-4 rounded-2xl border p-4',
              both ? 'border-sage/40 bg-sage-soft/50' : 'border-border/80 bg-card',
            )}
          >
            <button
              type="button"
              onClick={() => toggle(challenge)}
              disabled={pending}
              aria-pressed={mine}
              aria-label={mine ? `Desmarcar ${challenge.title}` : `Marcar ${challenge.title} como cumprido`}
              className={cn(
                'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border transition-colors',
                mine
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card hover:border-primary',
              )}
            >
              {mine && <Check className="size-3.5" aria-hidden="true" />}
            </button>
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg leading-tight">{challenge.title}</p>
              {challenge.description && (
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {challenge.description}
                </p>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                <Badge variant={challenge.doneA ? 'default' : 'secondary'} className="rounded-full">
                  {partnerA} {challenge.doneA ? 'fez' : 'pendente'}
                </Badge>
                <Badge variant={challenge.doneB ? 'default' : 'secondary'} className="rounded-full">
                  {partnerB} {challenge.doneB ? 'fez' : 'pendente'}
                </Badge>
                {both && (
                  <Badge className="rounded-full bg-sage text-white hover:bg-sage">
                    Desafio cumprido
                  </Badge>
                )}
              </div>
            </div>
            <ConfirmDelete
              id={challenge.id}
              action={deleteChallengeAction}
              title="Excluir este desafio?"
              description={`"${challenge.title}" sairá da lista de desafios.`}
            />
          </li>
        )
      })}
    </ul>
  )
}

// --- Datas especiais --------------------------------------------------------

export function SpecialDateDialog({ trigger }: { trigger: React.ReactElement }) {
  return (
    <FormDialog
      trigger={trigger}
      title="Nova data especial"
      description="Aniversários, início do namoro, noivado, casamento..."
      action={createSpecialDateAction}
      submitLabel="Adicionar data"
    >
      <Field>
        <FieldLabel htmlFor="date-title">Nome da data</FieldLabel>
        <Input
          id="date-title"
          name="title"
          required
          maxLength={100}
          placeholder="Ex.: Aniversário de namoro"
          className="h-10 rounded-xl bg-card px-3"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="date-date">Data</FieldLabel>
          <Input
            id="date-date"
            name="date"
            type="date"
            required
            className="h-10 rounded-xl bg-card px-3"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="date-kind">Tipo</FieldLabel>
          <NativeSelect id="date-kind" name="kind" defaultValue="outro">
            <option value="namoro">Namoro</option>
            <option value="noivado">Noivado</option>
            <option value="casamento">Casamento</option>
            <option value="aniversario">Aniversário</option>
            <option value="outro">Outro</option>
          </NativeSelect>
        </Field>
      </div>
      <label htmlFor="date-recurring" className="flex items-center gap-3 text-sm">
        <input
          id="date-recurring"
          name="recurring"
          type="checkbox"
          defaultChecked
          className="size-4 accent-[var(--primary)]"
        />
        Repetir todos os anos
      </label>
    </FormDialog>
  )
}

// --- Coisas que amamos ------------------------------------------------------

export function LoveNoteDialog({
  trigger,
  partnerName,
}: {
  trigger: React.ReactElement
  partnerName: string
}) {
  return (
    <FormDialog
      trigger={trigger}
      title={`O que você ama em ${partnerName}?`}
      description="Pequenos detalhes que fazem seu coração sorrir."
      action={createLoveNoteAction}
      submitLabel="Guardar carinho"
    >
      <Field>
        <FieldLabel htmlFor="love-content">Carinho</FieldLabel>
        <Textarea
          id="love-content"
          name="content"
          rows={3}
          required
          maxLength={300}
          placeholder="Ex.: Do jeito que você canta baixinho enquanto cozinha."
          className="rounded-xl bg-card px-3 leading-relaxed"
        />
      </Field>
    </FormDialog>
  )
}


