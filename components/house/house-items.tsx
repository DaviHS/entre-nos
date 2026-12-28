'use client'

import { useTransition } from 'react'
import { toast } from 'sonner'
import { ExternalLink, Pencil } from 'lucide-react'
import {
  createHouseItemAction,
  deleteHouseItemAction,
  setHouseStatusAction,
  updateHouseItemAction,
} from '@/app/actions/house'
import { HOUSE_CATEGORIES, HOUSE_ROOMS, HOUSE_STATUS } from '@/lib/constants'
import { brl } from '@/lib/format'
import { fileUrl } from '@/lib/files'
import { FormDialog } from '@/components/form-dialog'
import { ConfirmDelete } from '@/components/confirm-delete'
import { NativeSelect } from '@/components/native-select'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'

export type HouseItemValue = {
  id: string
  room: string
  category: string
  name: string
  estimatedPrice: number | null
  paidPrice: number | null
  status: string
  ownerSlot: string | null
  imagePath: string | null
  link: string | null
  notes: string | null
}

export function HouseItemDialog({
  trigger,
  item,
  partnerA,
  partnerB,
  defaultRoom,
}: {
  trigger: React.ReactElement
  item?: HouseItemValue
  partnerA: string
  partnerB: string
  defaultRoom?: string
}) {
  const isEdit = Boolean(item)
  return (
    <FormDialog
      trigger={trigger}
      title={isEdit ? 'Editar item' : 'Novo item'}
      description="Liste o que vocês querem para cada cômodo — das ideias às compras feitas."
      action={isEdit ? updateHouseItemAction : createHouseItemAction}
      submitLabel={isEdit ? 'Salvar alterações' : 'Adicionar item'}
    >
      {isEdit && <input type="hidden" name="id" value={item?.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="house-room">Cômodo</FieldLabel>
          <NativeSelect id="house-room" name="room" defaultValue={item?.room ?? defaultRoom ?? HOUSE_ROOMS[0]}>
            {HOUSE_ROOMS.map((room) => (
              <option key={room} value={room}>
                {room}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="house-category">Categoria</FieldLabel>
          <NativeSelect
            id="house-category"
            name="category"
            defaultValue={item?.category ?? HOUSE_CATEGORIES[0]}
          >
            {HOUSE_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor="house-name">Item</FieldLabel>
        <Input
          id="house-name"
          name="name"
          required
          maxLength={100}
          defaultValue={item?.name ?? ''}
          placeholder="Ex.: Sofá de três lugares"
          className="h-10 rounded-xl bg-card px-3"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="house-estimated">Preço estimado (R$)</FieldLabel>
          <Input
            id="house-estimated"
            name="estimatedPrice"
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            defaultValue={item?.estimatedPrice ?? ''}
            placeholder="Opcional"
            className="h-10 rounded-xl bg-card px-3 tabular-nums"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="house-paid">Preço pago (R$)</FieldLabel>
          <Input
            id="house-paid"
            name="paidPrice"
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            defaultValue={item?.paidPrice ?? ''}
            placeholder="Quando comprar"
            className="h-10 rounded-xl bg-card px-3 tabular-nums"
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="house-status">Situação</FieldLabel>
          <NativeSelect id="house-status" name="status" defaultValue={item?.status ?? 'ideia'}>
            {HOUSE_STATUS.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="house-owner">Para</FieldLabel>
          <NativeSelect id="house-owner" name="ownerSlot" defaultValue={item?.ownerSlot ?? 'both'}>
            <option value="both">Dos dois</option>
            <option value="a">{partnerA}</option>
            <option value="b">{partnerB}</option>
          </NativeSelect>
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor="house-link">Link de referência</FieldLabel>
        <Input
          id="house-link"
          name="link"
          type="url"
          maxLength={500}
          defaultValue={item?.link ?? ''}
          placeholder="https://..."
          className="h-10 rounded-xl bg-card px-3"
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="house-image">Imagem de referência</FieldLabel>
        <Input
          id="house-image"
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          className="h-11 rounded-xl bg-card pt-2.5"
        />
        <FieldDescription>
          {item?.imagePath ? 'Enviar uma nova imagem substitui a atual.' : 'Opcional, até 4 MB.'}
        </FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor="house-notes">Observações</FieldLabel>
        <Textarea
          id="house-notes"
          name="notes"
          rows={2}
          maxLength={500}
          defaultValue={item?.notes ?? ''}
          placeholder="Cor, tamanho, onde comprar..."
          className="rounded-xl bg-card px-3"
        />
      </Field>
    </FormDialog>
  )
}

const statusStyles: Record<string, string> = {
  ideia: 'bg-muted text-muted-foreground',
  comprar: 'bg-gold-soft text-gold',
  comprado: 'bg-sage-soft text-sage',
}

export function HouseItemCard({
  item,
  partnerA,
  partnerB,
}: {
  item: HouseItemValue
  partnerA: string
  partnerB: string
}) {
  const [pending, startTransition] = useTransition()
  const owner =
    item.ownerSlot === 'a' ? partnerA : item.ownerSlot === 'b' ? partnerB : 'Dos dois'

  function changeStatus(status: string) {
    const formData = new FormData()
    formData.set('id', item.id)
    formData.set('status', status)
    startTransition(async () => {
      const res = await setHouseStatusAction(formData)
      if (res.ok) toast.success(res.message ?? 'Atualizado.')
      else toast.error(res.error ?? 'Não foi possível atualizar.')
    })
  }

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card p-4">
      <div className="flex items-start gap-3">
        <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-muted">
          {item.imagePath ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={fileUrl(item.imagePath)}
              alt={item.name}
              className="size-full object-cover"
            />
          ) : (
            <div className="paper flex size-full items-center justify-center text-xs text-muted-foreground">
              {item.category.slice(0, 2).toUpperCase()}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-1">
            <div className="min-w-0">
              <p className="line-clamp-2 text-sm leading-snug font-medium">{item.name}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {item.category} · {owner}
              </p>
            </div>
            <div className="flex shrink-0 items-center">
              <HouseItemDialog
                item={item}
                partnerA={partnerA}
                partnerB={partnerB}
                trigger={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Editar ${item.name}`}
                    className="rounded-lg text-muted-foreground"
                  >
                    <Pencil aria-hidden="true" />
                  </Button>
                }
              />
              <ConfirmDelete
                id={item.id}
                action={deleteHouseItemAction}
                title="Excluir este item?"
                description={`"${item.name}" sairá da lista da nossa casa.`}
              />
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            {item.status === 'comprado' && item.paidPrice != null && (
              <span className="font-medium tabular-nums">{brl(item.paidPrice)}</span>
            )}
            {item.status !== 'comprado' && item.estimatedPrice != null && (
              <span className="text-muted-foreground tabular-nums">
                estimado {brl(item.estimatedPrice)}
              </span>
            )}
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${statusStyles[item.status] ?? statusStyles.ideia}`}
            >
              {HOUSE_STATUS.find((s) => s.value === item.status)?.label ?? 'Ideia'}
            </span>
          </div>
        </div>
      </div>

      {item.notes && (
        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{item.notes}</p>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-2">
        <NativeSelect
          aria-label={`Situação de ${item.name}`}
          value={item.status}
          disabled={pending}
          onChange={(e) => changeStatus(e.target.value)}
          className="h-8 w-36 text-xs"
        >
          {HOUSE_STATUS.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </NativeSelect>
        {item.link && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 rounded-lg text-xs"
            nativeButton={false} render={<a href={item.link} target="_blank" rel="noreferrer noopener" />}
          >
            <ExternalLink data-icon="inline-start" aria-hidden="true" />
            Ver link
          </Button>
        )}
      </div>
    </article>
  )
}
