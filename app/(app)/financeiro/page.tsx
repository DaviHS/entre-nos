import Link from 'next/link'
import { and, desc, eq, gte, lte } from 'drizzle-orm'
import { ChevronLeft, ChevronRight, CreditCard, Plus, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { db } from '@/lib/db'
import { financeCategories, transactions } from '@/lib/db/schema'
import { requireCouple } from '@/lib/session'
import { brl, monthLabel, todayISO } from '@/lib/format'
import { MONTH_NAMES } from '@/lib/constants'
import { PageHeader } from '@/components/page-header'
import { StatCard } from '@/components/stat-card'
import { EmptyState } from '@/components/empty-state'
import { TransactionDialog } from '@/components/finance/transaction-dialog'
import { TransactionList, type TransactionRow } from '@/components/finance/transaction-list'
import { CategoryDonutChart, MonthlyFlowChart } from '@/components/finance/finance-charts'
import { CategoryManager } from '@/components/finance/category-manager'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

type SearchParams = Promise<{ mes?: string; tipo?: string; pessoa?: string }>

function pad(n: number) {
  return String(n).padStart(2, '0')
}

function buildHref(mes: string, tipo: string, pessoa: string) {
  const params = new URLSearchParams()
  params.set('mes', mes)
  if (tipo) params.set('tipo', tipo)
  if (pessoa) params.set('pessoa', pessoa)
  return `/financeiro?${params.toString()}`
}

export const metadata = { title: 'Financeiro · Entre Nós' }

export default async function FinancePage({ searchParams }: { searchParams: SearchParams }) {
  const { couple, member } = await requireCouple()
  const sp = await searchParams

  const now = new Date()
  const currentMonth = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`
  const mes = /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.mes ?? '') ? (sp.mes as string) : currentMonth
  const tipo = ['entrada', 'saida'].includes(sp.tipo ?? '') ? (sp.tipo as string) : ''
  const pessoa = ['a', 'b', 'both'].includes(sp.pessoa ?? '') ? (sp.pessoa as string) : ''
  const [year, month] = mes.split('-').map(Number)
  const start = `${mes}-01`
  const end = `${mes}-${pad(new Date(year, month, 0).getDate())}`

  const prevMonth = new Date(year, month - 2, 1)
  const nextMonth = new Date(year, month, 1)
  const prevMes = `${prevMonth.getFullYear()}-${pad(prevMonth.getMonth() + 1)}`
  const nextMes = `${nextMonth.getFullYear()}-${pad(nextMonth.getMonth() + 1)}`

  const sixStart = new Date(year, month - 6, 1)
  const sixStartISO = `${sixStart.getFullYear()}-${pad(sixStart.getMonth() + 1)}-01`

  const [categories, monthRows, flowRows] = await Promise.all([
    db
      .select()
      .from(financeCategories)
      .where(eq(financeCategories.coupleId, couple.id))
      .orderBy(financeCategories.kind, financeCategories.name),
    db
      .select({
        tx: transactions,
        categoryName: financeCategories.name,
        categoryColor: financeCategories.color,
      })
      .from(transactions)
      .leftJoin(financeCategories, eq(transactions.categoryId, financeCategories.id))
      .where(
        and(
          eq(transactions.coupleId, couple.id),
          gte(transactions.date, start),
          lte(transactions.date, end),
        ),
      )
      .orderBy(desc(transactions.date), desc(transactions.createdAt)),
    db
      .select({ kind: transactions.kind, amount: transactions.amount, date: transactions.date })
      .from(transactions)
      .where(
        and(
          eq(transactions.coupleId, couple.id),
          gte(transactions.date, sixStartISO),
          lte(transactions.date, end),
        ),
      ),
  ])

  const allRows: TransactionRow[] = monthRows.map(({ tx, categoryName, categoryColor }) => ({
    id: tx.id,
    kind: tx.kind,
    description: tx.description,
    amount: Number(tx.amount),
    categoryId: tx.categoryId,
    categoryName,
    categoryColor,
    split: tx.split,
    slot: tx.slot,
    date: tx.date,
    status: tx.status,
    recurring: tx.recurring,
    recurrence: tx.recurrence,
    notes: tx.notes,
  }))

  const filteredRows = allRows.filter((row) => {
    const kindOk = !tipo || (tipo === 'entrada' ? row.kind === 'income' : row.kind === 'expense')
    const personOk = !pessoa || row.slot === pessoa
    return kindOk && personOk
  })

  const income = allRows
    .filter((t) => t.kind === 'income')
    .reduce((sum, t) => sum + t.amount, 0)
  const expense = allRows
    .filter((t) => t.kind === 'expense')
    .reduce((sum, t) => sum + t.amount, 0)
  const pendingTotal = allRows
    .filter((t) => t.status === 'pending')
    .reduce((sum, t) => sum + t.amount, 0)
  const pendingCount = allRows.filter((t) => t.status === 'pending').length

  // Série dos últimos 6 meses
  const flowMap = new Map<string, { entradas: number; saidas: number }>()
  for (let i = 5; i >= 0; i--) {
    const d = new Date(year, month - 1 - i, 1)
    flowMap.set(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`, { entradas: 0, saidas: 0 })
  }
  for (const row of flowRows) {
    const key = row.date.slice(0, 7)
    const bucket = flowMap.get(key)
    if (!bucket) continue
    if (row.kind === 'income') bucket.entradas += Number(row.amount)
    else bucket.saidas += Number(row.amount)
  }
  const flowData = Array.from(flowMap.entries()).map(([key, value]) => ({
    mes: monthLabel(key),
    ...value,
  }))

  // Donut por categoria no mês
  const catMap = new Map<string, { valor: number; cor: string }>()
  for (const row of allRows) {
    if (row.kind !== 'expense') continue
    const name = row.categoryName ?? 'Sem categoria'
    const existing = catMap.get(name)
    if (existing) existing.valor += row.amount
    else catMap.set(name, { valor: row.amount, cor: row.categoryColor ?? '#A69A8E' })
  }
  const donutData = Array.from(catMap.entries())
    .map(([nome, v]) => ({ nome, ...v }))
    .sort((a, b) => b.valor - a.valor)

  const today = todayISO()
  const monthTitle = `${MONTH_NAMES[month - 1][0].toUpperCase()}${MONTH_NAMES[month - 1].slice(1)} de ${year}`
  const dialogCategories = categories.map((c) => ({ id: c.id, name: c.name, kind: c.kind }))

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Nosso dinheiro"
        title="Financeiro"
        description="Tudo o que entra e sai, organizado de um jeito leve para decidirem juntos."
        action={
          <TransactionDialog
            categories={dialogCategories}
            partnerA={couple.partnerA}
            partnerB={couple.partnerB}
            today={today}
            defaultSlot={member.slot}
            trigger={
              <Button className="h-10 rounded-xl">
                <Plus data-icon="inline-start" aria-hidden="true" />
                Novo lançamento
              </Button>
            }
          />
        }
      />

      <section aria-label="Resumo do mês" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Entradas"
          value={brl(income)}
          hint={monthTitle}
          tone="sage"
          icon={<TrendingUp className="size-4 text-sage" aria-hidden="true" />}
        />
        <StatCard
          label="Saídas"
          value={brl(expense)}
          hint={monthTitle}
          tone="rose"
          icon={<TrendingDown className="size-4 text-rose" aria-hidden="true" />}
        />
        <StatCard
          label="Saldo"
          value={brl(income - expense)}
          hint={income - expense >= 0 ? 'Sobrou no mês' : 'Ficou acima do previsto'}
          icon={<Wallet className="size-4 text-primary" aria-hidden="true" />}
        />
        <StatCard
          label="Pendentes"
          value={brl(pendingTotal)}
          hint={pendingCount === 1 ? '1 lançamento em aberto' : `${pendingCount} lançamentos em aberto`}
          tone="gold"
          icon={<CreditCard className="size-4 text-gold" aria-hidden="true" />}
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="rounded-3xl border-border/80">
          <CardHeader>
            <div>
              <CardTitle className="font-display text-xl">Entradas e saídas</CardTitle>
              <CardDescription>Últimos seis meses até {monthTitle.toLowerCase()}.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <MonthlyFlowChart data={flowData} />
            <div className="mt-4 flex items-center gap-5 text-xs text-muted-foreground">
              <span className="flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-chart-3" /> Entradas
              </span>
              <span className="flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-chart-1" /> Saídas
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-border/80">
          <CardHeader>
            <div>
              <CardTitle className="font-display text-xl">Para onde foi o dinheiro</CardTitle>
              <CardDescription>Despesas de {monthTitle.toLowerCase()} por categoria.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {donutData.length === 0 ? (
              <EmptyState
                icon={<Wallet aria-hidden="true" />}
                title="Nenhuma despesa neste mês"
                description="Registrem um lançamento para ver o gráfico."
              />
            ) : (
              <CategoryDonutChart data={donutData} />
            )}
          </CardContent>
        </Card>
      </section>

      <Card className="rounded-3xl border-border/80">
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="font-display text-xl">Extrato de {monthTitle}</CardTitle>
              <CardDescription>
                {filteredRows.length === 1
                  ? '1 lançamento encontrado'
                  : `${filteredRows.length} lançamentos encontrados`}
              </CardDescription>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon-sm"
                className="rounded-lg"
                aria-label="Mês anterior"
                nativeButton={false} render={<Link href={buildHref(prevMes, tipo, pessoa)} />}
              >
                <ChevronLeft aria-hidden="true" />
              </Button>
              <span className="min-w-36 text-center text-sm font-medium">{monthTitle}</span>
              <Button
                variant="outline"
                size="icon-sm"
                className="rounded-lg"
                aria-label="Próximo mês"
                nativeButton={false} render={<Link href={buildHref(nextMes, tipo, pessoa)} />}
              >
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { value: '', label: 'Todos' },
              { value: 'entrada', label: 'Entradas' },
              { value: 'saida', label: 'Saídas' },
            ].map((option) => (
              <Button
                key={option.value || 'all'}
                size="sm"
                variant={tipo === option.value ? 'default' : 'outline'}
                className="rounded-full"
                nativeButton={false} render={<Link href={buildHref(mes, option.value, pessoa)} />}
                aria-current={tipo === option.value ? 'true' : undefined}
              >
                {option.label}
              </Button>
            ))}
            <span className="mx-1 hidden h-5 w-px bg-border sm:block" aria-hidden="true" />
            {[
              { value: '', label: 'Qualquer um' },
              { value: 'both', label: 'Dos dois' },
              { value: 'a', label: couple.partnerA },
              { value: 'b', label: couple.partnerB },
            ].map((option) => (
              <Button
                key={option.value || 'any'}
                size="sm"
                variant={pessoa === option.value ? 'secondary' : 'ghost'}
                className="rounded-full"
                nativeButton={false} render={<Link href={buildHref(mes, tipo, option.value)} />}
                aria-current={pessoa === option.value ? 'true' : undefined}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          {filteredRows.length === 0 ? (
            <EmptyState
              icon={<Wallet aria-hidden="true" />}
              title="Nenhum lançamento por aqui"
              description="Ajustem os filtros ou registrem um novo lançamento."
              action={
                <TransactionDialog
                  categories={dialogCategories}
                  partnerA={couple.partnerA}
                  partnerB={couple.partnerB}
                  today={today}
                  defaultSlot={member.slot}
                  trigger={
                    <Button size="sm" className="rounded-lg">
                      <Plus data-icon="inline-start" aria-hidden="true" />
                      Novo lançamento
                    </Button>
                  }
                />
              }
            />
          ) : (
            <TransactionList
              rows={filteredRows}
              categories={dialogCategories}
              partnerA={couple.partnerA}
              partnerB={couple.partnerB}
              today={today}
              memberSlot={member.slot}
            />
          )}
        </CardContent>
      </Card>

      <Card className="rounded-3xl border-border/80">
        <CardHeader>
          <div>
            <CardTitle className="font-display text-xl">Categorias</CardTitle>
            <CardDescription>
              Categorias padrão e personalizadas para classificar os lançamentos.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <CategoryManager
            categories={categories.map((c) => ({
              id: c.id,
              name: c.name,
              kind: c.kind,
              color: c.color,
            }))}
          />
        </CardContent>
      </Card>
    </div>
  )
}
