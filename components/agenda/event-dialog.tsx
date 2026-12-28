'use client'

import { useState } from 'react'
import { createEventAction, updateEventAction } from '@/app/actions/events'
import { EVENT_CATEGORIES } from '@/lib/constants'
import { FormDialog } from '@/components/form-dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field, FieldLabel } from '@/components/ui/field'
import { NativeSelect } from '@/components/native-select'

export type EventValue = {
  id: string
  title: string
  description: string | null
  location: string | null
  startAt: string
  endAt: string | null
  allDay: boolean
  category: string
  ownerSlot: string
  reminderMinutes: number | null
}

type Props = {
  trigger: React.ReactElement
  event?: EventValue
  partnerA: string
  partnerB: string
  defaultDate?: string
  defaultSlot?: string
}

export function EventDialog({ trigger, event, partnerA, partnerB, defaultDate, defaultSlot }: Props) {
  const isEdit = Boolean(event)
  const [allDay, setAllDay] = useState(event?.allDay ?? false)

  const datePart = event?.startAt.slice(0, 10) ?? defaultDate ?? ''
  const timePart = event?.startAt && !event.allDay ? event.startAt.slice(11, 16) : '09:00'
  const endPart = event?.endAt ? event.endAt.slice(11, 16) : ''

  return (
    <FormDialog
      trigger={trigger}
      title={isEdit ? 'Editar compromisso' : 'Novo compromisso'}
      description="Marque algo pessoal, do casal ou dos preparativos."
      action={isEdit ? updateEventAction : createEventAction}
      submitLabel={isEdit ? 'Salvar alterações' : 'Adicionar à agenda'}
    >
      {isEdit && <input type="hidden" name="id" value={event?.id} />}

      <Field>
        <FieldLabel htmlFor="ev-title">Título</FieldLabel>
        <Input
          id="ev-title"
          name="title"
          required
          maxLength={140}
          defaultValue={event?.title ?? ''}
          placeholder="Ex.: Jantar com os padrinhos"
          className="h-10 rounded-xl bg-card px-3"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="ev-category">Categoria</FieldLabel>
          <NativeSelect id="ev-category" name="category" defaultValue={event?.category ?? 'casal'}>
            {EVENT_CATEGORIES.map((category) => (
              <option key={category.value} value={category.value}>
                {category.label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="ev-owner">De quem é</FieldLabel>
          <NativeSelect id="ev-owner" name="ownerSlot" defaultValue={event?.ownerSlot ?? defaultSlot ?? 'shared'}>
            <option value="shared">Dos dois</option>
            <option value="a">{partnerA}</option>
            <option value="b">{partnerB}</option>
          </NativeSelect>
        </Field>
      </div>

      <Field>
        <FieldLabel htmlFor="ev-date">Data</FieldLabel>
        <Input
          id="ev-date"
          name="date"
          type="date"
          required
          defaultValue={datePart}
          className="h-10 rounded-xl bg-card px-3"
        />
      </Field>

      <label htmlFor="ev-allday" className="flex items-center gap-3 text-sm">
        <input
          id="ev-allday"
          name="allDay"
          type="checkbox"
          checked={allDay}
          onChange={(e) => setAllDay(e.target.checked)}
          className="size-4 accent-[var(--primary)]"
        />
        Dia inteiro
      </label>

      {!allDay && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="ev-start">Início</FieldLabel>
            <Input
              id="ev-start"
              name="startTime"
              type="time"
              defaultValue={timePart}
              className="h-10 rounded-xl bg-card px-3"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="ev-end">Término (opcional)</FieldLabel>
            <Input
              id="ev-end"
              name="endTime"
              type="time"
              defaultValue={endPart}
              className="h-10 rounded-xl bg-card px-3"
            />
          </Field>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="ev-location">Local</FieldLabel>
          <Input
            id="ev-location"
            name="location"
            maxLength={160}
            defaultValue={event?.location ?? ''}
            placeholder="Opcional"
            className="h-10 rounded-xl bg-card px-3"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="ev-reminder">Lembrete</FieldLabel>
          <NativeSelect
            id="ev-reminder"
            name="reminderMinutes"
            defaultValue={event?.reminderMinutes ? String(event.reminderMinutes) : ''}
          >
            <option value="">Sem lembrete</option>
            <option value="10">10 minutos antes</option>
            <option value="30">30 minutos antes</option>
            <option value="60">1 hora antes</option>
            <option value="1440">1 dia antes</option>
          </NativeSelect>
        </Field>
      </div>

      <Field>
        <FieldLabel htmlFor="ev-description">Anotações</FieldLabel>
        <Textarea
          id="ev-description"
          name="description"
          rows={2}
          maxLength={600}
          defaultValue={event?.description ?? ''}
          placeholder="Opcional"
          className="rounded-xl bg-card px-3"
        />
      </Field>
    </FormDialog>
  )
}
