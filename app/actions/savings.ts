'use server'

import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { goalContributions, savingsGoals } from '@/lib/db/schema'
import { requireCoupleAction } from '@/lib/session'
import { fail, field, money, ok, optional, type ActionResult } from '@/lib/types'

function revalidateSavings() {
  revalidatePath('/caixinhas')
  revalidatePath('/inicio')
}

const goalSchema = z.object({
  name: z.string().min(2, 'Dê um nome à caixinha.').max(60),
  description: z.string().max(280).nullable(),
  targetAmount: z.number().positive('Informe uma meta maior que zero.'),
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida.').nullable(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable(),
})

function parseGoal(formData: FormData) {
  return goalSchema.safeParse({
    name: field(formData, 'name'),
    description: optional(formData, 'description'),
    targetAmount: money(formData, 'targetAmount') ?? 0,
    targetDate: optional(formData, 'targetDate'),
    color: optional(formData, 'color'),
  })
}

export async function createGoalAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const parsed = parseGoal(formData)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  await db.insert(savingsGoals).values({
    coupleId: couple.id,
    name: parsed.data.name,
    description: parsed.data.description,
    targetAmount: parsed.data.targetAmount,
    targetDate: parsed.data.targetDate,
    color: parsed.data.color ?? '#B77C74',
  })
  revalidateSavings()
  return ok('Caixinha criada.')
}

export async function updateGoalAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Caixinha não encontrada.')
  const parsed = parseGoal(formData)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  const updated = await db
    .update(savingsGoals)
    .set({
      name: parsed.data.name,
      description: parsed.data.description,
      targetAmount: parsed.data.targetAmount,
      targetDate: parsed.data.targetDate,
      color: parsed.data.color ?? '#B77C74',
    })
    .where(and(eq(savingsGoals.id, id), eq(savingsGoals.coupleId, couple.id)))
    .returning({ id: savingsGoals.id })
  if (!updated[0]) return fail('Caixinha não encontrada.')

  revalidateSavings()
  return ok('Caixinha atualizada.')
}

export async function deleteGoalAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Caixinha não encontrada.')

  await db
    .delete(goalContributions)
    .where(and(eq(goalContributions.goalId, id), eq(goalContributions.coupleId, couple.id)))
  await db
    .delete(savingsGoals)
    .where(and(eq(savingsGoals.id, id), eq(savingsGoals.coupleId, couple.id)))

  revalidateSavings()
  return ok('Caixinha removida.')
}

export async function goalBalance(goalId: string, coupleId: string) {
  const rows = await db
    .select()
    .from(goalContributions)
    .where(and(eq(goalContributions.goalId, goalId), eq(goalContributions.coupleId, coupleId)))
  return rows.reduce((sum, row) => {
    const amount = Number(row.amount)
    return row.kind === 'deposit' || row.kind === 'transfer_in' ? sum + amount : sum - amount
  }, 0)
}

const contributionSchema = z.object({
  goalId: z.string().min(1, 'Escolha uma caixinha.'),
  amount: z.number().positive('Informe um valor maior que zero.'),
  kind: z.enum(['deposit', 'withdrawal', 'transfer_out', 'transfer_in']),
  slot: z.enum(['a', 'b', 'both']),
  note: z.string().max(160).nullable(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe uma data válida.'),
})

export async function addContributionAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const parsed = contributionSchema.safeParse({
    goalId: field(formData, 'goalId'),
    amount: money(formData, 'amount') ?? 0,
    kind: field(formData, 'kind'),
    slot: ['a', 'b', 'both'].includes(field(formData, 'slot')) ? field(formData, 'slot') : 'both',
    note: optional(formData, 'note'),
    date: field(formData, 'date'),
  })
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  const { goalId, amount, kind } = parsed.data
  const goal = await db
    .select()
    .from(savingsGoals)
    .where(and(eq(savingsGoals.id, goalId), eq(savingsGoals.coupleId, couple.id)))
    .limit(1)
  if (!goal[0]) return fail('Caixinha não encontrada.')

  if (kind === 'withdrawal' || kind === 'transfer_out') {
    const balance = await goalBalance(goalId, couple.id)
    if (amount > balance) {
      return fail('O valor é maior do que o saldo guardado nessa caixinha.')
    }
  }

  if (kind === 'transfer_out') {
    const toGoalId = field(formData, 'toGoalId')
    if (!toGoalId || toGoalId === goalId) return fail('Escolha outra caixinha de destino.')
    const target = await db
      .select({ id: savingsGoals.id })
      .from(savingsGoals)
      .where(and(eq(savingsGoals.id, toGoalId), eq(savingsGoals.coupleId, couple.id)))
      .limit(1)
    if (!target[0]) return fail('Caixinha de destino não encontrada.')

    await db.insert(goalContributions).values([
      {
        coupleId: couple.id,
        goalId,
        amount,
        kind: 'transfer_out',
        slot: parsed.data.slot,
        note: parsed.data.note,
        date: parsed.data.date,
      },
      {
        coupleId: couple.id,
        goalId: toGoalId,
        amount,
        kind: 'transfer_in',
        slot: parsed.data.slot,
        note: parsed.data.note,
        date: parsed.data.date,
      },
    ])
    revalidateSavings()
    return ok('Transferência registrada entre caixinhas.')
  }

  await db.insert(goalContributions).values({
    coupleId: couple.id,
    goalId,
    amount,
    kind,
    slot: parsed.data.slot,
    note: parsed.data.note,
    date: parsed.data.date,
  })
  revalidateSavings()
  return ok(kind === 'deposit' ? 'Depósito registrado.' : 'Retirada registrada.')
}

export async function deleteContributionAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Movimentação não encontrada.')

  await db
    .delete(goalContributions)
    .where(and(eq(goalContributions.id, id), eq(goalContributions.coupleId, couple.id)))

  revalidateSavings()
  return ok('Movimentação removida.')
}
