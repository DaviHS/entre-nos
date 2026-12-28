'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { signUp } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'

export function SignUpForm() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') ?? '').trim()
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')

    if (password.length < 8) {
      setError('A senha precisa ter pelo menos 8 caracteres.')
      return
    }

    setError(null)
    startTransition(async () => {
      const { error: authError } = await signUp.email({ name, email, password })
      if (authError) {
        setError(
          authError.status === 422 || /exist/i.test(authError.message ?? '')
            ? 'Já existe uma conta com esse e-mail. Tente entrar.'
            : 'Não foi possível criar a conta agora. Tente novamente.',
        )
        return
      }
      router.replace('/comecar')
      router.refresh()
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
          Vamos começar
        </p>
        <h1 className="font-display text-4xl leading-tight text-balance">
          Criar o nosso cantinho
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Leva menos de um minuto. Depois vocês conectam as duas contas ao mesmo espaço.
        </p>
      </header>

      <form onSubmit={handleSubmit}>
        <FieldGroup className="gap-4">
          <Field>
            <FieldLabel htmlFor="name">Seu nome</FieldLabel>
            <Input
              id="name"
              name="name"
              required
              autoComplete="name"
              placeholder="Como você quer ser chamado"
              className="h-11 rounded-xl bg-card px-3"
            />
          </Field>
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
              minLength={8}
              autoComplete="new-password"
              placeholder="Mínimo de 8 caracteres"
              className="h-11 rounded-xl bg-card px-3"
            />
            <FieldDescription>Use algo que só vocês dois saibam.</FieldDescription>
          </Field>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Button type="submit" size="lg" className="mt-2 h-11 rounded-xl" disabled={pending}>
            {pending && <Spinner data-icon="inline-start" />}
            Criar conta
          </Button>
        </FieldGroup>
      </form>

      <p className="text-sm text-muted-foreground">
        Já tem uma conta?{' '}
        <Link href="/entrar" className="font-medium text-primary underline underline-offset-4">
          Entrar
        </Link>
      </p>
    </div>
  )
}
