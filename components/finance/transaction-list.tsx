'use client'

import { useTransition } from 'react'
import { toast } from 'sonner'
import { Pencil, Repeat } from 'lucide-react'
import {
  deleteTransactionAction,
  setTransactionStatusAction,
} from '@/app/actions/finance'
import { brl, formatDate } from '@/lib/format'
import { ConfirmDelete } from '@/components/confirm-delete'
import { TransactionDialog, type CategoryOption, type TransactionValue } from '@/components/finance/transaction-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

export type TransactionRow = TransactionValue & {
  categoryName: string | null
  categoryColor: string | null
}

type Props = {
  rows: TransactionRow[]
  categories: CategoryOption[]
  partnerA: string
  partnerB: string
  today: string
  memberSlot: string
}

const recurrenceLabel: Record<string, string> = {
  monthly: 'Todo mês',
  weekly: 'Toda semana',
  yearly: 'Todo ano',
}

export function TransactionList({ rows, categories, partnerA, partnerB, today, memberSlot }: Props) {
  const [pending, startTransition] = useTransition()

  const slotLabel = (slot: string) =>
    slot === 'a' ? partnerA : slot === 'b' ? partnerB : 'Dos dois'

  function toggleStatus(row: TransactionRow) {
    const formData = new FormData()
    formData.set('id', row.id)
    formData.set('status', row.status === 'paid' ? 'pending' : 'paid')
    startTransition(async () => {
      const res = await setTransactionStatusAction(formData)
      if (res.ok) toast.success(res.message ?? 'Atualizado.')
      else toast.error(res.error ?? 'Não foi possível atualizar.')
    })
  }

  return (
    <ul className="flex flex-col divide-y divide-border/70">
      {rows.map((row) => {
        const income = row.kind === 'income'
        const isPending = row.status === 'pending'
        return (
          <li key={row.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            <span
              aria-hidden="true"
              className="hidden size-9 shrink-0 items-center justify-center rounded-xl text-xs font-medium sm:flex"
              style={{
                backgroundColor: `${row.categoryColor ?? '#A69A8E'}22`,
                color: row.categoryColor ?? '#826F65',
              }}
            >
              {row.categoryName ? row.categoryName.slice(0, 2).toUpperCase() : '—'}
            </span>

            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 truncate text-sm font-medium">
                {row.description}
                {row.recurring && (
                  <Repeat className="size-3 shrink-0 text-muted-foreground" aria-label="Recorrente" />
                )}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {formatDate(row.date)}
                {row.categoryName ? ` · ${row.categoryName}` : ''} · {slotLabel(row.slot)}
                {row.split === 'individual' ? ' (individual)' : ''}
                {row.recurring && row.recurrence ? ` · ${recurrenceLabel[row.recurrence] ?? ''}` : ''}
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-1">
              <span
                className={`text-sm font-medium tabular-nums ${income ? 'text-sage' : 'text-foreground'}`}
              >
                {income ? '+' : '−'} {brl(row.amount)}
              </span>
              <button
                type="button"
                onClick={() => toggleStatus(row)}
                disabled={pending}
                className="cursor-pointer disabled:opacity-60"
                aria-label={
                  isPending
                    ? `Marcar ${row.description} como concluído`
                    : `Marcar ${row.description} como pendente`
                }
              >
                <Badge
                  variant="secondary"
                  className={
                    isPending
                      ? 'rounded-full bg-gold-soft text-gold'
                      : 'rounded-full bg-sage-soft text-sage'
                  }
                >
                  {isPending ? 'Pendente' : 'Concluído'}
                </Badge>
              </button>
            </div>

            <div className="flex shrink-0 items-center">
              <TransactionDialog
                categories={categories}
                partnerA={partnerA}
                partnerB={partnerB}
                today={today}
                defaultSlot={memberSlot}
                transaction={row}
                trigger={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Editar ${row.description}`}
                    className="rounded-lg text-muted-foreground"
                  >
                    <Pencil aria-hidden="true" />
                  </Button>
                }
              />
              <ConfirmDelete
                id={row.id}
                action={deleteTransactionAction}
                title="Excluir este lançamento?"
                description={`"${row.description}" será removido do extrato de vocês.`}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
