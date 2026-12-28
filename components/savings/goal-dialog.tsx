'use client'

import { createGoalAction, updateGoalAction } from '@/app/actions/savings'
import { GOAL_COLORS } from '@/lib/constants'
import { FormDialog } from '@/components/form-dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field, FieldLabel } from '@/components/ui/field'
import { NativeSelect } from '@/components/native-select'

export type GoalValue = {
  id: string
  name: string
  description: string | null
  targetAmount: number
  targetDate: string | null
  color: string
}

export function GoalDialog({
  trigger,
  goal,
}: {
  trigger: React.ReactElement
  goal?: GoalValue
}) {
  const isEdit = Boolean(goal)
  return (
    <FormDialog
      trigger={trigger}
      title={isEdit ? 'Editar caixinha' : 'Nova caixinha'}
      description="Um objetivo com nome, meta e prazo para guardarem juntos."
      action={isEdit ? updateGoalAction : createGoalAction}
      submitLabel={isEdit ? 'Salvar alterações' : 'Criar caixinha'}
    >
      {isEdit && <input type="hidden" name="id" value={goal?.id} />}

      <Field>
        <FieldLabel htmlFor="goal-name">Nome</FieldLabel>
        <Input
          id="goal-name"
          name="name"
          required
          maxLength={60}
          defaultValue={goal?.name ?? ''}
          placeholder="Ex.: Lua de mel, Reserva, Nossa casa"
          className="h-10 rounded-xl bg-card px-3"
        />
      </Field>

      <Field>
        <FieldLabel htmlFor="goal-description">Descrição</FieldLabel>
        <Textarea
          id="goal-description"
          name="description"
          rows={2}
          maxLength={280}
          defaultValue={goal?.description ?? ''}
          placeholder="Opcional: para que serve esse objetivo?"
          className="rounded-xl bg-card px-3"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="goal-target">Meta (R$)</FieldLabel>
          <Input
            id="goal-target"
            name="targetAmount"
            type="number"
            step="0.01"
            min="0.01"
            inputMode="decimal"
            required
            defaultValue={goal?.targetAmount ?? ''}
            placeholder="0,00"
            className="h-10 rounded-xl bg-card px-3 tabular-nums"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="goal-date">Data desejada</FieldLabel>
          <Input
            id="goal-date"
            name="targetDate"
            type="date"
            defaultValue={goal?.targetDate ?? ''}
            className="h-10 rounded-xl bg-card px-3"
          />
        </Field>
      </div>

      <Field>
        <FieldLabel htmlFor="goal-color">Cor</FieldLabel>
        <NativeSelect id="goal-color" name="color" defaultValue={goal?.color ?? GOAL_COLORS[0]}>
          {GOAL_COLORS.map((color) => (
            <option key={color} value={color}>
              {color}
            </option>
          ))}
        </NativeSelect>
      </Field>
    </FormDialog>
  )
}
