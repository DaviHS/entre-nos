'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Check, Copy, LogOut, Sparkles } from 'lucide-react'
import {
  loadDemoDataAction,
  updateCoupleAction,
  updateProfileAction,
} from '@/app/actions/couple'
import { authClient } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    setError(null)
    startTransition(async () => {
      const res = await updateProfileAction(null, formData)
      if (res.ok) toast.success(res.message ?? 'Atualizado.')
      else setError(res.error ?? 'Não foi possível salvar.')
    })
  }

  return (
    <form onSubmit={submit}>
      <FieldGroup className="gap-4">
        <Field>
          <FieldLabel htmlFor="profile-name">Seu nome</FieldLabel>
          <Input
            id="profile-name"
            name="name"
            required
            maxLength={60}
            defaultValue={name}
            className="h-11 rounded-xl bg-card px-3"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="profile-email">E-mail</FieldLabel>
          <Input
            id="profile-email"
            type="email"
            value={email}
            disabled
            readOnly
            className="h-11 rounded-xl bg-card px-3 opacity-70"
          />
          <FieldDescription>O e-mail de acesso não pode ser alterado por aqui.</FieldDescription>
        </Field>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <Button type="submit" className="h-10 w-fit rounded-xl" disabled={pending}>
          {pending && <Spinner data-icon="inline-start" />}
          Salvar perfil
        </Button>
      </FieldGroup>
    </form>
  )
}

type CoupleFormProps = {
  name: string
  partnerA: string
  partnerB: string
  startDate: string
  weddingDate: string | null
  weddingBudget: number | null
}

export function CoupleForm({
  name,
  partnerA,
  partnerB,
  startDate,
  weddingDate,
  weddingBudget,
}: CoupleFormProps) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    setError(null)
    startTransition(async () => {
      const res = await updateCoupleAction(null, formData)
      if (res.ok) toast.success(res.message ?? 'Atualizado.')
      else setError(res.error ?? 'Não foi possível salvar.')
    })
  }

  return (
    <form onSubmit={submit}>
      <FieldGroup className="gap-4">
        <Field>
          <FieldLabel htmlFor="couple-name">Nome do espaço</FieldLabel>
          <Input
            id="couple-name"
            name="name"
            required
            maxLength={60}
            defaultValue={name}
            className="h-11 rounded-xl bg-card px-3"
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="couple-a">Primeiro nome</FieldLabel>
            <Input
              id="couple-a"
              name="partnerA"
              required
              maxLength={60}
              defaultValue={partnerA}
              className="h-11 rounded-xl bg-card px-3"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="couple-b">Segundo nome</FieldLabel>
            <Input
              id="couple-b"
              name="partnerB"
              required
              maxLength={60}
              defaultValue={partnerB}
              className="h-11 rounded-xl bg-card px-3"
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="couple-start">Quando tudo começou</FieldLabel>
            <Input
              id="couple-start"
              name="startDate"
              type="date"
              required
              defaultValue={startDate}
              className="h-11 rounded-xl bg-card px-3"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="couple-wedding">Data do casamento</FieldLabel>
            <Input
              id="couple-wedding"
              name="weddingDate"
              type="date"
              defaultValue={weddingDate ?? ''}
              className="h-11 rounded-xl bg-card px-3"
            />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="couple-budget">Meta de orçamento do casamento (R$)</FieldLabel>
          <Input
            id="couple-budget"
            name="weddingBudget"
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            defaultValue={weddingBudget ?? ''}
            placeholder="Ex.: 45000"
            className="h-11 rounded-xl bg-card px-3 tabular-nums"
          />
          <FieldDescription>
            Usada para acompanhar o comprometimento na aba Orçamento do Casamento.
          </FieldDescription>
        </Field>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <Button type="submit" className="h-10 w-fit rounded-xl" disabled={pending}>
          {pending && <Spinner data-icon="inline-start" />}
          Salvar informações do casal
        </Button>
      </FieldGroup>
    </form>
  )
}

export function InviteCard({
  code,
  partnerJoined,
  partnerB,
}: {
  code: string
  partnerJoined: boolean
  partnerB: string
}) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      toast.success('Código copiado.')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Não foi possível copiar. Selecione o código manualmente.')
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <code className="rounded-xl border border-dashed border-primary/40 bg-rose-soft/40 px-4 py-2.5 font-mono text-xl tracking-[0.25em] text-accent-foreground">
          {code}
        </code>
        <Button variant="outline" className="rounded-xl" onClick={copy}>
          {copied ? <Check data-icon="inline-start" aria-hidden="true" /> : <Copy data-icon="inline-start" aria-hidden="true" />}
          {copied ? 'Copiado' : 'Copiar código'}
        </Button>
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {partnerJoined
          ? `As duas contas já estão conectadas neste espaço.`
          : `Peça para ${partnerB} criar uma conta em Entre Nós e escolher “Tenho um código” na primeira tela, informando este código.`}
      </p>
    </div>
  )
}

export function DemoDataButton() {
  const [pending, startTransition] = useTransition()

  function load() {
    startTransition(async () => {
      const res = await loadDemoDataAction()
      if (res.ok) toast.success(res.message ?? 'Exemplos carregados.')
      else toast.error(res.error ?? 'Não foi possível carregar os exemplos.')
    })
  }

  return (
    <Button variant="outline" className="w-fit rounded-xl" onClick={load} disabled={pending}>
      {pending ? <Spinner data-icon="inline-start" /> : <Sparkles data-icon="inline-start" aria-hidden="true" />}
      Carregar dados de exemplo
    </Button>
  )
}

export function SignOutButton() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function signOut() {
    startTransition(async () => {
      await authClient.signOut()
      router.replace('/entrar')
      router.refresh()
    })
  }

  return (
    <Button variant="outline" className="w-fit rounded-xl" onClick={signOut} disabled={pending}>
      {pending ? <Spinner data-icon="inline-start" /> : <LogOut data-icon="inline-start" aria-hidden="true" />}
      Sair da conta
    </Button>
  )
}
