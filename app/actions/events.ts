'use server'

import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { events } from '@/lib/db/schema'
import { requireCoupleAction } from '@/lib/session'
import { fail, field, ok, optional, type ActionResult } from '@/lib/types'

function revalidateAgenda() {
  revalidatePath('/agenda')
  revalidatePath('/inicio')
}

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe a data do compromisso.')
const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Informe um horário válido.')

const eventSchema = z.object({
  title: z.string().min(1, 'Dê um nome ao compromisso.').max(140),
  description: z.string().max(600).nullable(),
  location: z.string().max(160).nullable(),
  date: dateSchema,
  allDay: z.boolean(),
  startTime: z.string(),
  endTime: z.string(),
  category: z.enum(['pessoal', 'casal', 'familia', 'financeiro', 'casamento', 'viagens']),
  ownerSlot: z.enum(['a', 'b', 'shared']),
  reminderMinutes: z.number().int().min(0).max(10080).nullable(),
})

function parseEvent(formData: FormData) {
  return eventSchema.safeParse({
    title: field(formData, 'title'),
    description: optional(formData, 'description'),
    location: optional(formData, 'location'),
    date: field(formData, 'date'),
    allDay: field(formData, 'allDay') === 'on',
    startTime: field(formData, 'startTime') || '09:00',
    endTime: field(formData, 'endTime'),
    category: ['pessoal', 'casal', 'familia', 'financeiro', 'casamento', 'viagens'].includes(
      field(formData, 'category'),
    )
      ? field(formData, 'category')
      : 'casal',
    ownerSlot: ['a', 'b', 'shared'].includes(field(formData, 'ownerSlot'))
      ? field(formData, 'ownerSlot')
      : 'shared',
    reminderMinutes: field(formData, 'reminderMinutes')
      ? Number(field(formData, 'reminderMinutes'))
      : null,
  })
}

function toWall(data: z.infer<typeof eventSchema>) {
  if (data.allDay) {
    return { startAt: `${data.date} 00:00:00`, endAt: null as string | null }
  }
  const startCheck = timeSchema.safeParse(data.startTime)
  if (!startCheck.success) return null
  let endAt: string | null = null
  if (data.endTime) {
    const endCheck = timeSchema.safeParse(data.endTime)
    if (!endCheck.success) return null
    endAt = `${data.date} ${data.endTime}:00`
  }
  return { startAt: `${data.date} ${data.startTime}:00`, endAt }
}

export async function createEventAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const parsed = parseEvent(formData)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  const times = toWall(parsed.data)
  if (!times) return fail('Informe horários válidos.')

  await db.insert(events).values({
    coupleId: couple.id,
    title: parsed.data.title,
    description: parsed.data.description,
    location: parsed.data.location,
    allDay: parsed.data.allDay,
    startAt: times.startAt,
    endAt: times.endAt,
    category: parsed.data.category,
    ownerSlot: parsed.data.ownerSlot,
    reminderMinutes: parsed.data.reminderMinutes,
  })
  revalidateAgenda()
  return ok('Compromisso adicionado à agenda.')
}

export async function updateEventAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Compromisso não encontrado.')

  const parsed = parseEvent(formData)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  const times = toWall(parsed.data)
  if (!times) return fail('Informe horários válidos.')

  const updated = await db
    .update(events)
    .set({
      title: parsed.data.title,
      description: parsed.data.description,
      location: parsed.data.location,
      allDay: parsed.data.allDay,
      startAt: times.startAt,
      endAt: times.endAt,
      category: parsed.data.category,
      ownerSlot: parsed.data.ownerSlot,
      reminderMinutes: parsed.data.reminderMinutes,
    })
    .where(and(eq(events.id, id), eq(events.coupleId, couple.id)))
    .returning({ id: events.id })
  if (!updated[0]) return fail('Compromisso não encontrado.')

  revalidateAgenda()
  return ok('Compromisso atualizado.')
}

export async function deleteEventAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Compromisso não encontrado.')

  await db.delete(events).where(and(eq(events.id, id), eq(events.coupleId, couple.id)))
  revalidateAgenda()
  return ok('Compromisso removido.')
}
