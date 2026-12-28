'use server'

import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { houseItems } from '@/lib/db/schema'
import { requireCoupleAction } from '@/lib/session'
import { deleteBlobFile, uploadCoupleFile } from '@/lib/blob'
import { fail, field, money, ok, optional, type ActionResult } from '@/lib/types'

function revalidateHouse() {
  revalidatePath('/casa')
  revalidatePath('/inicio')
}

const houseSchema = z.object({
  room: z.string().min(1, 'Escolha o cômodo.').max(40),
  category: z.string().min(1, 'Escolha a categoria.').max(40),
  name: z.string().min(1, 'Informe o nome do item.').max(100),
  estimatedPrice: z.number().min(0).nullable(),
  paidPrice: z.number().min(0).nullable(),
  status: z.enum(['ideia', 'comprar', 'comprado']),
  ownerSlot: z.enum(['a', 'b', 'both']).nullable(),
  link: z.string().max(500).nullable(),
  notes: z.string().max(500).nullable(),
})

function parseHouseItem(formData: FormData) {
  const owner = field(formData, 'ownerSlot')
  return houseSchema.safeParse({
    room: field(formData, 'room'),
    category: field(formData, 'category'),
    name: field(formData, 'name'),
    estimatedPrice: money(formData, 'estimatedPrice'),
    paidPrice: money(formData, 'paidPrice'),
    status: ['ideia', 'comprar', 'comprado'].includes(field(formData, 'status'))
      ? field(formData, 'status')
      : 'ideia',
    ownerSlot: ['a', 'b', 'both'].includes(owner) ? owner : null,
    link: optional(formData, 'link'),
    notes: optional(formData, 'notes'),
  })
}

export async function createHouseItemAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const parsed = parseHouseItem(formData)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  let imagePath: string | null = null
  const file = formData.get('image')
  if (file instanceof File && file.size > 0) {
    const upload = await uploadCoupleFile(couple.id, file, 'image')
    if (!upload.ok) return fail(upload.error)
    imagePath = upload.pathname
  }

  await db.insert(houseItems).values({ coupleId: couple.id, ...parsed.data, imagePath })
  revalidateHouse()
  return ok('Item adicionado à nossa casa.')
}

export async function updateHouseItemAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Item não encontrado.')
  const parsed = parseHouseItem(formData)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  const existing = await db
    .select({ imagePath: houseItems.imagePath })
    .from(houseItems)
    .where(and(eq(houseItems.id, id), eq(houseItems.coupleId, couple.id)))
    .limit(1)
  if (!existing[0]) return fail('Item não encontrado.')

  let imagePath = existing[0].imagePath
  const file = formData.get('image')
  if (file instanceof File && file.size > 0) {
    const upload = await uploadCoupleFile(couple.id, file, 'image')
    if (!upload.ok) return fail(upload.error)
    if (imagePath) await deleteBlobFile(imagePath)
    imagePath = upload.pathname
  }

  await db
    .update(houseItems)
    .set({ ...parsed.data, imagePath })
    .where(and(eq(houseItems.id, id), eq(houseItems.coupleId, couple.id)))

  revalidateHouse()
  return ok('Item atualizado.')
}

export async function setHouseStatusAction(formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  const status = field(formData, 'status')
  if (!id || !['ideia', 'comprar', 'comprado'].includes(status)) {
    return fail('Não foi possível atualizar o item.')
  }

  const updated = await db
    .update(houseItems)
    .set({ status })
    .where(and(eq(houseItems.id, id), eq(houseItems.coupleId, couple.id)))
    .returning({ id: houseItems.id })
  if (!updated[0]) return fail('Item não encontrado.')

  revalidateHouse()
  return ok('Situação atualizada.')
}

export async function deleteHouseItemAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Item não encontrado.')

  const rows = await db
    .delete(houseItems)
    .where(and(eq(houseItems.id, id), eq(houseItems.coupleId, couple.id)))
    .returning({ imagePath: houseItems.imagePath })
  if (!rows[0]) return fail('Item não encontrado.')

  await deleteBlobFile(rows[0].imagePath)
  revalidateHouse()
  return ok('Item removido.')
}
