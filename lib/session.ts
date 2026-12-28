import 'server-only'
import { cache } from 'react'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { coupleMembers, couples, type Couple, type CoupleMember } from '@/lib/db/schema'

export type CoupleContext = {
  user: { id: string; name: string; email: string; image?: string | null }
  member: CoupleMember
  couple: Couple
}

export const getAuthSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() })
})

export const getCoupleContext = cache(async () => {
  const session = await getAuthSession()
  if (!session?.user) return null

  const rows = await db
    .select({ member: coupleMembers, couple: couples })
    .from(coupleMembers)
    .innerJoin(couples, eq(coupleMembers.coupleId, couples.id))
    .where(eq(coupleMembers.userId, session.user.id))
    .limit(1)

  const row = rows[0]
  return {
    user: {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      image: session.user.image,
    },
    member: row?.member ?? null,
    couple: row?.couple ?? null,
  }
})

/** Garante sessão válida e vínculo com um casal. Use em toda página/ação protegida. */
export async function requireCouple(): Promise<CoupleContext> {
  const ctx = await getCoupleContext()
  if (!ctx) redirect('/entrar')
  if (!ctx.couple || !ctx.member) redirect('/comecar')
  return { user: ctx.user, member: ctx.member, couple: ctx.couple }
}

/** Versão para server actions: lança erro em vez de redirecionar. */
export async function requireCoupleAction(): Promise<CoupleContext> {
  const ctx = await getCoupleContext()
  if (!ctx?.couple || !ctx.member) {
    throw new Error('Sessão inválida. Entre novamente.')
  }
  return { user: ctx.user, member: ctx.member, couple: ctx.couple }
}

/** Nome do parceiro dono de um slot ('a' ou 'b'). */
export function partnerName(couple: Pick<Couple, 'partnerA' | 'partnerB'>, slot: string) {
  return slot === 'b' ? couple.partnerB : couple.partnerA
}
