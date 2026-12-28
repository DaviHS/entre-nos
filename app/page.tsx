import { redirect } from 'next/navigation'
import { getCoupleContext } from '@/lib/session'

export default async function Home() {
  const ctx = await getCoupleContext()
  if (!ctx) redirect('/entrar')
  if (!ctx.couple) redirect('/comecar')
  redirect('/inicio')
}
