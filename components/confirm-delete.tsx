'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Trash2 } from 'lucide-react'
import type { ActionResult } from '@/lib/types'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Spinner } from '@/components/ui/spinner'

type ConfirmDeleteProps = {
  id: string
  action: (prev: unknown, formData: FormData) => Promise<ActionResult>
  title?: string
  description?: string
  icon?: React.ReactNode
  redirectTo?: string
  label?: string
  extra?: Record<string, string>
}

export function ConfirmDelete({
  id,
  action,
  title = 'Excluir este item?',
  description = 'Essa ação não pode ser desfeita.',
  icon,
  redirectTo,
  label = 'Excluir',
  extra,
}: ConfirmDeleteProps) {
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  function handleConfirm() {
    const formData = new FormData()
    formData.set('id', id)
    if (extra) {
      for (const [key, value] of Object.entries(extra)) formData.set(key, value)
    }
    startTransition(async () => {
      const res = await action(null, formData)
      if (res.ok) {
        toast.success(res.message ?? 'Removido.')
        setOpen(false)
        if (redirectTo) router.push(redirectTo)
      } else {
        toast.error(res.error ?? 'Não foi possível excluir.')
      }
    })
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={label}
        onClick={() => setOpen(true)}
        className="rounded-lg text-muted-foreground hover:text-destructive"
      >
        {icon ?? <Trash2 aria-hidden="true" />}
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirm}
              disabled={pending}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {pending && <Spinner data-icon="inline-start" />}
              {label}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
