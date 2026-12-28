'use client'

import { useState } from 'react'
import { addContributionAction } from '@/app/actions/savings'
import { FormDialog } from '@/components/form-dialog'
import { Input } from '@/components/ui/input'
import { Field, FieldLabel } from '@/components/ui/field'
import { NativeSelect } from '@/components/native-select'

type GoalOption = { id: string; name: string }

type Props = {
  trigger: React.ReactElement
  goals: GoalOption[]
  today: string
  defaultGoalId?: string
  defaultKind?: 'deposit' | 'withdrawal' | 'transfer_out'
  defaultSlot?: string
  partnerA: string
  partnerB: string
  title?: string
}

export function ContributionDialog({
  trigger,
  goals,
  today,
  defaultGoalId,
  defaultKind = 'deposit',
  defaultSlot = 'both',
  partnerA,
  partnerB,
  title,
}: Props) {
  const [kind, setKind] = useState(defaultKind)
  const [goalId, setGoalId] = useState(defaultGoalId ?? goals[0]?.id ?? '')

  const heading =
    title ?? (kind === 'deposit' ? 'Guardar dinheiro' : kind === 'withdrawal' ? 'Resgatar dinheiro' : 'Transferir entre caixinhas')

  return (
    <FormDialog
      trigger={trigger}
      title={heading}
      description="Cada movimentação fica registrada no histórico da caixinha."
      action={addContributionAction}
      submitLabel={
        kind === 'deposit' ? 'Guardar' : kind === 'withdrawal' ? 'Resgatar' : 'Transferir'
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="contrib-goal">Caixinha</FieldLabel>
          <NativeSelect
            id="contrib-goal"
            name="goalId"
            value={goalId}
            onChange={(e) => setGoalId(e.target.value)}
            required
          >
            {goals.map((goal) => (
              <option key={goal.id} value={goal.id}>
                {goal.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="contrib-kind">Movimentação</FieldLabel>
          <NativeSelect
            id="contrib-kind"
            name="kind"
            value={kind}
            onChange={(e) => setKind(e.target.value as typeof kind)}
          >
            <option value="deposit">Depositar</option>
            <option value="withdrawal">Resgatar</option>
            <option value="transfer_out">Transferir para outra</option>
          </NativeSelect>
        </Field>
      </div>

      {kind === 'transfer_out' && (
        <Field>
          <FieldLabel htmlFor="contrib-to">Transferir para</FieldLabel>
          <NativeSelect id="contrib-to" name="toGoalId" defaultValue="" required>
            <option value="" disabled>
              Escolha a caixinha de destino
            </option>
            {goals
              .filter((goal) => goal.id !== goalId)
              .map((goal) => (
                <option key={goal.id} value={goal.id}>
                  {goal.name}
                </option>
              ))}
          </NativeSelect>
        </Field>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="contrib-amount">Valor (R$)</FieldLabel>
          <Input
            id="contrib-amount"
            name="amount"
            type="number"
            step="0.01"
            min="0.01"
            inputMode="decimal"
            required
            placeholder="0,00"
            className="h-10 rounded-xl bg-card px-3 tabular-nums"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="contrib-date">Data</FieldLabel>
          <Input
            id="contrib-date"
            name="date"
            type="date"
            required
            defaultValue={today}
            className="h-10 rounded-xl bg-card px-3"
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="contrib-slot">Quem está mexendo</FieldLabel>
          <NativeSelect id="contrib-slot" name="slot" defaultValue={defaultSlot}>
            <option value="both">Dos dois</option>
            <option value="a">{partnerA}</option>
            <option value="b">{partnerB}</option>
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="contrib-note">Observação</FieldLabel>
          <Input
            id="contrib-note"
            name="note"
            maxLength={160}
            placeholder="Opcional"
            className="h-10 rounded-xl bg-card px-3"
          />
        </Field>
      </div>
    </FormDialog>
  )
}
