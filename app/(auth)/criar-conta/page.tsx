import { redirect } from 'next/navigation'
import { getCoupleContext } from '@/lib/session'
import { SignUpForm } from '@/components/auth/sign-up-form'

export const metadata = { title: 'Criar conta · Entre Nós' }

export default async function SignUpPage() {
  const ctx = await getCoupleContext()
  if (ctx) redirect(ctx.couple ? '/inicio' : '/comecar')
  return <SignUpForm />
}
