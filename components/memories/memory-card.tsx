'use client'

import { useTransition } from 'react'
import { toast } from 'sonner'
import { Heart, MapPin, Pencil } from 'lucide-react'
import { deleteMemoryAction, toggleFavoriteAction } from '@/app/actions/memories'
import { formatDateLong } from '@/lib/format'
import { fileUrl, isVideoPath } from '@/lib/files'
import { cn } from '@/lib/utils'
import { ConfirmDelete } from '@/components/confirm-delete'
import {
  MemoryDialog,
  type AlbumOption,
  type MemoryValue,
} from '@/components/memories/memory-dialog'
import { Button } from '@/components/ui/button'

type Props = {
  memory: MemoryValue
  albums: AlbumOption[]
  today: string
}

export function MemoryCard({ memory, albums, today }: Props) {
  const [pending, startTransition] = useTransition()
  const video = memory.mediaType === 'video' || isVideoPath(memory.mediaPath)

  function toggleFavorite() {
    const formData = new FormData()
    formData.set('id', memory.id)
    formData.set('favorite', memory.favorite ? 'false' : 'true')
    startTransition(async () => {
      const res = await toggleFavoriteAction(formData)
      if (res.ok) toast.success(res.message ?? 'Atualizado.')
      else toast.error(res.error ?? 'Não foi possível atualizar.')
    })
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-border/80 bg-card">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-muted">
        {video ? (
          <video
            src={fileUrl(memory.mediaPath)}
            controls
            playsInline
            preload="metadata"
            className="size-full object-cover"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={fileUrl(memory.mediaPath)}
            alt={memory.title ?? 'Memória do casal'}
            loading="lazy"
            className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        )}
        <Button
          type="button"
          variant="secondary"
          size="icon-sm"
          onClick={toggleFavorite}
          disabled={pending}
          aria-label={memory.favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
          aria-pressed={memory.favorite}
          className="absolute top-2 right-2 rounded-full bg-card/90 backdrop-blur hover:bg-card"
        >
          <Heart
            aria-hidden="true"
            className={cn(memory.favorite && 'fill-rose text-rose')}
          />
        </Button>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-lg leading-tight text-balance">
            {memory.title || 'Sem título'}
          </h3>
          <div className="flex shrink-0 items-center">
            <MemoryDialog
              memory={memory}
              albums={albums}
              today={today}
              trigger={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Editar ${memory.title ?? 'memória'}`}
                  className="rounded-lg text-muted-foreground"
                >
                  <Pencil aria-hidden="true" />
                </Button>
              }
            />
            <ConfirmDelete
              id={memory.id}
              action={deleteMemoryAction}
              title="Excluir esta memória?"
              description={`"${memory.title ?? 'Memória'}" será removida com a foto ou vídeo.`}
            />
          </div>
        </div>

        {memory.caption && (
          <p className="text-sm leading-relaxed text-muted-foreground">{memory.caption}</p>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-xs text-muted-foreground">
          {memory.date && <span>{formatDateLong(memory.date)}</span>}
          {memory.location && (
            <span className="flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden="true" />
              {memory.location}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}
