import Link from 'next/link'
import { notFound } from 'next/navigation'
import { and, desc, eq } from 'drizzle-orm'
import { ArrowLeft, ImagePlus, Images, Pencil } from 'lucide-react'
import { db } from '@/lib/db'
import { albums, memories } from '@/lib/db/schema'
import { requireCouple } from '@/lib/session'
import { todayISO } from '@/lib/format'
import { deleteAlbumAction } from '@/app/actions/memories'
import { PageHeader } from '@/components/page-header'
import { EmptyState } from '@/components/empty-state'
import { AlbumDialog, MemoryDialog } from '@/components/memories/memory-dialog'
import { MemoryCard } from '@/components/memories/memory-card'
import { ConfirmDelete } from '@/components/confirm-delete'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

type Params = Promise<{ albumId: string }>

export default async function AlbumPage({ params }: { params: Params }) {
  const { couple } = await requireCouple()
  const { albumId } = await params
  const today = todayISO()

  const albumRows = await db.select().from(albums).where(eq(albums.coupleId, couple.id))
  const albumOptions = albumRows.map((a) => ({ id: a.id, name: a.name }))

  const isAll = albumId === 'todas'
  const album = isAll ? null : albumRows.find((a) => a.id === albumId)

  if (!isAll && !album) notFound()

  const where = album
    ? and(eq(memories.coupleId, couple.id), eq(memories.albumId, album.id))
    : eq(memories.coupleId, couple.id)

  const rows = await db
    .select()
    .from(memories)
    .where(where)
    .orderBy(desc(memories.date), desc(memories.createdAt))

  const title = album ? album.name : 'Todas as memórias'
  const description = album?.description ?? 'Cada foto e vídeo que vocês guardaram até aqui.'

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <Button
          variant="ghost"
          size="sm"
          className="w-fit rounded-lg text-muted-foreground"
          nativeButton={false} render={<Link href="/memorias" />}
        >
          <ArrowLeft data-icon="inline-start" aria-hidden="true" />
          Memórias
        </Button>

        <PageHeader
          eyebrow={album?.category ? `Álbum · ${album.category}` : 'Acervo'}
          title={title}
          description={description}
          action={
            <div className="flex flex-wrap items-center gap-2">
              {album && (
                <>
                  <AlbumDialog
                    album={{
                      id: album.id,
                      name: album.name,
                      description: album.description,
                      category: album.category,
                    }}
                    trigger={
                      <Button variant="outline" className="h-10 rounded-xl">
                        <Pencil data-icon="inline-start" aria-hidden="true" />
                        Editar álbum
                      </Button>
                    }
                  />
                  <ConfirmDelete
                    id={album.id}
                    action={deleteAlbumAction}
                    label="Excluir álbum"
                    title="Excluir este álbum?"
                    description="As memórias continuam salvas em “Todas as memórias”, apenas sem álbum."
                    redirectTo="/memorias"
                    icon={<span className="text-xs">Excluir</span>}
                  />
                </>
              )}
              <MemoryDialog
                albums={albumOptions}
                today={today}
                defaultAlbumId={album?.id}
                trigger={
                  <Button className="h-10 rounded-xl">
                    <ImagePlus data-icon="inline-start" aria-hidden="true" />
                    Adicionar memória
                  </Button>
                }
              />
            </div>
          }
        />

        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="rounded-full">
            {rows.length === 1 ? '1 memória' : `${rows.length} memórias`}
          </Badge>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={<Images aria-hidden="true" />}
          title="Nenhuma memória neste álbum"
          description="Adicione a primeira foto ou vídeo para começar."
          action={
            <MemoryDialog
              albums={albumOptions}
              today={today}
              defaultAlbumId={album?.id}
              trigger={
                <Button size="sm" className="rounded-lg">
                  <ImagePlus data-icon="inline-start" aria-hidden="true" />
                  Adicionar memória
                </Button>
              }
            />
          }
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((memory) => (
            <MemoryCard
              key={memory.id}
              memory={{
                id: memory.id,
                albumId: memory.albumId,
                title: memory.title,
                caption: memory.caption,
                date: memory.date,
                location: memory.location,
                mediaPath: memory.mediaPath,
                mediaType: memory.mediaType,
                favorite: memory.favorite,
              }}
              albums={albumOptions}
              today={today}
            />
          ))}
        </div>
      )}
    </div>
  )
}
