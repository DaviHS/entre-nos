'use client'

import { useTransition } from 'react'
import { toast } from 'sonner'
import { Pencil, Plus } from 'lucide-react'
import {
  createGuestAction,
  deleteGuestAction,
  setGuestStatusAction,
  updateGuestAction,
} from '@/app/actions/wedding'
import { GUEST_STATUS } from '@/lib/constants'
import { FormDialog } from '@/components/form-dialog'
import { ConfirmDelete } from '@/components/confirm-delete'
import { NativeSelect } from '@/components/native-select'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field, FieldLabel } from '@/components/ui/field'

export type GuestValue = {
  id: string
  name: string
  phone: string | null
  groupName: string | null
  status: string
  companions: number
  notes: string | null
}

export function GuestDialog({ trigger, guest }: { trigger: React.ReactElement; guest?: GuestValue }) {
  const isEdit = Boolean(guest)
  return (
    <FormDialog
      trigger={trigger}
      title={isEdit ? 'Editar convidado' : 'Novo convidado'}
      description="Organize a lista de convidados e acompanhe as confirmações."
      action={isEdit ? updateGuestAction : createGuestAction}
      submitLabel={isEdit ? 'Salvar alterações' : 'Adicionar convidado'}
    >
      {isEdit && <input type="hidden" name="id" value={guest?.id} />}
      <Field>
        <FieldLabel htmlFor="guest-name">Nome</FieldLabel>
        <Input
          id="guest-name"
          name="name"
          required
          maxLength={100}
          defaultValue={guest?.name ?? ''}
          placeholder="Nome do convidado"
          className="h-10 rounded-xl bg-card px-3"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="guest-phone">Telefone</FieldLabel>
          <Input
            id="guest-phone"
            name="phone"
            maxLength={40}
            defaultValue={guest?.phone ?? ''}
            placeholder="(00) 00000-0000"
            className="h-10 rounded-xl bg-card px-3"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="guest-group">Grupo</FieldLabel>
          <Input
            id="guest-group"
            name="groupName"
            maxLength={60}
            defaultValue={guest?.groupName ?? ''}
            placeholder="Família da noiva, amigos..."
            className="h-10 rounded-xl bg-card px-3"
          />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="guest-status">Presença</FieldLabel>
          <NativeSelect id="guest-status" name="status" defaultValue={guest?.status ?? 'pendente'}>
            {GUEST_STATUS.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="guest-companions">Acompanhantes</FieldLabel>
          <Input
            id="guest-companions"
            name="companions"
            type="number"
            min="0"
            max="10"
            defaultValue={guest?.companions ?? 0}
            className="h-10 rounded-xl bg-card px-3"
          />
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor="guest-notes">Observações</FieldLabel>
        <Textarea
          id="guest-notes"
          name="notes"
          rows={2}
          maxLength={400}
          defaultValue={guest?.notes ?? ''}
          placeholder="Opcional (restrições alimentares, etc.)"
          className="rounded-xl bg-card px-3"
        />
      </Field>
    </FormDialog>
  )
}

export function GuestList({ guests }: { guests: GuestValue[] }) {
  const [pending, startTransition] = useTransition()

  function changeStatus(guest: GuestValue, status: string) {
    const formData = new FormData()
    formData.set('id', guest.id)
    formData.set('status', status)
    startTransition(async () => {
      const res = await setGuestStatusAction(formData)
      if (res.ok) toast.success(res.message ?? 'Presença atualizada.')
      else toast.error(res.error ?? 'Não foi possível atualizar.')
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {guests.length === 1 ? '1 convidado na lista' : `${guests.length} convidados na lista`}
        </p>
        <GuestDialog
          trigger={
            <Button size="sm" className="rounded-xl">
              <Plus data-icon="inline-start" aria-hidden="true" />
              Novo convidado
            </Button>
          }
        />
      </div>

      <ul className="flex flex-col divide-y divide-border/70">
        {guests.map((guest) => (
          <li key={guest.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
            <div className="min-w-0 flex-1 basis-48">
              <p className="truncate text-sm font-medium">{guest.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {guest.groupName ?? 'Sem grupo'}
                {guest.phone ? ` · ${guest.phone}` : ''}
                {guest.companions > 0 ? ` · +${guest.companions} acompanhante${guest.companions > 1 ? 's' : ''}` : ''}
              </p>
              {guest.notes && <p className="mt-0.5 text-xs text-muted-foreground">{guest.notes}</p>}
            </div>

            <NativeSelect
              aria-label={`Presença de ${guest.name}`}
              className="h-9 w-36"
              value={guest.status}
              disabled={pending}
              onChange={(e) => changeStatus(guest, e.target.value)}
            >
              {GUEST_STATUS.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </NativeSelect>

            <div className="flex items-center">
              <GuestDialog
                guest={guest}
                trigger={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Editar ${guest.name}`}
                    className="rounded-lg text-muted-foreground"
                  >
                    <Pencil aria-hidden="true" />
                  </Button>
                }
              />
              <ConfirmDelete
                id={guest.id}
                action={deleteGuestAction}
                title="Remover este convidado?"
                description={`${guest.name} sairá da lista de convidados.`}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
