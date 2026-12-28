import Link from 'next/link'
import Image from 'next/image'
import { Heart } from 'lucide-react'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh bg-background lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden lg:block">
        <Image
          src="/seed/capa.jpg"
          alt="Casal descansando junto em um fim de tarde tranquilo"
          fill
          priority
          sizes="(min-width: 1024px) 52vw, 100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-[#2b211d]/45" aria-hidden="true" />
        <div className="relative z-10 flex h-full flex-col justify-between p-10 text-[#fff8f2]">
          <Link href="/" className="flex w-fit items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-full bg-[#fff8f2]/15 ring-1 ring-[#fff8f2]/30">
              <Heart className="size-4" aria-hidden="true" />
            </span>
            <span className="font-display text-xl">Entre Nós</span>
          </Link>

          <div className="flex max-w-md flex-col gap-3">
            <p className="font-display text-4xl leading-tight text-balance">
              Um cantinho digital para a vida que vocês constroem juntos.
            </p>
            <p className="text-sm leading-relaxed text-[#fff8f2]/80">
              Finanças, caixinhas, agenda, memórias e cada passo do casamento organizados com
              carinho — do jeitinho de vocês.
            </p>
          </div>

          <p className="text-xs text-[#fff8f2]/70">{'Entre Nós · feito para dois'}</p>
        </div>
      </section>

      <section className="flex flex-col items-center justify-center px-5 py-10 sm:px-10">
        <div className="flex w-full max-w-md flex-col gap-8">
          <Link href="/" className="flex w-fit items-center gap-2 lg:hidden">
            <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Heart className="size-4" aria-hidden="true" />
            </span>
            <span className="font-display text-xl">Entre Nós</span>
          </Link>
          {children}
        </div>
      </section>
    </main>
  )
}
