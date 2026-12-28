import Link from 'next/link'
import { desc, eq } from 'drizzle-orm'
import {
  CalendarHeart,
  CheckCircle2,
  FileText,
  Gem,
  Pencil,
  Plus,
  Users,
  Wallet,
} from 'lucide-react'
import { db } from '@/lib/db'
import { guests, vendorPayments, vendors, weddingTasks } from '@/lib/db/schema'
import { requireCouple } from '@/lib/session'
import { brl, formatDate, formatDateLong, todayISO } from '@/lib/format'
import { fileUrl } from '@/lib/files'
import { VENDOR_CATEGORIES } from '@/lib/constants'
import { deleteVendorAction, deleteVendorPaymentAction } from '@/app/actions/wedding'
import { PageHeader } from '@/components/page-header'
import { StatCard } from '@/components/stat-card'
import { ProgressBar } from '@/components/progress-bar'
import { EmptyState } from '@/components/empty-state'
import { Checklist, type TaskValue } from '@/components/wedding/checklist'
import { GuestList, type GuestValue } from '@/components/wedding/guests'
import {
  VendorDialog,
  VendorPaymentDialog,
  type VendorValue,
} from '@/components/wedding/vendor-dialog'
import { ConfirmDelete } from '@/components/confirm-delete'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export const metadata = { title: 'Casamento · Entre Nós' }

type SearchParams = Promise<{ aba?: string }>

export default async function WeddingPage({ searchParams }: { searchParams: SearchParams }) {
  const { couple } = await requireCouple()
  const sp = await searchParams
  const aba = ['checklist', 'convidados', 'fornecedores', 'orcamento'].includes(sp.aba ?? '')
    ? (sp.aba as string)
    : 'checklist'
  const today = todayISO()
  const now = new Date()

  const [taskRows, guestRows, vendorRows, paymentRows] = await Promise.all([
    db
      .select()
      .from(weddingTasks)
      .where(eq(weddingTasks.coupleId, couple.id))
      .orderBy(weddingTasks.createdAt),
    db.select().from(guests).where(eq(guests.coupleId, couple.id)).orderBy(guests.name),
    db.select().from(vendors).where(eq(vendors.coupleId, couple.id)).orderBy(vendors.createdAt),
    db
      .select()
      .from(vendorPayments)
      .where(eq(vendorPayments.coupleId, couple.id))
      .orderBy(desc(vendorPayments.date)),
  ])

  const tasks: TaskValue[] = taskRows.map((t) => ({
    id: t.id,
    title: t.title,
    category: t.category,
    dueDate: t.dueDate,
    done: t.done,
    notes: t.notes,
  }))
  const guestList: GuestValue[] = guestRows.map((g) => ({
    id: g.id,
    name: g.name,
    phone: g.phone,
    groupName: g.groupName,
    status: g.status,
    companions: g.companions,
    notes: g.notes,
  }))

  const doneCount = tasks.filter((t) => t.done).length
  const confirmed = guestRows.filter((g) => g.status === 'confirmado')
  const confirmedPeople = confirmed.reduce((sum, g) => sum + 1 + g.companions, 0)
  const pendingGuests = guestRows.filter((g) => g.status === 'pendente').length

  const budget = Number(couple.weddingBudget ?? 0)
  const contracted = vendorRows.reduce((sum, v) => sum + Number(v.contractAmount ?? 0), 0)
  const planned = vendorRows.reduce(
    (sum, v) => sum + Number(v.contractAmount ?? v.budgetAmount ?? 0),
    0,
  )
  const paid = paymentRows.reduce((sum, p) => sum + Number(p.amount), 0)
  const paidShare = contracted > 0 ? Math.min(100, (paid / contracted) * 100) : 0
  const budgetShare = budget > 0 ? (planned / budget) * 100 : 0

  let daysLeft: number | null = null
  if (couple.weddingDate) {
    const [y, m, d] = couple.weddingDate.split('-').map(Number)
    const diff = Math.ceil(
      (new Date(y, m - 1, d).getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86400000,
    )
    daysLeft = Math.max(0, diff)
  }

  const tabs = [
    { value: 'checklist', label: 'Checklist' },
    { value: 'convidados', label: 'Convidados' },
    { value: 'fornecedores', label: 'Fornecedores' },
    { value: 'orcamento', label: 'Orçamento' },
  ]

  const categoryTotals = VENDOR_CATEGORIES.map((category) => {
    const rows = vendorRows.filter((v) => v.category === category)
    const total = rows.reduce((sum, v) => sum + Number(v.contractAmount ?? v.budgetAmount ?? 0), 0)
    const count = rows.length
    return { category, total, count }
  }).filter((c) => c.count > 0)

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Preparativos"
        title="Casamento"
        description={
          couple.weddingDate
            ? `O grande dia é ${formatDateLong(couple.weddingDate)}. Vamos organizar cada detalhe com calma.`
            : 'Organizem checklist, convidados, fornecedores e orçamento em um só lugar.'
        }
      />

      <section aria-label="Resumo do casamento" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Contagem regressiva"
          value={daysLeft === null ? '—' : daysLeft === 1 ? '1 dia' : `${daysLeft} dias`}
          hint={couple.weddingDate ? formatDate(couple.weddingDate) : 'Defina a data em Configurações'}
          tone="rose"
          icon={<CalendarHeart className="size-4 text-rose" aria-hidden="true" />}
        />
        <StatCard
          label="Checklist"
          value={`${doneCount}/${tasks.length}`}
          hint={
            tasks.length === 0
              ? 'Nenhuma tarefa ainda'
              : `${Math.round((doneCount / tasks.length) * 100)}% concluído`
          }
          icon={<CheckCircle2 className="size-4 text-sage" aria-hidden="true" />}
        />
        <StatCard
          label="Convidados"
          value={`${confirmedPeople}`}
          hint={`${confirmed.length} confirmados · ${pendingGuests} pendentes`}
          tone="sage"
          icon={<Users className="size-4 text-sage" aria-hidden="true" />}
        />
        <StatCard
          label="Pago aos fornecedores"
          value={brl(paid)}
          hint={`de ${brl(contracted)} contratados`}
          tone="gold"
          icon={<Wallet className="size-4 text-gold" aria-hidden="true" />}
        />
      </section>

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <Link
            key={tab.value}
            href={`/casamento?aba=${tab.value}`}
            aria-current={aba === tab.value ? 'page' : undefined}
            className={cn(
              'rounded-full px-4 py-2 text-sm font-medium transition-colors',
              aba === tab.value
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary/70 text-secondary-foreground hover:bg-secondary',
            )}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {aba === 'checklist' && (
        <Card className="rounded-3xl border-border/80">
          <CardHeader>
            <div>
              <CardTitle className="font-display text-xl">Checklist dos preparativos</CardTitle>
              <CardDescription>
                Do orçamento à lua de mel: marquem cada passo conforme avança.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {tasks.length === 0 ? (
              <EmptyState
                icon={<Gem aria-hidden="true" />}
                title="Checklist vazio"
                description="Adicione a primeira tarefa para começar a organizar o grande dia."
              />
            ) : (
              <Checklist tasks={tasks} today={today} />
            )}
          </CardContent>
        </Card>
      )}

      {aba === 'convidados' && (
        <Card className="rounded-3xl border-border/80">
          <CardHeader>
            <div>
              <CardTitle className="font-display text-xl">Lista de convidados</CardTitle>
              <CardDescription>
                Confirme presenças e acompanhe acompanhantes em tempo real.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {guestList.length === 0 ? (
              <EmptyState
                icon={<Users aria-hidden="true" />}
                title="Nenhum convidado ainda"
                description="Montem a lista juntos: quem não pode faltar?"
              />
            ) : (
              <GuestList guests={guestList} />
            )}
          </CardContent>
        </Card>
      )}

      {aba === 'fornecedores' && (
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {vendorRows.length === 1
                ? '1 fornecedor cadastrado'
                : `${vendorRows.length} fornecedores cadastrados`}
            </p>
            <VendorDialog
              trigger={
                <Button size="sm" className="rounded-xl">
                  <Plus data-icon="inline-start" aria-hidden="true" />
                  Novo fornecedor
                </Button>
              }
            />
          </div>

          {vendorRows.length === 0 ? (
            <EmptyState
              icon={<Gem aria-hidden="true" />}
              title="Nenhum fornecedor ainda"
              description="Cadastre buffet, fotografia, decoração e os demais serviços contratados."
              action={
                <VendorDialog
                  trigger={
                    <Button size="sm" className="rounded-lg">
                      <Plus data-icon="inline-start" aria-hidden="true" />
                      Adicionar fornecedor
                    </Button>
                  }
                />
              }
            />
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {vendorRows.map((vendor) => {
                const payments = paymentRows.filter((p) => p.vendorId === vendor.id)
                const vendorPaid = payments.reduce((sum, p) => sum + Number(p.amount), 0)
                const contract = Number(vendor.contractAmount ?? 0)
                const pct = contract > 0 ? Math.min(100, (vendorPaid / contract) * 100) : 0
                const value: VendorValue = {
                  id: vendor.id,
                  name: vendor.name,
                  category: vendor.category,
                  contact: vendor.contact,
                  budgetAmount: vendor.budgetAmount == null ? null : Number(vendor.budgetAmount),
                  contractAmount: vendor.contractAmount == null ? null : Number(vendor.contractAmount),
                  notes: vendor.notes,
                  contractPath: vendor.contractPath,
                }
                return (
                  <Card key={vendor.id} className="rounded-3xl border-border/80">
                    <CardContent className="flex flex-col gap-4 pt-6">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-xl leading-tight">{vendor.name}</h3>
                            <Badge variant="secondary" className="rounded-full">
                              {vendor.category}
                            </Badge>
                          </div>
                          {vendor.contact && (
                            <p className="mt-1 text-sm text-muted-foreground">{vendor.contact}</p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center">
                          <VendorDialog
                            vendor={value}
                            trigger={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Editar ${vendor.name}`}
                                className="rounded-lg text-muted-foreground"
                              >
                                <Pencil aria-hidden="true" />
                              </Button>
                            }
                          />
                          <ConfirmDelete
                            id={vendor.id}
                            action={deleteVendorAction}
                            title={`Excluir ${vendor.name}?`}
                            description="O contrato anexado e os pagamentos registrados também serão removidos."
                          />
                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        <div className="flex items-baseline justify-between gap-2 text-sm">
                          <span className="tabular-nums">
                            Pago {brl(vendorPaid)}
                            {contract > 0 ? ` de ${brl(contract)}` : ''}
                          </span>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {contract > 0 ? `${Math.round(pct)}%` : ''}
                          </span>
                        </div>
                        <ProgressBar value={pct} color="var(--rose)" />
                        {vendor.budgetAmount != null &&
                          vendor.contractAmount != null &&
                          Number(vendor.contractAmount) !== Number(vendor.budgetAmount) && (
                            <p className="text-xs text-muted-foreground">
                              Orçamento inicial: {brl(Number(vendor.budgetAmount))} · Contratado:{' '}
                              {brl(Number(vendor.contractAmount))}
                            </p>
                          )}
                      </div>

                      {vendor.notes && (
                        <p className="rounded-xl bg-secondary/50 px-3 py-2 text-sm leading-relaxed text-muted-foreground">
                          {vendor.notes}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        <VendorPaymentDialog
                          vendorId={vendor.id}
                          today={today}
                          trigger={
                            <Button size="sm" variant="outline" className="rounded-xl">
                              <Plus data-icon="inline-start" aria-hidden="true" />
                              Registrar pagamento
                            </Button>
                          }
                        />
                        {vendor.contractPath && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="rounded-xl"
                            render={
                              <a
                                href={fileUrl(vendor.contractPath)}
                                target="_blank"
                                rel="noreferrer"
                              />
                            }
                          >
                            <FileText data-icon="inline-start" aria-hidden="true" />
                            Ver contrato
                          </Button>
                        )}
                      </div>

                      {payments.length > 0 && (
                        <ul className="flex flex-col divide-y divide-border/60 rounded-2xl bg-secondary/40 px-3">
                          {payments.map((payment) => (
                            <li key={payment.id} className="flex items-center gap-3 py-2.5 text-sm">
                              <div className="min-w-0 flex-1">
                                <p className="truncate">
                                  {payment.description || 'Pagamento'}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {formatDate(payment.date)}
                                </p>
                              </div>
                              <span className="shrink-0 tabular-nums">
                                {brl(Number(payment.amount))}
                              </span>
                              <ConfirmDelete
                                id={payment.id}
                                action={deleteVendorPaymentAction}
                                title="Remover este pagamento?"
                                description="O valor pago ao fornecedor será recalculado."
                              />
                            </li>
                          ))}
                        </ul>
                      )}
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </section>
      )}

      {aba === 'orcamento' && (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <Card className="rounded-3xl border-border/80">
            <CardHeader>
              <div>
                <CardTitle className="font-display text-xl">Orçamento do casamento</CardTitle>
                <CardDescription>
                  Compare o que foi planejado, contratado e já pago.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl bg-secondary/50 p-4">
                  <p className="text-xs tracking-wide text-muted-foreground uppercase">Meta</p>
                  <p className="mt-1 font-display text-2xl tabular-nums">
                    {budget > 0 ? brl(budget) : '—'}
                  </p>
                </div>
                <div className="rounded-2xl bg-rose-soft/60 p-4">
                  <p className="text-xs tracking-wide text-muted-foreground uppercase">
                    Planejado
                  </p>
                  <p className="mt-1 font-display text-2xl tabular-nums">{brl(planned)}</p>
                </div>
                <div className="rounded-2xl bg-sage-soft/60 p-4">
                  <p className="text-xs tracking-wide text-muted-foreground uppercase">Pago</p>
                  <p className="mt-1 font-display text-2xl tabular-nums">{brl(paid)}</p>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-sm">
                  <span>Uso do orçamento</span>
                  <span className="text-muted-foreground tabular-nums">
                    {budget > 0 ? `${Math.round(budgetShare)}% comprometido` : 'Meta não definida'}
                  </span>
                </div>
                <ProgressBar value={budgetShare} color={budgetShare > 100 ? 'var(--destructive)' : 'var(--primary)'} />
                <p className="text-xs text-muted-foreground">
                  {budget === 0
                    ? 'Defina a meta do orçamento em Configurações para acompanhar o comprometimento.'
                    : budgetShare > 100
                      ? `O planejado passou da meta em ${brl(planned - budget)}. Vale revisar prioridades.`
                      : `Ainda restam ${brl(Math.max(0, budget - planned))} da meta para contratar.`}
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-sm">
                  <span>Quitado com fornecedores</span>
                  <span className="text-muted-foreground tabular-nums">
                    {Math.round(paidShare)}%
                  </span>
                </div>
                <ProgressBar value={paidShare} color="var(--sage)" />
                <p className="text-xs text-muted-foreground">
                  {contracted > 0
                    ? `Falta pagar ${brl(Math.max(0, contracted - paid))} dos contratos firmados.`
                    : 'Registre fornecedores para acompanhar os pagamentos.'}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-border/80">
            <CardHeader>
              <div>
                <CardTitle className="font-display text-xl">Por categoria</CardTitle>
                <CardDescription>Onde o orçamento está concentrado.</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {categoryTotals.length === 0 ? (
                <EmptyState
                  icon={<Wallet aria-hidden="true" />}
                  title="Sem fornecedores ainda"
                  description="Cadastre os fornecedores para ver a distribuição por categoria."
                />
              ) : (
                <ul className="flex flex-col gap-4">
                  {categoryTotals
                    .sort((a, b) => b.total - a.total)
                    .map((item) => {
                      const base = budget > 0 ? budget : planned || 1
                      return (
                        <li key={item.category} className="flex flex-col gap-1.5">
                          <div className="flex items-baseline justify-between gap-2 text-sm">
                            <span className="font-medium">{item.category}</span>
                            <span className="text-muted-foreground tabular-nums">
                              {brl(item.total)}
                            </span>
                          </div>
                          <ProgressBar value={(item.total / base) * 100} color="var(--gold)" />
                          <span className="text-xs text-muted-foreground">
                            {item.count === 1 ? '1 fornecedor' : `${item.count} fornecedores`}
                          </span>
                        </li>
                      )
                    })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
