'use server'

import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import {
  challenges,
  diaryEntries,
  letters,
  loveNotes,
  questionAnswers,
  specialDates,
} from '@/lib/db/schema'
import { requireCoupleAction } from '@/lib/session'
import { fail, field, ok, optional, type ActionResult } from '@/lib/types'

function revalidateCorner() {
  revalidatePath('/cantinho')
  revalidatePath('/inicio')
}

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe uma data válida.')

function otherSlot(slot: string) {
  return slot === 'a' ? 'b' : 'a'
}

// --- Cartas -----------------------------------------------------------------

export async function createLetterAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple, member } = await requireCoupleAction()
  const parsed = z
    .object({
      title: z.string().min(1, 'Dê um título à carta.').max(140),
      content: z.string().min(10, 'Escreva um pouco mais — mínimo de 10 caracteres.').max(6000),
    })
    .safeParse({ title: field(formData, 'title'), content: field(formData, 'content') })
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  await db.insert(letters).values({
    coupleId: couple.id,
    authorSlot: member.slot,
    recipientSlot: otherSlot(member.slot),
    title: parsed.data.title,
    content: parsed.data.content,
  })
  revalidateCorner()
  return ok('Carta guardada com carinho.')
}

export async function markLetterReadAction(formData: FormData): Promise<ActionResult> {
  const { couple, member } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Carta não encontrada.')

  const updated = await db
    .update(letters)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(letters.id, id),
        eq(letters.coupleId, couple.id),
        eq(letters.recipientSlot, member.slot),
      ),
    )
    .returning({ id: letters.id })
  if (!updated[0]) return fail('Carta não encontrada.')

  revalidateCorner()
  return ok('Leitura registrada.')
}

export async function deleteLetterAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple, member } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Carta não encontrada.')

  const deleted = await db
    .delete(letters)
    .where(
      and(
        eq(letters.id, id),
        eq(letters.coupleId, couple.id),
        eq(letters.authorSlot, member.slot),
      ),
    )
    .returning({ id: letters.id })
  if (!deleted[0]) return fail('Só quem escreveu a carta pode apagá-la.')

  revalidateCorner()
  return ok('Carta removida.')
}

// --- Diário -----------------------------------------------------------------

export async function createDiaryEntryAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple, member } = await requireCoupleAction()
  const parsed = z
    .object({
      content: z.string().min(3, 'Escreva uma linha sobre o dia.').max(4000),
      mood: z.string().max(30).nullable(),
      date: dateSchema,
    })
    .safeParse({
      content: field(formData, 'content'),
      mood: optional(formData, 'mood'),
      date: field(formData, 'date'),
    })
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  await db.insert(diaryEntries).values({
    coupleId: couple.id,
    authorSlot: member.slot,
    ...parsed.data,
  })
  revalidateCorner()
  return ok('Página escrita no nosso diário.')
}

export async function deleteDiaryEntryAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple, member } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Registro não encontrado.')

  const deleted = await db
    .delete(diaryEntries)
    .where(
      and(
        eq(diaryEntries.id, id),
        eq(diaryEntries.coupleId, couple.id),
        eq(diaryEntries.authorSlot, member.slot),
      ),
    )
    .returning({ id: diaryEntries.id })
  if (!deleted[0]) return fail('Só quem escreveu pode apagar esse registro.')

  revalidateCorner()
  return ok('Registro removido do diário.')
}

// --- Pergunta do dia --------------------------------------------------------

export async function answerQuestionAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple, member } = await requireCoupleAction()
  const parsed = z
    .object({
      question: z.string().min(5, 'Pergunta inválida.').max(200),
      answer: z.string().min(1, 'Escreva sua resposta.').max(1000),
      date: dateSchema,
    })
    .safeParse({
      question: field(formData, 'question'),
      answer: field(formData, 'answer'),
      date: field(formData, 'date'),
    })
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  const existing = await db
    .select({ id: questionAnswers.id })
    .from(questionAnswers)
    .where(
      and(
        eq(questionAnswers.coupleId, couple.id),
        eq(questionAnswers.date, parsed.data.date),
        eq(questionAnswers.authorSlot, member.slot),
      ),
    )
    .limit(1)

  if (existing[0]) {
    await db
      .update(questionAnswers)
      .set({ question: parsed.data.question, answer: parsed.data.answer })
      .where(eq(questionAnswers.id, existing[0].id))
  } else {
    await db.insert(questionAnswers).values({
      coupleId: couple.id,
      authorSlot: member.slot,
      ...parsed.data,
    })
  }

  revalidateCorner()
  return ok('Resposta registrada.')
}

// --- Desafios ---------------------------------------------------------------

export async function createChallengeAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const parsed = z
    .object({
      title: z.string().min(2, 'Dê um nome ao desafio.').max(140),
      description: z.string().max(500).nullable(),
      weekStart: dateSchema,
    })
    .safeParse({
      title: field(formData, 'title'),
      description: optional(formData, 'description'),
      weekStart: field(formData, 'weekStart'),
    })
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  await db.insert(challenges).values({ coupleId: couple.id, ...parsed.data })
  revalidateCorner()
  return ok('Desafio da semana lançado.')
}

export async function toggleChallengeAction(formData: FormData): Promise<ActionResult> {
  const { couple, member } = await requireCoupleAction()
  const id = field(formData, 'id')
  const done = field(formData, 'done') === 'true'
  if (!id) return fail('Desafio não encontrado.')

  const updated = await db
    .update(challenges)
    .set(member.slot === 'a' ? { doneA: done } : { doneB: done })
    .where(and(eq(challenges.id, id), eq(challenges.coupleId, couple.id)))
    .returning({ id: challenges.id })
  if (!updated[0]) return fail('Desafio não encontrado.')

  revalidateCorner()
  return ok(done ? 'Desafio cumprido!' : 'Desafio reaberto.')
}

export async function deleteChallengeAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Desafio não encontrado.')

  await db.delete(challenges).where(and(eq(challenges.id, id), eq(challenges.coupleId, couple.id)))
  revalidateCorner()
  return ok('Desafio removido.')
}

// --- Datas especiais --------------------------------------------------------

export async function createSpecialDateAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const parsed = z
    .object({
      title: z.string().min(2, 'Dê um nome à data.').max(100),
      date: dateSchema,
      recurring: z.boolean(),
      kind: z.string().max(30),
    })
    .safeParse({
      title: field(formData, 'title'),
      date: field(formData, 'date'),
      recurring: field(formData, 'recurring') === 'on',
      kind: field(formData, 'kind') || 'outro',
    })
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  await db.insert(specialDates).values({ coupleId: couple.id, ...parsed.data })
  revalidateCorner()
  return ok('Data especial adicionada.')
}

export async function deleteSpecialDateAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Data não encontrada.')

  await db
    .delete(specialDates)
    .where(and(eq(specialDates.id, id), eq(specialDates.coupleId, couple.id)))
  revalidateCorner()
  return ok('Data removida.')
}

// --- Coisas que amamos ------------------------------------------------------

export async function createLoveNoteAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple, member } = await requireCoupleAction()
  const parsed = z
    .object({ content: z.string().min(2, 'Escreva o que você ama.').max(300) })
    .safeParse({ content: field(formData, 'content') })
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  await db.insert(loveNotes).values({
    coupleId: couple.id,
    aboutSlot: otherSlot(member.slot),
    authorSlot: member.slot,
    content: parsed.data.content,
  })
  revalidateCorner()
  return ok('Guardado no mural de carinhos.')
}

export async function deleteLoveNoteAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple, member } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Registro não encontrado.')

  const deleted = await db
    .delete(loveNotes)
    .where(
      and(
        eq(loveNotes.id, id),
        eq(loveNotes.coupleId, couple.id),
        eq(loveNotes.authorSlot, member.slot),
      ),
    )
    .returning({ id: loveNotes.id })
  if (!deleted[0]) return fail('Só quem escreveu pode remover.')

  revalidateCorner()
  return ok('Removido do mural.')
}
