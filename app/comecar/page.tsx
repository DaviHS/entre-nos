import { redirect } from 'next/navigation'
import { Heart } from 'lucide-react'
import { getCoupleContext } from '@/lib/session'
import { OnboardingFlow } from '@/components/onboarding/onboarding-flow'

export const metadata = { title: 'Vamos começar · Entre Nós' }

export default async function StartPage() {
  const ctx = await getCoupleContext()
  if (!ctx) redirect('/entrar')
  if (ctx.couple) redirect('/inicio')

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-5 py-10">
      <div className="flex w-full max-w-xl flex-col gap-8">
        <header className="flex flex-col gap-3">
          <span className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Heart className="size-5" aria-hidden="true" />
          </span>
          <h1 className="font-display text-4xl leading-tight text-balance">
            Vamos montar o cantinho de vocês
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {`Oi, ${ctx.user.name.split(' ')[0]}. `}
            Você pode criar um espaço novo para o casal ou entrar no espaço que seu par já criou.
          </p>
        </header>
        <OnboardingFlow userName={ctx.user.name} />
      </div>
    </main>
  )
}
