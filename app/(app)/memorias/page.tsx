import Link from 'next/link'
import Image from 'next/image'
import { desc, eq } from 'drizzle-orm'
import { ArrowRight, Heart, ImagePlus, Images, Plus } from 'lucide-react'
import { db } from '@/lib/db'
import { albums, memories } from '@/lib/db/schema'
import { requireCouple } from '@/lib/session'
import { formatDateLong, todayISO } from '@/lib/format'
import { fileUrl, isVideoPath } from '@/lib/files'
import { PageHeader } from '@/components/page-header'
import { EmptyState } from '@/components/empty-state'
import { AlbumDialog, MemoryDialog } from '@/components/memories/memory-dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'

export const metadata = { title: 'Memórias · Entre Nós' }

export default async function MemoriesPage() {
  const { couple } = await requireCouple()

  const [albumRows, memoryRows] = await Promise.all([
    db.select().from(albums).where(eq(albums.coupleId, couple.id)).orderBy(albums.createdAt),
    db
      .select()
      .from(memories)
      .where(eq(memories.coupleId, couple.id))
      .orderBy(desc(memories.date), desc(memories.createdAt)),
  ])

  const albumOptions = albumRows.map((a) => ({ id: a.id, name: a.name }))
  const today = todayISO()
  const monthDay = today.slice(5, 10)
  const thisDay = memoryRows.filter((m) => m.date?.slice(5, 10) === monthDay)
  const favorites = memoryRows.filter((m) => m.favorite).slice(0, 6)

  const albumsWithCover = albumRows.map((album) => {
    const own = memoryRows.filter((m) => m.albumId === album.id)
    return { ...album, count: own.length, cover: own[0] ?? null }
  })

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Nossa história"
        title="Memórias"
        description="Fotos, vídeos, legendas, datas e lugares — a nossa vida guardada com carinho."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <AlbumDialog
              trigger={
                <Button variant="outline" className="h-10 rounded-xl">
                  <Plus data-icon="inline-start" aria-hidden="true" />
                  Novo álbum
                </Button>
              }
            />
            <MemoryDialog
              albums={albumOptions}
              today={today}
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

      {thisDay.length > 0 && (
        <section aria-label="Neste dia" className="rise">
          <Card className="overflow-hidden rounded-3xl border-rose/30 bg-rose-soft/40">
            <CardContent className="grid gap-6 pt-6 md:grid-cols-[minmax(0,320px)_1fr] md:items-center">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-muted">
                {thisDay[0].mediaType === 'video' && isVideoPath(thisDay[0].mediaPath) ? (
                  <video
                    src={fileUrl(thisDay[0].mediaPath)}
                    muted
                    playsInline
                    className="size-full object-cover"
                  />
                ) : (
                  <Image
                    src={fileUrl(thisDay[0].mediaPath)}
                    alt={thisDay[0].title ?? 'Memória deste dia'}
                    fill
                    sizes="(min-width: 768px) 320px, 100vw"
                    className="object-cover"
                  />
                )}
              </div>
              <div className="flex flex-col gap-2">
                <p className="text-xs font-medium tracking-[0.16em] text-primary uppercase">
                  Neste dia
                </p>
                <h2 className="font-display text-3xl leading-tight text-balance">
                  {thisDay[0].title ?? 'Uma memória especial'}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {formatDateLong(thisDay[0].date)} — {thisDay.length === 1 ? 'uma memória' : `${thisDay.length} memórias`} guardada{thisDay.length === 1 ? '' : 's'} para esta data.
                </p>
                {thisDay[0].caption && (
                  <p className="text-sm leading-relaxed">{thisDay[0].caption}</p>
                )}
              </div>
            </CardContent>
          </Card>
        </section>
      )}

      {favorites.length > 0 && (
        <section aria-label="Memórias favoritas" className="flex flex-col gap-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 font-display text-2xl">
                <Heart className="size-5 text-rose" aria-hidden="true" />
                Favoritas
              </h2>
              <p className="text-sm text-muted-foreground">As que vocês sempre voltam para ver.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {favorites.map((memory) => (
              <Link
                key={memory.id}
                href={`/memorias/${memory.albumId ?? 'todas'}`}
                className="group relative aspect-square overflow-hidden rounded-2xl border border-border/70 bg-muted"
              >
                {memory.mediaType === 'video' && isVideoPath(memory.mediaPath) ? (
                  <video
                    src={fileUrl(memory.mediaPath)}
                    muted
                    playsInline
                    className="size-full object-cover"
                  />
                ) : (
                  <Image
                    src={fileUrl(memory.mediaPath)}
                    alt={memory.title ?? 'Memória favorita'}
                    fill
                    sizes="(min-width: 1024px) 180px, 45vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                <span className="absolute inset-x-0 bottom-0 line-clamp-1 bg-gradient-to-t from-black/65 to-transparent p-2 text-xs font-medium text-white">
                  {memory.title ?? 'Memória'}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section aria-label="Álbuns" className="flex flex-col gap-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl">Álbuns</h2>
            <p className="text-sm text-muted-foreground">
              {albumRows.length === 0
                ? 'Crie álbuns para organizar as memórias por tema.'
                : `${albumRows.length} ${albumRows.length === 1 ? 'álbum' : 'álbuns'} com ${memoryRows.length} ${memoryRows.length === 1 ? 'memória' : 'memórias'}`}
            </p>
          </div>
          {memoryRows.length > 0 && (
            <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/memorias/todas" />}>
              Ver todas as memórias
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Button>
          )}
        </div>

        {albumsWithCover.length === 0 ? (
          <EmptyState
            icon={<Images aria-hidden="true" />}
            title="Nenhum álbum ainda"
            description="Comece criando um álbum — ou adicione uma memória direto ao acervo."
            action={
              <AlbumDialog
                trigger={
                  <Button size="sm" className="rounded-lg">
                    <Plus data-icon="inline-start" aria-hidden="true" />
                    Criar primeiro álbum
                  </Button>
                }
              />
            }
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {albumsWithCover.map((album) => (
              <Link
                key={album.id}
                href={`/memorias/${album.id}`}
                className="group flex flex-col overflow-hidden rounded-3xl border border-border/80 bg-card transition-shadow hover:shadow-md"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                  {album.cover ? (
                    album.cover.mediaType === 'video' && isVideoPath(album.cover.mediaPath) ? (
                      <video
                        src={fileUrl(album.cover.mediaPath)}
                        muted
                        playsInline
                        className="size-full object-cover"
                      />
                    ) : (
                      <Image
                        src={fileUrl(album.cover.mediaPath)}
                        alt={`Capa do álbum ${album.name}`}
                        fill
                        sizes="(min-width: 1024px) 340px, 90vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                    )
                  ) : (
                    <div className="paper flex size-full items-center justify-center">
                      <Images className="size-8 text-muted-foreground" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-1.5 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-xl leading-tight">{album.name}</h3>
                    {album.category && (
                      <Badge variant="secondary" className="shrink-0 rounded-full capitalize">
                        {album.category}
                      </Badge>
                    )}
                  </div>
                  {album.description && (
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {album.description}
                    </p>
                  )}
                  <p className="mt-auto pt-2 text-xs text-muted-foreground">
                    {album.count === 1 ? '1 memória' : `${album.count} memórias`}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
