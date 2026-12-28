'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { signIn } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'

export function SignInForm() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')
    setError(null)

    startTransition(async () => {
      const { error: authError } = await signIn.email({ email, password })
      if (authError) {
        setError(
          authError.status === 401 || authError.status === 403
            ? 'E-mail ou senha inválidos.'
            : authError.status === 429
              ? 'Muitas tentativas. Aguarde um instante e tente de novo.'
              : 'Não foi possível entrar agora. Tente novamente.',
        )
        return
      }
      router.replace('/inicio')
      router.refresh()
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
          Bem-vindos de volta
        </p>
        <h1 className="font-display text-4xl leading-tight text-balance">Entrar no nosso espaço</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Entre com seu e-mail para continuar cuidando da nossa história.
        </p>
      </header>

      <form onSubmit={handleSubmit} noValidate={false}>
        <FieldGroup className="gap-4">
          <Field>
            <FieldLabel htmlFor="email">E-mail</FieldLabel>
            <Input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="voce@email.com"
              className="h-11 rounded-xl bg-card px-3"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="password">Senha</FieldLabel>
            <Input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="Sua senha"
              className="h-11 rounded-xl bg-card px-3"
            />
          </Field>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Button type="submit" size="lg" className="mt-2 h-11 rounded-xl" disabled={pending}>
            {pending && <Spinner data-icon="inline-start" />}
            Entrar
          </Button>
        </FieldGroup>
      </form>

      <p className="text-sm text-muted-foreground">
        Ainda não têm conta?{' '}
        <Link href="/criar-conta" className="font-medium text-primary underline underline-offset-4">
          Criar nosso espaço
        </Link>
      </p>
    </div>
  )
}
