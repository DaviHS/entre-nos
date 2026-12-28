import Link from 'next/link'
import { desc, eq } from 'drizzle-orm'
import { Compass, Plus, Sparkles } from 'lucide-react'
import { db } from '@/lib/db'
import { dreams } from '@/lib/db/schema'
import { requireCouple } from '@/lib/session'
import { PageHeader } from '@/components/page-header'
import { StatCard } from '@/components/stat-card'
import { EmptyState } from '@/components/empty-state'
import { DreamCard, DreamDialog, type DreamValue } from '@/components/dreams/dream-items'
import { Button } from '@/components/ui/button'

export const metadata = { title: 'Sonhos · Entre Nós' }

type SearchParams = Promise<{ filtro?: string }>

export default async function DreamsPage({ searchParams }: { searchParams: SearchParams }) {
  const { couple } = await requireCouple()
  const sp = await searchParams
  const filtro = ['sonhando', 'planejando', 'realizado'].includes(sp.filtro ?? '')
    ? (sp.filtro as string)
    : 'todos'

  const rows = await db
    .select()
    .from(dreams)
    .where(eq(dreams.coupleId, couple.id))
    .orderBy(desc(dreams.createdAt))

  const items: DreamValue[] = rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    priority: row.priority,
    targetDate: row.targetDate,
    status: row.status,
    imagePath: row.imagePath,
  }))

  const counts = {
    sonhando: items.filter((i) => i.status === 'sonhando').length,
    planejando: items.filter((i) => i.status === 'planejando').length,
    realizado: items.filter((i) => i.status === 'realizado').length,
  }
  const visible = filtro === 'todos' ? items : items.filter((i) => i.status === filtro)

  const filters = [
    { value: 'todos', label: 'Todos' },
    { value: 'sonhando', label: 'Sonhando' },
    { value: 'planejando', label: 'Planejando' },
    { value: 'realizado', label: 'Realizados' },
  ]

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Nossa lista de desejos"
        title="Nossos Sonhos"
        description="Lugares, experiências e projetos que vocês querem viver — um dia de cada vez."
        action={
          <DreamDialog
            trigger={
              <Button className="h-10 rounded-xl">
                <Plus data-icon="inline-start" aria-hidden="true" />
                Novo sonho
              </Button>
            }
          />
        }
      />

      <section aria-label="Resumo dos sonhos" className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Sonhando"
          value={`${counts.sonhando}`}
          hint="Ideias guardadas com carinho"
          tone="rose"
          icon={<Sparkles className="size-4 text-rose" aria-hidden="true" />}
        />
        <StatCard
          label="Planejando"
          value={`${counts.planejando}`}
          hint="Sonhos em movimento"
          tone="gold"
          icon={<Compass className="size-4 text-gold" aria-hidden="true" />}
        />
        <StatCard
          label="Realizados"
          value={`${counts.realizado}`}
          hint="Já viveram juntos"
          tone="sage"
        />
      </section>

      <div className="flex flex-wrap gap-2">
        {filters.map((filter) => (
          <Link
            key={filter.value}
            href={filter.value === 'todos' ? '/sonhos' : `/sonhos?filtro=${filter.value}`}
            aria-current={filtro === filter.value ? 'page' : undefined}
            className={
              filtro === filter.value
                ? 'rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground'
                : 'rounded-full bg-secondary/70 px-4 py-2 text-sm font-medium text-secondary-foreground transition-colors hover:bg-secondary'
            }
          >
            {filter.label}
          </Link>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={<Sparkles aria-hidden="true" />}
          title={
            items.length === 0 ? 'Nenhum sonho registrado ainda' : 'Nenhum sonho neste momento'
          }
          description={
            items.length === 0
              ? 'Comecem por aquele lugar que vocês sempre dizem que vão conhecer juntos.'
              : 'Tentem outro filtro para ver os outros sonhos.'
          }
          action={
            items.length === 0 ? (
              <DreamDialog
                trigger={
                  <Button size="sm" className="rounded-lg">
                    <Plus data-icon="inline-start" aria-hidden="true" />
                    Registrar primeiro sonho
                  </Button>
                }
              />
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((dream) => (
            <DreamCard key={dream.id} dream={dream} />
          ))}
        </div>
      )}
    </div>
  )
}
