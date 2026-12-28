import Link from 'next/link'
import { desc, eq } from 'drizzle-orm'
import { Download, ExternalLink, FileText, FolderLock, ImageIcon, Pencil, Plus, Upload } from 'lucide-react'
import { db } from '@/lib/db'
import { documents } from '@/lib/db/schema'
import { requireCouple } from '@/lib/session'
import { formatDate, todayISO } from '@/lib/format'
import { fileUrl } from '@/lib/files'
import { DOCUMENT_CATEGORIES } from '@/lib/constants'
import { deleteDocumentAction } from '@/app/actions/documents'
import { PageHeader } from '@/components/page-header'
import { StatCard } from '@/components/stat-card'
import { EmptyState } from '@/components/empty-state'
import { ConfirmDelete } from '@/components/confirm-delete'
import { DocumentDialog } from '@/components/documents/document-dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export const metadata = { title: 'Documentos · Entre Nós' }

type SearchParams = Promise<{ cat?: string }>

function formatSize(bytes: number | null) {
  if (!bytes) return ''
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default async function DocumentsPage({ searchParams }: { searchParams: SearchParams }) {
  const { couple } = await requireCouple()
  const sp = await searchParams
  const cat = DOCUMENT_CATEGORIES.includes(sp.cat ?? '') ? (sp.cat as string) : ''
  const today = todayISO()

  const rows = await db
    .select()
    .from(documents)
    .where(eq(documents.coupleId, couple.id))
    .orderBy(desc(documents.createdAt))

  const visible = cat ? rows.filter((r) => r.category === cat) : rows
  const totalSize = rows.reduce((sum, r) => sum + (r.fileSize ?? 0), 0)
  const expiring = rows.filter((r) => r.expiresAt && r.expiresAt >= today).length
  const categoriesInUse = DOCUMENT_CATEGORIES.filter((c) => rows.some((r) => r.category === c))

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Cofre do casal"
        title="Documentos"
        description="Documentos pessoais, contratos e comprovantes guardados com segurança e acesso só de vocês dois."
        action={
          <DocumentDialog
            trigger={
              <Button className="h-10 rounded-xl">
                <Upload data-icon="inline-start" aria-hidden="true" />
                Enviar documento
              </Button>
            }
          />
        }
      />

      <section aria-label="Resumo dos documentos" className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Documentos guardados"
          value={`${rows.length}`}
          hint={rows.length === 0 ? 'Nenhum arquivo ainda' : `${formatSize(totalSize)} no total`}
          icon={<FolderLock className="size-4 text-primary" aria-hidden="true" />}
        />
        <StatCard
          label="Categorias em uso"
          value={`${categoriesInUse.length}`}
          hint="Organização por tipo de documento"
        />
        <StatCard
          label="Com validade futura"
          value={`${expiring}`}
          hint="Fiquem de olho nas renovações"
          tone="gold"
        />
      </section>

      {rows.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Link
            href="/documentos"
            aria-current={!cat ? 'page' : undefined}
            className={cn(
              'rounded-full px-4 py-2 text-sm font-medium transition-colors',
              !cat
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary/70 text-secondary-foreground hover:bg-secondary',
            )}
          >
            Todos
          </Link>
          {categoriesInUse.map((category) => (
            <Link
              key={category}
              href={`/documentos?cat=${encodeURIComponent(category)}`}
              aria-current={cat === category ? 'page' : undefined}
              className={cn(
                'rounded-full px-4 py-2 text-sm font-medium transition-colors',
                cat === category
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary/70 text-secondary-foreground hover:bg-secondary',
              )}
            >
              {category}
            </Link>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <EmptyState
          icon={<FolderLock aria-hidden="true" />}
          title={rows.length === 0 ? 'Nenhum documento ainda' : 'Nada nesta categoria'}
          description={
            rows.length === 0
              ? 'Comecem enviando os documentos pessoais, contratos e comprovantes importantes.'
              : 'Escolham outra categoria ou enviem um novo documento.'
          }
          action={
            <DocumentDialog
              trigger={
                <Button size="sm" className="rounded-lg">
                  <Plus data-icon="inline-start" aria-hidden="true" />
                  Enviar documento
                </Button>
              }
            />
          }
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {visible.map((doc) => {
            const isImage = doc.fileType?.startsWith('image/')
            const expired = doc.expiresAt ? doc.expiresAt < today : false
            const soon =
              doc.expiresAt && !expired
                ? (new Date(`${doc.expiresAt}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) /
                    86400000 <=
                  60
                : false
            return (
              <li
                key={doc.id}
                className="flex gap-4 rounded-3xl border border-border/80 bg-card p-4 sm:p-5"
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
                  {isImage ? (
                    <ImageIcon className="size-5" aria-hidden="true" />
                  ) : (
                    <FileText className="size-5" aria-hidden="true" />
                  )}
                </span>

                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-medium">{doc.name}</h3>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                        <span>{doc.category}</span>
                        {doc.fileSize ? <span>· {formatSize(doc.fileSize)}</span> : null}
                        <span>· {formatDate(doc.createdAt)}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center">
                      <DocumentDialog
                        document={{
                          id: doc.id,
                          name: doc.name,
                          category: doc.category,
                          notes: doc.notes,
                          expiresAt: doc.expiresAt,
                        }}
                        trigger={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Editar ${doc.name}`}
                            className="rounded-lg text-muted-foreground"
                          >
                            <Pencil aria-hidden="true" />
                          </Button>
                        }
                      />
                      <ConfirmDelete
                        id={doc.id}
                        action={deleteDocumentAction}
                        title="Excluir este documento?"
                        description={`"${doc.name}" será removido do cofre de vocês.`}
                      />
                    </div>
                  </div>

                  {doc.notes && (
                    <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {doc.notes}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    {doc.expiresAt && (
                      <Badge
                        variant="secondary"
                        className={cn(
                          'rounded-full',
                          expired && 'bg-destructive/10 text-destructive',
                          soon && !expired && 'bg-gold-soft text-gold',
                        )}
                      >
                        {expired ? 'Vencido em ' : 'Válido até '}
                        {formatDate(doc.expiresAt)}
                      </Badge>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-xl"
                      render={
                        <a href={fileUrl(doc.filePath)} target="_blank" rel="noreferrer noopener" />
                      }
                    >
                      <ExternalLink data-icon="inline-start" aria-hidden="true" />
                      Abrir
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="rounded-xl"
                      nativeButton={false} render={<a href={fileUrl(doc.filePath, { download: true })} download />}
                    >
                      <Download data-icon="inline-start" aria-hidden="true" />
                      Baixar
                    </Button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
