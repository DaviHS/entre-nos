import { desc, eq } from 'drizzle-orm'
import { ArrowDownToLine, ChevronDown, Pencil, PiggyBank, Plus, ArrowLeftRight, Target } from 'lucide-react'
import { db } from '@/lib/db'
import { goalContributions, savingsGoals } from '@/lib/db/schema'
import { requireCouple, partnerName } from '@/lib/session'
import { brl, formatDate, todayISO } from '@/lib/format'
import { deleteContributionAction, deleteGoalAction } from '@/app/actions/savings'
import { PageHeader } from '@/components/page-header'
import { StatCard } from '@/components/stat-card'
import { ProgressBar } from '@/components/progress-bar'
import { EmptyState } from '@/components/empty-state'
import { GoalDialog } from '@/components/savings/goal-dialog'
import { ContributionDialog } from '@/components/savings/contribution-dialog'
import { ConfirmDelete } from '@/components/confirm-delete'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'

export const metadata = { title: 'Caixinhas · Entre Nós' }

const kindLabels: Record<string, string> = {
  deposit: 'Depósito',
  withdrawal: 'Resgate',
  transfer_in: 'Recebido por transferência',
  transfer_out: 'Transferido para outra',
}

export default async function SavingsPage() {
  const { couple, member } = await requireCouple()
  const today = todayISO()

  const [goals, contributions] = await Promise.all([
    db.select().from(savingsGoals).where(eq(savingsGoals.coupleId, couple.id)).orderBy(desc(savingsGoals.createdAt)),
    db
      .select()
      .from(goalContributions)
      .where(eq(goalContributions.coupleId, couple.id))
      .orderBy(desc(goalContributions.date), desc(goalContributions.createdAt)),
  ])

  const withBalance = goals
    .map((goal) => {
      const rows = contributions.filter((c) => c.goalId === goal.id)
      const saved = rows.reduce((sum, c) => {
        const amount = Number(c.amount)
        return c.kind === 'deposit' || c.kind === 'transfer_in' ? sum + amount : sum - amount
      }, 0)
      const target = Number(goal.targetAmount)
      return {
        ...goal,
        target,
        saved,
        pct: target > 0 ? (saved / target) * 100 : 0,
        remaining: Math.max(0, target - saved),
        rows,
      }
    })
    .sort((a, b) => b.pct - a.pct)

  const totalSaved = withBalance.reduce((sum, g) => sum + g.saved, 0)
  const totalTarget = withBalance.reduce((sum, g) => sum + g.target, 0)
  const goalOptions = withBalance.map((g) => ({ id: g.id, name: g.name }))

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Planos a dois"
        title="Caixinhas"
        description="Objetivos com meta e prazo: cada depósito é um passo para o que vocês sonham juntos."
        action={
          <GoalDialog
            trigger={
              <Button className="h-10 rounded-xl">
                <Plus data-icon="inline-start" aria-hidden="true" />
                Nova caixinha
              </Button>
            }
          />
        }
      />

      <section aria-label="Resumo das caixinhas" className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total guardado"
          value={brl(totalSaved)}
          tone="sage"
          hint={`De ${brl(totalTarget)} em metas`}
          icon={<PiggyBank className="size-4 text-sage" aria-hidden="true" />}
        />
        <StatCard
          label="Progresso geral"
          value={`${totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0}%`}
          hint="Somando todas as caixinhas"
          icon={<Target className="size-4 text-primary" aria-hidden="true" />}
        />
        <StatCard
          label="Falta guardar"
          value={brl(Math.max(0, totalTarget - totalSaved))}
          tone="gold"
          hint={withBalance.length === 1 ? '1 caixinha ativa' : `${withBalance.length} caixinhas ativas`}
        />
      </section>

      {withBalance.length === 0 ? (
        <EmptyState
          icon={<PiggyBank aria-hidden="true" />}
          title="Nenhuma caixinha ainda"
          description="Comecem criando uma para o casamento, a lua de mel ou a reserva de emergência."
          action={
            <GoalDialog
              trigger={
                <Button size="sm" className="rounded-lg">
                  <Plus data-icon="inline-start" aria-hidden="true" />
                  Criar primeira caixinha
                </Button>
              }
            />
          }
        />
      ) : (
        <section className="grid gap-6 lg:grid-cols-2">
          {withBalance.map((goal) => {
            const done = goal.saved >= goal.target
            return (
              <Card key={goal.id} className="rounded-3xl border-border/80">
                <CardContent className="flex flex-col gap-5 pt-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="mt-1 size-3 shrink-0 rounded-full"
                        style={{ backgroundColor: goal.color }}
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-xl leading-tight">{goal.name}</h2>
                          {done && (
                            <Badge className="rounded-full bg-sage-soft text-sage hover:bg-sage-soft">
                              Meta atingida
                            </Badge>
                          )}
                        </div>
                        {goal.description && (
                          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                            {goal.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center">
                      <GoalDialog
                        goal={{
                          id: goal.id,
                          name: goal.name,
                          description: goal.description,
                          targetAmount: goal.target,
                          targetDate: goal.targetDate,
                          color: goal.color,
                        }}
                        trigger={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Editar caixinha ${goal.name}`}
                            className="rounded-lg text-muted-foreground"
                          >
                            <Pencil aria-hidden="true" />
                          </Button>
                        }
                      />
                      <ConfirmDelete
                        id={goal.id}
                        action={deleteGoalAction}
                        title={`Excluir a caixinha "${goal.name}"?`}
                        description="O histórico de movimentações dessa caixinha também será removido."
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="font-display text-2xl tabular-nums">{brl(goal.saved)}</p>
                      <p className="text-sm text-muted-foreground tabular-nums">
                        meta {brl(goal.target)}
                      </p>
                    </div>
                    <ProgressBar value={goal.pct} color={goal.color} />
                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="tabular-nums">{Math.round(goal.pct)}% conquistado</span>
                      <span className="tabular-nums">
                        {done ? 'Completinha!' : `Faltam ${brl(goal.remaining)}`}
                      </span>
                    </div>
                    {goal.targetDate && (
                      <p className="text-xs text-muted-foreground">
                        Prazo desejado: {formatDate(goal.targetDate)}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <ContributionDialog
                      goals={goalOptions}
                      today={today}
                      defaultGoalId={goal.id}
                      defaultKind="deposit"
                      defaultSlot={member.slot}
                      partnerA={couple.partnerA}
                      partnerB={couple.partnerB}
                      trigger={
                        <Button size="sm" className="rounded-xl">
                          <Plus data-icon="inline-start" aria-hidden="true" />
                          Guardar
                        </Button>
                      }
                    />
                    <ContributionDialog
                      goals={goalOptions}
                      today={today}
                      defaultGoalId={goal.id}
                      defaultKind="withdrawal"
                      defaultSlot={member.slot}
                      partnerA={couple.partnerA}
                      partnerB={couple.partnerB}
                      trigger={
                        <Button size="sm" variant="outline" className="rounded-xl">
                          <ArrowDownToLine data-icon="inline-start" aria-hidden="true" />
                          Resgatar
                        </Button>
                      }
                    />
                    {goalOptions.length > 1 && (
                      <ContributionDialog
                        goals={goalOptions}
                        today={today}
                        defaultGoalId={goal.id}
                        defaultKind="transfer_out"
                        defaultSlot={member.slot}
                        partnerA={couple.partnerA}
                        partnerB={couple.partnerB}
                        trigger={
                          <Button size="sm" variant="ghost" className="rounded-xl">
                            <ArrowLeftRight data-icon="inline-start" aria-hidden="true" />
                            Transferir
                          </Button>
                        }
                      />
                    )}
                  </div>

                  {goal.rows.length > 0 && (
                    <details className="group rounded-2xl bg-secondary/40 px-4 py-3">
                      <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium">
                        Movimentações ({goal.rows.length})
                        <ChevronDown
                          aria-hidden="true"
                          className="size-4 text-muted-foreground transition-transform group-open:rotate-180"
                        />
                      </summary>
                      <ul className="mt-3 flex flex-col divide-y divide-border/60">
                        {goal.rows.map((row) => {
                          const inflow = row.kind === 'deposit' || row.kind === 'transfer_in'
                          return (
                            <li key={row.id} className="flex items-center gap-3 py-2.5 text-sm">
                              <div className="min-w-0 flex-1">
                                <p className="truncate">
                                  {kindLabels[row.kind] ?? row.kind}
                                  {row.note ? ` · ${row.note}` : ''}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {formatDate(row.date)} ·{' '}
                                  {row.slot === 'both' ? 'Dos dois' : partnerName(couple, row.slot)}
                                </p>
                              </div>
                              <span
                                className={`shrink-0 tabular-nums ${inflow ? 'text-sage' : 'text-foreground'}`}
                              >
                                {inflow ? '+' : '−'} {brl(Number(row.amount))}
                              </span>
                              <ConfirmDelete
                                id={row.id}
                                action={deleteContributionAction}
                                title="Remover esta movimentação?"
                                description="O saldo da caixinha será recalculado."
                              />
                            </li>
                          )
                        })}
                      </ul>
                    </details>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </section>
      )}
    </div>
  )
}
