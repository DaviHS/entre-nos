'use server'

import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { guests, vendorPayments, vendors, weddingTasks } from '@/lib/db/schema'
import { requireCoupleAction } from '@/lib/session'
import { deleteBlobFile, uploadCoupleFile } from '@/lib/blob'
import { fail, field, money, ok, optional, type ActionResult } from '@/lib/types'

function revalidateWedding() {
  revalidatePath('/casamento')
  revalidatePath('/inicio')
}

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe uma data válida.')

// --- Checklist --------------------------------------------------------------

const taskSchema = z.object({
  title: z.string().min(1, 'Descreva a tarefa.').max(140),
  category: z.string().min(1).max(40),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  notes: z.string().max(500).nullable(),
})

function parseTask(formData: FormData) {
  return taskSchema.safeParse({
    title: field(formData, 'title'),
    category: field(formData, 'category') || 'geral',
    dueDate: optional(formData, 'dueDate'),
    notes: optional(formData, 'notes'),
  })
}

export async function createTaskAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const parsed = parseTask(formData)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  await db.insert(weddingTasks).values({ coupleId: couple.id, ...parsed.data })
  revalidateWedding()
  return ok('Tarefa adicionada ao checklist.')
}

export async function updateTaskAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Tarefa não encontrada.')
  const parsed = parseTask(formData)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  const updated = await db
    .update(weddingTasks)
    .set(parsed.data)
    .where(and(eq(weddingTasks.id, id), eq(weddingTasks.coupleId, couple.id)))
    .returning({ id: weddingTasks.id })
  if (!updated[0]) return fail('Tarefa não encontrada.')

  revalidateWedding()
  return ok('Tarefa atualizada.')
}

export async function toggleTaskAction(formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  const done = field(formData, 'done') === 'true'
  if (!id) return fail('Tarefa não encontrada.')

  const updated = await db
    .update(weddingTasks)
    .set({ done, doneAt: done ? new Date() : null })
    .where(and(eq(weddingTasks.id, id), eq(weddingTasks.coupleId, couple.id)))
    .returning({ id: weddingTasks.id })
  if (!updated[0]) return fail('Tarefa não encontrada.')

  revalidateWedding()
  return ok(done ? 'Tarefa concluída.' : 'Tarefa reaberta.')
}

export async function deleteTaskAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Tarefa não encontrada.')

  await db
    .delete(weddingTasks)
    .where(and(eq(weddingTasks.id, id), eq(weddingTasks.coupleId, couple.id)))
  revalidateWedding()
  return ok('Tarefa removida.')
}

// --- Convidados -------------------------------------------------------------

const guestSchema = z.object({
  name: z.string().min(2, 'Informe o nome do convidado.').max(100),
  phone: z.string().max(40).nullable(),
  groupName: z.string().max(60).nullable(),
  status: z.enum(['pendente', 'confirmado', 'recusado']),
  companions: z.number().int().min(0).max(10),
  notes: z.string().max(400).nullable(),
})

function parseGuest(formData: FormData) {
  const companions = Number(field(formData, 'companions') || '0')
  return guestSchema.safeParse({
    name: field(formData, 'name'),
    phone: optional(formData, 'phone'),
    groupName: optional(formData, 'groupName'),
    status: ['pendente', 'confirmado', 'recusado'].includes(field(formData, 'status'))
      ? field(formData, 'status')
      : 'pendente',
    companions: Number.isFinite(companions) ? Math.trunc(companions) : 0,
    notes: optional(formData, 'notes'),
  })
}

export async function createGuestAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const parsed = parseGuest(formData)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  await db.insert(guests).values({ coupleId: couple.id, ...parsed.data })
  revalidateWedding()
  return ok('Convidado adicionado.')
}

export async function updateGuestAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Convidado não encontrado.')
  const parsed = parseGuest(formData)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  const updated = await db
    .update(guests)
    .set(parsed.data)
    .where(and(eq(guests.id, id), eq(guests.coupleId, couple.id)))
    .returning({ id: guests.id })
  if (!updated[0]) return fail('Convidado não encontrado.')

  revalidateWedding()
  return ok('Convidado atualizado.')
}

export async function setGuestStatusAction(formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  const status = field(formData, 'status')
  if (!id || !['pendente', 'confirmado', 'recusado'].includes(status)) {
    return fail('Não foi possível atualizar o convidado.')
  }

  const updated = await db
    .update(guests)
    .set({ status })
    .where(and(eq(guests.id, id), eq(guests.coupleId, couple.id)))
    .returning({ id: guests.id })
  if (!updated[0]) return fail('Convidado não encontrado.')

  revalidateWedding()
  return ok('Presença atualizada.')
}

export async function deleteGuestAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Convidado não encontrado.')

  await db.delete(guests).where(and(eq(guests.id, id), eq(guests.coupleId, couple.id)))
  revalidateWedding()
  return ok('Convidado removido.')
}

// --- Fornecedores -----------------------------------------------------------

const vendorSchema = z.object({
  name: z.string().min(2, 'Informe o nome do fornecedor.').max(100),
  category: z.string().min(1).max(40),
  contact: z.string().max(160).nullable(),
  budgetAmount: z.number().min(0).nullable(),
  contractAmount: z.number().min(0).nullable(),
  notes: z.string().max(600).nullable(),
})

function parseVendor(formData: FormData) {
  return vendorSchema.safeParse({
    name: field(formData, 'name'),
    category: field(formData, 'category') || 'Outros',
    contact: optional(formData, 'contact'),
    budgetAmount: money(formData, 'budgetAmount'),
    contractAmount: money(formData, 'contractAmount'),
    notes: optional(formData, 'notes'),
  })
}

export async function createVendorAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const parsed = parseVendor(formData)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  const file = formData.get('contract')
  let contractPath: string | null = null
  if (file instanceof File && file.size > 0) {
    const upload = await uploadCoupleFile(couple.id, file, 'document')
    if (!upload.ok) return fail(upload.error)
    contractPath = upload.pathname
  }

  await db.insert(vendors).values({ coupleId: couple.id, ...parsed.data, contractPath })
  revalidateWedding()
  return ok('Fornecedor adicionado.')
}

export async function updateVendorAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Fornecedor não encontrado.')
  const parsed = parseVendor(formData)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  const existing = await db
    .select()
    .from(vendors)
    .where(and(eq(vendors.id, id), eq(vendors.coupleId, couple.id)))
    .limit(1)
  if (!existing[0]) return fail('Fornecedor não encontrado.')

  let contractPath = existing[0].contractPath
  const file = formData.get('contract')
  if (file instanceof File && file.size > 0) {
    const upload = await uploadCoupleFile(couple.id, file, 'document')
    if (!upload.ok) return fail(upload.error)
    const previous = contractPath
    contractPath = upload.pathname
    if (previous) await deleteBlobFile(previous)
  }

  await db
    .update(vendors)
    .set({ ...parsed.data, contractPath })
    .where(and(eq(vendors.id, id), eq(vendors.coupleId, couple.id)))

  revalidateWedding()
  return ok('Fornecedor atualizado.')
}

export async function deleteVendorAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Fornecedor não encontrado.')

  const rows = await db
    .delete(vendors)
    .where(and(eq(vendors.id, id), eq(vendors.coupleId, couple.id)))
    .returning({ contractPath: vendors.contractPath })
  if (!rows[0]) return fail('Fornecedor não encontrado.')

  await db
    .delete(vendorPayments)
    .where(and(eq(vendorPayments.vendorId, id), eq(vendorPayments.coupleId, couple.id)))
  await deleteBlobFile(rows[0].contractPath)

  revalidateWedding()
  return ok('Fornecedor removido.')
}

export async function addVendorPaymentAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const parsed = z
    .object({
      vendorId: z.string().min(1, 'Escolha o fornecedor.'),
      amount: z.number().positive('Informe um valor maior que zero.'),
      date: dateSchema,
      description: z.string().max(160).nullable(),
    })
    .safeParse({
      vendorId: field(formData, 'vendorId'),
      amount: money(formData, 'amount') ?? 0,
      date: field(formData, 'date'),
      description: optional(formData, 'description'),
    })
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  const vendor = await db
    .select({ id: vendors.id })
    .from(vendors)
    .where(and(eq(vendors.id, parsed.data.vendorId), eq(vendors.coupleId, couple.id)))
    .limit(1)
  if (!vendor[0]) return fail('Fornecedor não encontrado.')

  await db.insert(vendorPayments).values({ coupleId: couple.id, ...parsed.data })
  revalidateWedding()
  return ok('Pagamento registrado.')
}

export async function deleteVendorPaymentAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Pagamento não encontrado.')

  await db
    .delete(vendorPayments)
    .where(and(eq(vendorPayments.id, id), eq(vendorPayments.coupleId, couple.id)))
  revalidateWedding()
  return ok('Pagamento removido.')
}
