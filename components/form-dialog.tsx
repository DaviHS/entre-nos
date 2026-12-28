'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import type { ActionResult } from '@/lib/types'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'

type FormDialogProps = {
  trigger: React.ReactElement
  title: string
  description?: string
  action: (prev: unknown, formData: FormData) => Promise<ActionResult>
  submitLabel?: string
  children: React.ReactNode
  contentClassName?: string
}

export function FormDialog({
  trigger,
  title,
  description,
  action,
  submitLabel = 'Salvar',
  children,
  contentClassName,
}: FormDialogProps) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formKey, setFormKey] = useState(0)
  const [pending, startTransition] = useTransition()

  function handleOpenChange(next: boolean) {
    if (next) {
      setError(null)
      setFormKey((k) => k + 1)
    }
    setOpen(next)
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    setError(null)
    startTransition(async () => {
      const res = await action(null, formData)
      if (res.ok) {
        toast.success(res.message ?? 'Salvo com carinho.')
        setOpen(false)
      } else {
        setError(res.error ?? 'Não foi possível salvar.')
      }
    })
  }

  // O gatilho é envolvido por um span `display: contents` com captura de clique:
  // evita clonar um elemento vindo do servidor (que causaria mismatch de hidratação)
  // e mantém o botão original com sua semântica nativa.
  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <span className="contents" onClickCapture={() => setOpen(true)}>
        {trigger}
      </span>
      <DialogContent
        className={contentClassName ?? 'max-h-[90dvh] overflow-y-auto sm:max-w-lg'}
      >
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form key={formKey} onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-4">{children}</div>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Cancelar
            </Button>
            <Button type="submit" className="rounded-xl" disabled={pending}>
              {pending && <Spinner data-icon="inline-start" />}
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
