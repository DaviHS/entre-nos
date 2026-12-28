import { redirect } from 'next/navigation'
import { getCoupleContext } from '@/lib/session'
import { SignInForm } from '@/components/auth/sign-in-form'

export const metadata = { title: 'Entrar · Entre Nós' }

export default async function SignInPage() {
  const ctx = await getCoupleContext()
  if (ctx) redirect(ctx.couple ? '/inicio' : '/comecar')
  return <SignInForm />
}
