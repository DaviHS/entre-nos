'use server'

import { revalidatePath } from 'next/cache'
import { and, eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { financeCategories, transactions } from '@/lib/db/schema'
import { requireCoupleAction } from '@/lib/session'
import { fail, field, money, ok, optional, type ActionResult } from '@/lib/types'

function revalidateFinance() {
  revalidatePath('/financeiro')
  revalidatePath('/inicio')
}

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe uma data válida.')

const txSchema = z.object({
  kind: z.enum(['income', 'expense']),
  description: z.string().min(1, 'Descreva o lançamento.').max(140),
  amount: z.number().positive('Informe um valor maior que zero.'),
  categoryId: z.string().nullable(),
  split: z.enum(['shared', 'individual']),
  slot: z.enum(['a', 'b', 'both']),
  date: dateSchema,
  status: z.enum(['paid', 'pending']),
  recurring: z.boolean(),
  recurrence: z.string().nullable(),
  notes: z.string().nullable(),
})

function parseTransaction(formData: FormData) {
  return txSchema.safeParse({
    kind: field(formData, 'kind') === 'income' ? 'income' : 'expense',
    description: field(formData, 'description'),
    amount: money(formData, 'amount') ?? 0,
    categoryId: optional(formData, 'categoryId'),
    split: field(formData, 'split') === 'individual' ? 'individual' : 'shared',
    slot: ['a', 'b', 'both'].includes(field(formData, 'slot')) ? field(formData, 'slot') : 'both',
    date: field(formData, 'date'),
    status: field(formData, 'status') === 'pending' ? 'pending' : 'paid',
    recurring: field(formData, 'recurring') === 'on',
    recurrence:
      field(formData, 'recurring') === 'on' && ['monthly', 'weekly', 'yearly'].includes(field(formData, 'recurrence'))
        ? field(formData, 'recurrence')
        : null,
    notes: optional(formData, 'notes'),
  })
}

export async function createTransactionAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const parsed = parseTransaction(formData)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  await db.insert(transactions).values({ coupleId: couple.id, ...parsed.data })
  revalidateFinance()
  return ok('Lançamento adicionado.')
}

export async function updateTransactionAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Lançamento não encontrado.')

  const parsed = parseTransaction(formData)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  const updated = await db
    .update(transactions)
    .set(parsed.data)
    .where(and(eq(transactions.id, id), eq(transactions.coupleId, couple.id)))
    .returning({ id: transactions.id })
  if (!updated[0]) return fail('Lançamento não encontrado.')

  revalidateFinance()
  return ok('Lançamento atualizado.')
}

export async function deleteTransactionAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Lançamento não encontrado.')

  await db
    .delete(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.coupleId, couple.id)))

  revalidateFinance()
  return ok('Lançamento removido.')
}

export async function setTransactionStatusAction(formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  const status = field(formData, 'status') === 'paid' ? 'paid' : 'pending'
  if (!id) return fail('Lançamento não encontrado.')

  const updated = await db
    .update(transactions)
    .set({ status })
    .where(and(eq(transactions.id, id), eq(transactions.coupleId, couple.id)))
    .returning({ id: transactions.id })
  if (!updated[0]) return fail('Lançamento não encontrado.')

  revalidateFinance()
  return ok(status === 'paid' ? 'Marcado como concluído.' : 'Marcado como pendente.')
}

const categorySchema = z.object({
  name: z.string().min(2, 'Dê um nome à categoria.').max(40),
  kind: z.enum(['income', 'expense']),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Escolha uma cor.').nullable(),
})

export async function createCategoryAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const parsed = categorySchema.safeParse({
    name: field(formData, 'name'),
    kind: field(formData, 'kind') === 'income' ? 'income' : 'expense',
    color: optional(formData, 'color'),
  })
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  const existing = await db
    .select({ id: financeCategories.id })
    .from(financeCategories)
    .where(
      and(
        eq(financeCategories.coupleId, couple.id),
        eq(financeCategories.kind, parsed.data.kind),
        sql`lower(${financeCategories.name}) = lower(${parsed.data.name})`,
      ),
    )
    .limit(1)
  if (existing[0]) return fail('Já existe uma categoria com esse nome.')

  await db.insert(financeCategories).values({ coupleId: couple.id, ...parsed.data })
  revalidateFinance()
  revalidatePath('/caixinhas')
  return ok('Categoria criada.')
}

export async function deleteCategoryAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Categoria não encontrada.')

  const inUse = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(transactions)
    .where(and(eq(transactions.coupleId, couple.id), eq(transactions.categoryId, id)))
  if ((inUse[0]?.count ?? 0) > 0) {
    return fail('Essa categoria está em uso em alguns lançamentos.')
  }

  await db
    .delete(financeCategories)
    .where(and(eq(financeCategories.id, id), eq(financeCategories.coupleId, couple.id)))

  revalidateFinance()
  revalidatePath('/caixinhas')
  return ok('Categoria removida.')
}
