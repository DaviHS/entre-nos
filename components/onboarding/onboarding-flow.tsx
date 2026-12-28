'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { HeartHandshake, KeyRound, Sparkles } from 'lucide-react'
import { createCoupleAction, joinCoupleAction } from '@/app/actions/couple'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

export function OnboardingFlow({ userName }: { userName: string }) {
  const router = useRouter()
  const [tab, setTab] = useState('criar')
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [demo, setDemo] = useState(true)

  function afterSuccess() {
    router.replace('/inicio')
    router.refresh()
  }

  function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    setError(null)
    startTransition(async () => {
      const res = await createCoupleAction(null, formData)
      if (!res.ok) {
        setError(res.error ?? 'Não foi possível criar o espaço.')
        return
      }
      afterSuccess()
    })
  }

  function handleJoin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    setError(null)
    startTransition(async () => {
      const res = await joinCoupleAction(null, formData)
      if (!res.ok) {
        setError(res.error ?? 'Não foi possível entrar no espaço.')
        return
      }
      afterSuccess()
    })
  }

  return (
    <Card className="rounded-3xl border-border/70 shadow-sm">
      <CardHeader>
        <Tabs value={tab} onValueChange={(v) => { setTab(String(v)); setError(null) }}>
          <TabsList className="grid w-full grid-cols-2 rounded-xl bg-muted p-1">
            <TabsTrigger value="criar" className="rounded-lg">
              <HeartHandshake data-icon="inline-start" aria-hidden="true" />
              Criar nosso espaço
            </TabsTrigger>
            <TabsTrigger value="entrar" className="rounded-lg">
              <KeyRound data-icon="inline-start" aria-hidden="true" />
              Tenho um código
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent>
        {tab === 'criar' ? (
          <form onSubmit={handleCreate} className="flex flex-col gap-5">
            <div className="flex flex-col gap-4">
              <FieldGroup className="gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="partnerA">Você</FieldLabel>
                    <Input
                      id="partnerA"
                      name="partnerA"
                      defaultValue={demo ? 'Davi' : userName}
                      disabled={demo}
                      required
                      className="h-11 rounded-xl bg-card px-3 disabled:opacity-70"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="partnerB">Seu par</FieldLabel>
                    <Input
                      id="partnerB"
                      name="partnerB"
                      defaultValue={demo ? 'Glenda' : ''}
                      disabled={demo}
                      required
                      placeholder="Nome de quem você ama"
                      className="h-11 rounded-xl bg-card px-3 disabled:opacity-70"
                    />
                  </Field>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="startDate">Quando tudo começou</FieldLabel>
                    <Input
                      id="startDate"
                      name="startDate"
                      type="date"
                      defaultValue={demo ? '2023-05-20' : ''}
                      disabled={demo}
                      required
                      className="h-11 rounded-xl bg-card px-3 disabled:opacity-70"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="weddingDate">Data do casamento (opcional)</FieldLabel>
                    <Input
                      id="weddingDate"
                      name="weddingDate"
                      type="date"
                      disabled={demo}
                      className="h-11 rounded-xl bg-card px-3 disabled:opacity-70"
                    />
                  </Field>
                </div>
              </FieldGroup>

              <label
                htmlFor="demo"
                className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border bg-secondary/60 p-4"
              >
                <input
                  id="demo"
                  name="demo"
                  type="checkbox"
                  checked={demo}
                  onChange={(e) => setDemo(e.target.checked)}
                  className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
                />
                <span className="flex flex-col gap-1">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <Sparkles className="size-4 text-primary" aria-hidden="true" />
                    Explorar com o exemplo Davi e Glenda
                  </span>
                  <span className="text-sm leading-relaxed text-muted-foreground">
                    Preenche o espaço com lançamentos, caixinhas, agenda, memórias e preparativos de
                    casamento para vocês verem tudo funcionando. Vocês podem apagar depois.
                  </span>
                </span>
              </label>

              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button type="submit" size="lg" className="h-11 rounded-xl" disabled={pending}>
                {pending && <Spinner data-icon="inline-start" />}
                Criar nosso espaço
              </Button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleJoin} className="flex flex-col gap-5">
            <div className="flex flex-col gap-4">
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="code">Código de convite</FieldLabel>
                  <Input
                    id="code"
                    name="code"
                    required
                    autoCapitalize="characters"
                    autoComplete="off"
                    placeholder="Ex.: 7KQ2M9XD"
                    className="h-11 rounded-xl bg-card px-3 font-mono tracking-[0.2em] uppercase"
                  />
                  <FieldDescription>
                    Peça o código para seu par em Configurações → Nosso espaço.
                  </FieldDescription>
                </Field>
              </FieldGroup>

              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button
                type="submit"
                size="lg"
                variant="secondary"
                className="h-11 rounded-xl"
                disabled={pending}
              >
                {pending && <Spinner data-icon="inline-start" />}
                Entrar no espaço
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
