'use server'

import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { dreams } from '@/lib/db/schema'
import { requireCoupleAction } from '@/lib/session'
import { deleteBlobFile, uploadCoupleFile } from '@/lib/blob'
import { fail, field, ok, optional, type ActionResult } from '@/lib/types'

function revalidateDreams() {
  revalidatePath('/sonhos')
  revalidatePath('/inicio')
}

const categories = ['lugar', 'viagem', 'experiencia', 'objeto', 'projeto', 'meta'] as const
const priorities = ['alta', 'media', 'baixa'] as const
const statuses = ['sonhando', 'planejando', 'realizado'] as const

const dreamSchema = z.object({
  title: z.string().min(2, 'Dê um nome ao sonho.').max(140),
  description: z.string().max(600).nullable(),
  category: z.enum(categories),
  priority: z.enum(priorities),
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida.').nullable(),
  status: z.enum(statuses),
})

function parseDream(formData: FormData) {
  const category = field(formData, 'category')
  const priority = field(formData, 'priority')
  const status = field(formData, 'status')
  return dreamSchema.safeParse({
    title: field(formData, 'title'),
    description: optional(formData, 'description'),
    category: (categories as readonly string[]).includes(category) ? category : 'experiencia',
    priority: (priorities as readonly string[]).includes(priority) ? priority : 'media',
    targetDate: optional(formData, 'targetDate'),
    status: (statuses as readonly string[]).includes(status) ? status : 'sonhando',
  })
}

export async function createDreamAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const parsed = parseDream(formData)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  let imagePath: string | null = null
  const file = formData.get('image')
  if (file instanceof File && file.size > 0) {
    const upload = await uploadCoupleFile(couple.id, file, 'image')
    if (!upload.ok) return fail(upload.error)
    imagePath = upload.pathname
  }

  await db.insert(dreams).values({ coupleId: couple.id, ...parsed.data, imagePath })
  revalidateDreams()
  return ok('Sonho registrado.')
}

export async function updateDreamAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Sonho não encontrado.')
  const parsed = parseDream(formData)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  const existing = await db
    .select({ imagePath: dreams.imagePath })
    .from(dreams)
    .where(and(eq(dreams.id, id), eq(dreams.coupleId, couple.id)))
    .limit(1)
  if (!existing[0]) return fail('Sonho não encontrado.')

  let imagePath = existing[0].imagePath
  const file = formData.get('image')
  if (file instanceof File && file.size > 0) {
    const upload = await uploadCoupleFile(couple.id, file, 'image')
    if (!upload.ok) return fail(upload.error)
    if (imagePath) await deleteBlobFile(imagePath)
    imagePath = upload.pathname
  }

  await db
    .update(dreams)
    .set({ ...parsed.data, imagePath })
    .where(and(eq(dreams.id, id), eq(dreams.coupleId, couple.id)))

  revalidateDreams()
  return ok('Sonho atualizado.')
}

export async function setDreamStatusAction(formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  const status = field(formData, 'status')
  if (!id || !(statuses as readonly string[]).includes(status)) {
    return fail('Não foi possível atualizar o sonho.')
  }

  const updated = await db
    .update(dreams)
    .set({ status })
    .where(and(eq(dreams.id, id), eq(dreams.coupleId, couple.id)))
    .returning({ id: dreams.id })
  if (!updated[0]) return fail('Sonho não encontrado.')

  revalidateDreams()
  return ok('Sonho atualizado.')
}

export async function deleteDreamAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Sonho não encontrado.')

  const rows = await db
    .delete(dreams)
    .where(and(eq(dreams.id, id), eq(dreams.coupleId, couple.id)))
    .returning({ imagePath: dreams.imagePath })
  if (!rows[0]) return fail('Sonho não encontrado.')

  await deleteBlobFile(rows[0].imagePath)
  revalidateDreams()
  return ok('Sonho removido.')
}
