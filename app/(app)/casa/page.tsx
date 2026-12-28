import { eq } from 'drizzle-orm'
import { Armchair, Lamp, Plus, ShoppingBag, Sofa } from 'lucide-react'
import { db } from '@/lib/db'
import { houseItems } from '@/lib/db/schema'
import { requireCouple } from '@/lib/session'
import { brl } from '@/lib/format'
import { HOUSE_ROOMS } from '@/lib/constants'
import { PageHeader } from '@/components/page-header'
import { StatCard } from '@/components/stat-card'
import { EmptyState } from '@/components/empty-state'
import { HouseItemCard, HouseItemDialog, type HouseItemValue } from '@/components/house/house-items'
import { Button } from '@/components/ui/button'

export const metadata = { title: 'Nossa Casa · Entre Nós' }

export default async function HousePage() {
  const { couple } = await requireCouple()

  const rows = await db.select().from(houseItems).where(eq(houseItems.coupleId, couple.id))

  const items: HouseItemValue[] = rows
    .map((row) => ({
      id: row.id,
      room: row.room,
      category: row.category,
      name: row.name,
      estimatedPrice: row.estimatedPrice == null ? null : Number(row.estimatedPrice),
      paidPrice: row.paidPrice == null ? null : Number(row.paidPrice),
      status: row.status,
      ownerSlot: row.ownerSlot,
      imagePath: row.imagePath,
      link: row.link,
      notes: row.notes,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))

  const bought = items.filter((i) => i.status === 'comprado')
  const toBuy = items.filter((i) => i.status === 'comprar')
  const ideas = items.filter((i) => i.status === 'ideia')

  const totalSpent = bought.reduce((sum, i) => sum + (i.paidPrice ?? i.estimatedPrice ?? 0), 0)
  const remainingEstimate = [...toBuy, ...ideas].reduce(
    (sum, i) => sum + (i.estimatedPrice ?? 0),
    0,
  )

  const rooms = [
    ...HOUSE_ROOMS,
    ...Array.from(new Set(items.map((i) => i.room))).filter((r) => !HOUSE_ROOMS.includes(r)),
  ]
    .map((room) => ({ room, list: items.filter((i) => i.room === room) }))
    .filter((group) => group.list.length > 0)

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Nosso ninho"
        title="Nossa Casa"
        description="Tudo o que vocês querem para cada cômodo: ideias, listas de compras e o que já chegou em casa."
        action={
          <HouseItemDialog
            partnerA={couple.partnerA}
            partnerB={couple.partnerB}
            trigger={
              <Button className="h-10 rounded-xl">
                <Plus data-icon="inline-start" aria-hidden="true" />
                Novo item
              </Button>
            }
          />
        }
      />

      <section aria-label="Resumo da nossa casa" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Já comprados"
          value={`${bought.length}`}
          hint={`${brl(totalSpent)} investidos`}
          tone="sage"
          icon={<ShoppingBag className="size-4 text-sage" aria-hidden="true" />}
        />
        <StatCard
          label="A comprar"
          value={`${toBuy.length}`}
          hint="Itens priorizados para os próximos meses"
          tone="gold"
          icon={<Sofa className="size-4 text-gold" aria-hidden="true" />}
        />
        <StatCard
          label="Ideias"
          value={`${ideas.length}`}
          hint="Inspirações guardadas para depois"
          icon={<Lamp className="size-4 text-primary" aria-hidden="true" />}
        />
        <StatCard
          label="Estimativa do que falta"
          value={brl(remainingEstimate)}
          hint="Somando itens a comprar e ideias"
          icon={<Armchair className="size-4 text-muted-foreground" aria-hidden="true" />}
        />
      </section>

      {rooms.length === 0 ? (
        <EmptyState
          icon={<Armchair aria-hidden="true" />}
          title="Nenhum item ainda"
          description="Comecem pela sala: o que não pode faltar no cantinho de vocês?"
          action={
            <HouseItemDialog
              partnerA={couple.partnerA}
              partnerB={couple.partnerB}
              trigger={
                <Button size="sm" className="rounded-lg">
                  <Plus data-icon="inline-start" aria-hidden="true" />
                  Adicionar primeiro item
                </Button>
              }
            />
          }
        />
      ) : (
        <div className="flex flex-col gap-10">
          {rooms.map((group) => (
            <section key={group.room} aria-label={group.room} className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-baseline gap-3">
                  <h2 className="font-display text-2xl">{group.room}</h2>
                  <span className="text-sm text-muted-foreground">
                    {group.list.length === 1 ? '1 item' : `${group.list.length} itens`}
                  </span>
                </div>
                <HouseItemDialog
                  partnerA={couple.partnerA}
                  partnerB={couple.partnerB}
                  defaultRoom={group.room}
                  trigger={
                    <Button variant="outline" size="sm" className="rounded-xl">
                      <Plus data-icon="inline-start" aria-hidden="true" />
                      Adicionar em {group.room}
                    </Button>
                  }
                />
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {group.list.map((item) => (
                  <HouseItemCard
                    key={item.id}
                    item={item}
                    partnerA={couple.partnerA}
                    partnerB={couple.partnerB}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
