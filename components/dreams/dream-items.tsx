'use client'

import { useTransition } from 'react'
import { toast } from 'sonner'
import { CalendarHeart, Pencil } from 'lucide-react'
import { createDreamAction, deleteDreamAction, setDreamStatusAction, updateDreamAction } from '@/app/actions/dreams'
import { DREAM_CATEGORIES, DREAM_PRIORITIES, DREAM_STATUS } from '@/lib/constants'
import { formatDateLong } from '@/lib/format'
import { fileUrl } from '@/lib/files'
import { cn } from '@/lib/utils'
import { FormDialog } from '@/components/form-dialog'
import { ConfirmDelete } from '@/components/confirm-delete'
import { NativeSelect } from '@/components/native-select'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'

export type DreamValue = {
  id: string
  title: string
  description: string | null
  category: string
  priority: string
  targetDate: string | null
  status: string
  imagePath: string | null
}

export function DreamDialog({ trigger, dream }: { trigger: React.ReactElement; dream?: DreamValue }) {
  const isEdit = Boolean(dream)
  return (
    <FormDialog
      trigger={trigger}
      title={isEdit ? 'Editar sonho' : 'Novo sonho'}
      description="Um lugar, uma experiência, um projeto — tudo o que vocês querem viver juntos."
      action={isEdit ? updateDreamAction : createDreamAction}
      submitLabel={isEdit ? 'Salvar alterações' : 'Registrar sonho'}
    >
      {isEdit && <input type="hidden" name="id" value={dream?.id} />}
      <Field>
        <FieldLabel htmlFor="dream-title">Sonho</FieldLabel>
        <Input
          id="dream-title"
          name="title"
          required
          maxLength={140}
          defaultValue={dream?.title ?? ''}
          placeholder="Ex.: Ver o pôr do sol em Santorini"
          className="h-10 rounded-xl bg-card px-3"
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="dream-description">Descrição</FieldLabel>
        <Textarea
          id="dream-description"
          name="description"
          rows={3}
          maxLength={600}
          defaultValue={dream?.description ?? ''}
          placeholder="Como vocês imaginam esse sonho?"
          className="rounded-xl bg-card px-3"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="dream-category">Categoria</FieldLabel>
          <NativeSelect
            id="dream-category"
            name="category"
            defaultValue={dream?.category ?? 'experiencia'}
          >
            {DREAM_CATEGORIES.map((category) => (
              <option key={category.value} value={category.value}>
                {category.label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="dream-priority">Prioridade</FieldLabel>
          <NativeSelect id="dream-priority" name="priority" defaultValue={dream?.priority ?? 'media'}>
            {DREAM_PRIORITIES.map((priority) => (
              <option key={priority.value} value={priority.value}>
                {priority.label}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="dream-status">Momento</FieldLabel>
          <NativeSelect id="dream-status" name="status" defaultValue={dream?.status ?? 'sonhando'}>
            {DREAM_STATUS.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="dream-date">Quando?</FieldLabel>
          <Input
            id="dream-date"
            name="targetDate"
            type="date"
            defaultValue={dream?.targetDate ?? ''}
            className="h-10 rounded-xl bg-card px-3"
          />
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor="dream-image">Imagem inspiração</FieldLabel>
        <Input
          id="dream-image"
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          className="h-11 rounded-xl bg-card pt-2.5"
        />
        <FieldDescription>
          {dream?.imagePath ? 'Enviar uma nova imagem substitui a atual.' : 'Opcional, até 4 MB.'}
        </FieldDescription>
      </Field>
    </FormDialog>
  )
}

const priorityStyles: Record<string, string> = {
  alta: 'bg-rose-soft text-accent-foreground',
  media: 'bg-gold-soft text-gold',
  baixa: 'bg-muted text-muted-foreground',
}

export function DreamCard({ dream }: { dream: DreamValue }) {
  const [pending, startTransition] = useTransition()
  const realized = dream.status === 'realizado'

  function changeStatus(status: string) {
    const formData = new FormData()
    formData.set('id', dream.id)
    formData.set('status', status)
    startTransition(async () => {
      const res = await setDreamStatusAction(formData)
      if (res.ok) toast.success(res.message ?? 'Atualizado.')
      else toast.error(res.error ?? 'Não foi possível atualizar.')
    })
  }

  return (
    <article className="flex flex-col overflow-hidden rounded-3xl border border-border/80 bg-card">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
        {dream.imagePath ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={fileUrl(dream.imagePath)}
            alt={dream.title}
            className="size-full object-cover"
          />
        ) : (
          <div className="paper flex size-full items-center justify-center">
            <CalendarHeart className="size-8 text-primary/60" aria-hidden="true" />
          </div>
        )}
        {realized && (
          <span className="absolute top-3 left-3 rounded-full bg-sage-soft px-3 py-1 text-xs font-medium text-sage">
            Realizado
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className={cn('font-display text-xl leading-tight text-balance', realized && 'text-muted-foreground')}>
            {dream.title}
          </h3>
          <div className="flex shrink-0 items-center">
            <DreamDialog
              dream={dream}
              trigger={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Editar ${dream.title}`}
                  className="rounded-lg text-muted-foreground"
                >
                  <Pencil aria-hidden="true" />
                </Button>
              }
            />
            <ConfirmDelete
              id={dream.id}
              action={deleteDreamAction}
              title="Excluir este sonho?"
              description={`"${dream.title}" sairá da lista de sonhos de vocês.`}
            />
          </div>
        </div>

        {dream.description && (
          <p className="text-sm leading-relaxed text-muted-foreground">{dream.description}</p>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-3 text-xs">
          <span className="rounded-full bg-secondary px-2.5 py-1 font-medium text-secondary-foreground">
            {DREAM_CATEGORIES.find((c) => c.value === dream.category)?.label ?? dream.category}
          </span>
          <span
            className={`rounded-full px-2.5 py-1 font-medium ${priorityStyles[dream.priority] ?? priorityStyles.media}`}
          >
            Prioridade {DREAM_PRIORITIES.find((p) => p.value === dream.priority)?.label.toLowerCase() ?? 'média'}
          </span>
          {dream.targetDate && (
            <span className="text-muted-foreground">{formatDateLong(dream.targetDate)}</span>
          )}
        </div>

        <div className="pt-2">
          <NativeSelect
            aria-label={`Momento do sonho ${dream.title}`}
            value={dream.status}
            disabled={pending}
            onChange={(e) => changeStatus(e.target.value)}
            className="h-9 w-40 text-sm"
          >
            {DREAM_STATUS.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>
    </article>
  )
}
