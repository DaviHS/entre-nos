'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { and, eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { coupleMembers, couples, transactions } from '@/lib/db/schema'
import { generateInviteCode, seedCoupleDefaults, seedDemoData } from '@/lib/seed'
import { requireCoupleAction, getAuthSession } from '@/lib/session'
import { fail, field, money, ok, optional, type ActionResult } from '@/lib/types'

const DEMO = {
  partnerA: 'Davi',
  partnerB: 'Glenda',
  startDate: '2023-05-20',
  name: 'Nosso espaço',
}

function nextWeddingDate() {
  // Sempre um 14 de novembro do próximo ano — data redonda e crível para o exemplo.
  return `${new Date().getFullYear() + 1}-11-14`
}

const ISODate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use uma data válida.')

export async function createCoupleAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const session = await getAuthSession()
  if (!session?.user) return fail('Sua sessão expirou. Entre novamente.')

  const existing = await db
    .select({ id: coupleMembers.id })
    .from(coupleMembers)
    .where(eq(coupleMembers.userId, session.user.id))
    .limit(1)
  if (existing[0]) return ok('Você já tem um espaço.')

  const withDemo = field(formData, 'demo') === 'on'
  const parsed = z
    .object({
      partnerA: z.string().min(1, 'Informe o nome de um dos parceiros.').max(60),
      partnerB: z.string().min(1, 'Informe o nome do outro parceiro.').max(60),
      startDate: ISODate,
      weddingDate: ISODate.nullable(),
    })
    .safeParse({
      partnerA: withDemo ? DEMO.partnerA : field(formData, 'partnerA') || session.user.name,
      partnerB: withDemo ? DEMO.partnerB : field(formData, 'partnerB'),
      startDate: withDemo ? DEMO.startDate : field(formData, 'startDate'),
      weddingDate: withDemo ? nextWeddingDate() : optional(formData, 'weddingDate'),
    })

  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? 'Confira os dados informados.')
  }
  const data = parsed.data

  await db.transaction(async (tx) => {
    const [couple] = await tx
      .insert(couples)
      .values({
        name: withDemo ? DEMO.name : 'Nosso espaço',
        partnerA: data.partnerA,
        partnerB: data.partnerB,
        startDate: data.startDate,
        weddingDate: data.weddingDate,
        weddingBudget: withDemo ? 45000 : null,
        coverPath: withDemo ? '/seed/capa.jpg' : null,
        inviteCode: generateInviteCode(),
      })
      .returning()

    await tx.insert(coupleMembers).values({
      coupleId: couple.id,
      userId: session.user.id,
      slot: 'a',
      role: 'owner',
    })

    await seedCoupleDefaults(couple.id, couple, tx)
    if (withDemo) {
      await seedDemoData(couple.id, tx)
    }
  })

  revalidatePath('/', 'layout')
  return ok(withDemo ? 'Espaço criado com dados de exemplo.' : 'Espaço criado com sucesso.')
}

export async function joinCoupleAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const session = await getAuthSession()
  if (!session?.user) return fail('Sua sessão expirou. Entre novamente.')

  const existing = await db
    .select({ id: coupleMembers.id })
    .from(coupleMembers)
    .where(eq(coupleMembers.userId, session.user.id))
    .limit(1)
  if (existing[0]) return ok('Você já tem um espaço.')

  const code = field(formData, 'code').toUpperCase().replace(/\s+/g, '')
  if (code.length < 6) return fail('Informe o código de convite completo.')

  const [couple] = await db.select().from(couples).where(eq(couples.inviteCode, code)).limit(1)
  if (!couple) return fail('Código não encontrado. Confira com quem te convidou.')

  const taken = await db
    .select({ id: coupleMembers.id })
    .from(coupleMembers)
    .where(and(eq(coupleMembers.coupleId, couple.id), eq(coupleMembers.slot, 'b')))
    .limit(1)
  if (taken[0]) return fail('Este espaço já está completo com duas pessoas.')

  await db.insert(coupleMembers).values({
    coupleId: couple.id,
    userId: session.user.id,
    slot: 'b',
    role: 'partner',
  })

  revalidatePath('/', 'layout')
  return ok(`Você entrou no espaço de ${couple.partnerA} e ${couple.partnerB}.`)
}

export async function updateCoupleAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const parsed = z
    .object({
      name: z.string().min(1, 'Dê um nome ao espaço.').max(60),
      partnerA: z.string().min(1, 'Informe o nome do primeiro parceiro.').max(60),
      partnerB: z.string().min(1, 'Informe o nome do segundo parceiro.').max(60),
      startDate: ISODate,
      weddingDate: ISODate.nullable(),
      weddingBudget: z.number().min(0).nullable(),
    })
    .safeParse({
      name: field(formData, 'name') || 'Nosso espaço',
      partnerA: field(formData, 'partnerA'),
      partnerB: field(formData, 'partnerB'),
      startDate: field(formData, 'startDate'),
      weddingDate: optional(formData, 'weddingDate'),
      weddingBudget: money(formData, 'weddingBudget'),
    })
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  await db.update(couples).set(parsed.data).where(eq(couples.id, couple.id))
  revalidatePath('/', 'layout')
  return ok('Informações do casal atualizadas.')
}

export async function loadDemoDataAction(): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const existing = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(transactions)
    .where(eq(transactions.coupleId, couple.id))
  if ((existing[0]?.count ?? 0) > 0) {
    return fail('Você já tem lançamentos cadastrados, então não vamos misturar exemplos.')
  }
  await seedDemoData(couple.id)
  revalidatePath('/', 'layout')
  return ok('Exemplos carregados no espaço de vocês.')
}

export async function updateProfileAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const requestHeaders = await headers()
  const session = await auth.api.getSession({ headers: requestHeaders })
  if (!session?.user) return fail('Sua sessão expirou. Entre novamente.')
  const name = field(formData, 'name')
  if (!name || name.length > 60) return fail('Informe um nome válido.')
  await auth.api.updateUser({ headers: requestHeaders, body: { name } })
  revalidatePath('/', 'layout')
  return ok('Seu nome foi atualizado.')
}
