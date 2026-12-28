'use client'

import { useState } from 'react'
import { createTransactionAction, updateTransactionAction } from '@/app/actions/finance'
import { FormDialog } from '@/components/form-dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field, FieldLabel } from '@/components/ui/field'
import { NativeSelect } from '@/components/native-select'

export type CategoryOption = {
  id: string
  name: string
  kind: string
}

export type TransactionValue = {
  id: string
  kind: string
  description: string
  amount: number
  categoryId: string | null
  split: string
  slot: string
  date: string
  status: string
  recurring: boolean
  recurrence: string | null
  notes: string | null
}

type Props = {
  trigger: React.ReactElement
  categories: CategoryOption[]
  partnerA: string
  partnerB: string
  today: string
  defaultSlot?: string
  transaction?: TransactionValue
}

export function TransactionDialog({
  trigger,
  categories,
  partnerA,
  partnerB,
  today,
  defaultSlot = 'both',
  transaction,
}: Props) {
  const isEdit = Boolean(transaction)
  const [kind, setKind] = useState(transaction?.kind ?? 'expense')
  const [recurring, setRecurring] = useState(transaction?.recurring ?? false)

  const filteredCategories = categories.filter((c) => c.kind === kind)

  return (
    <FormDialog
      trigger={trigger}
      title={isEdit ? 'Editar lançamento' : 'Novo lançamento'}
      description="Registre uma entrada ou saída do casal."
      action={isEdit ? updateTransactionAction : createTransactionAction}
      submitLabel={isEdit ? 'Salvar alterações' : 'Adicionar lançamento'}
    >
      {isEdit && <input type="hidden" name="id" value={transaction?.id} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="tx-kind">Tipo</FieldLabel>
          <NativeSelect
            id="tx-kind"
            name="kind"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            <option value="expense">Saída</option>
            <option value="income">Entrada</option>
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="tx-date">Data</FieldLabel>
          <Input
            id="tx-date"
            name="date"
            type="date"
            required
            defaultValue={transaction?.date ?? today}
            className="h-10 rounded-xl bg-card px-3"
          />
        </Field>
      </div>

      <Field>
        <FieldLabel htmlFor="tx-description">Descrição</FieldLabel>
        <Input
          id="tx-description"
          name="description"
          required
          maxLength={140}
          defaultValue={transaction?.description ?? ''}
          placeholder="Ex.: Supermercado da semana"
          className="h-10 rounded-xl bg-card px-3"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="tx-amount">Valor (R$)</FieldLabel>
          <Input
            id="tx-amount"
            name="amount"
            type="number"
            step="0.01"
            min="0.01"
            inputMode="decimal"
            required
            defaultValue={transaction?.amount ?? ''}
            placeholder="0,00"
            className="h-10 rounded-xl bg-card px-3 tabular-nums"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="tx-category">Categoria</FieldLabel>
          <NativeSelect
            id="tx-category"
            name="categoryId"
            defaultValue={transaction?.categoryId ?? ''}
          >
            <option value="">Sem categoria</option>
            {filteredCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="tx-split">Divisão</FieldLabel>
          <NativeSelect id="tx-split" name="split" defaultValue={transaction?.split ?? 'shared'}>
            <option value="shared">Compartilhado</option>
            <option value="individual">Individual</option>
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="tx-slot">De quem foi</FieldLabel>
          <NativeSelect id="tx-slot" name="slot" defaultValue={transaction?.slot ?? defaultSlot}>
            <option value="both">Dos dois</option>
            <option value="a">{partnerA}</option>
            <option value="b">{partnerB}</option>
          </NativeSelect>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="tx-status">Situação</FieldLabel>
          <NativeSelect id="tx-status" name="status" defaultValue={transaction?.status ?? 'paid'}>
            <option value="paid">Pago / recebido</option>
            <option value="pending">Pendente</option>
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="tx-recurrence">Repetição</FieldLabel>
          <NativeSelect
            id="tx-recurrence"
            name="recurrence"
            defaultValue={transaction?.recurrence ?? 'monthly'}
            disabled={!recurring}
          >
            <option value="monthly">Todo mês</option>
            <option value="weekly">Toda semana</option>
            <option value="yearly">Todo ano</option>
          </NativeSelect>
        </Field>
      </div>

      <label htmlFor="tx-recurring" className="flex items-center gap-3 text-sm">
        <input
          id="tx-recurring"
          name="recurring"
          type="checkbox"
          checked={recurring}
          onChange={(e) => setRecurring(e.target.checked)}
          className="size-4 accent-[var(--primary)]"
        />
        É um lançamento recorrente
      </label>

      <Field>
        <FieldLabel htmlFor="tx-notes">Observações</FieldLabel>
        <Textarea
          id="tx-notes"
          name="notes"
          rows={2}
          defaultValue={transaction?.notes ?? ''}
          placeholder="Opcional"
          className="rounded-xl bg-card px-3"
        />
      </Field>
    </FormDialog>
  )
}
