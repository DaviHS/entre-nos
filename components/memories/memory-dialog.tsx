'use client'

import { createAlbumAction, createMemoryAction, updateAlbumAction, updateMemoryAction } from '@/app/actions/memories'
import { FormDialog } from '@/components/form-dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { NativeSelect } from '@/components/native-select'

export type AlbumOption = { id: string; name: string }

export type AlbumValue = {
  id: string
  name: string
  description: string | null
  category: string | null
}

export type MemoryValue = {
  id: string
  albumId: string | null
  title: string | null
  caption: string | null
  date: string | null
  location: string | null
  mediaPath: string
  mediaType: string
  favorite: boolean
}

const ALBUM_CATEGORIES = [
  'namoro',
  'passeios',
  'viagens',
  'especiais',
  'noivado',
  'casamento',
  'familia',
  'outros',
]

export function AlbumDialog({ trigger, album }: { trigger: React.ReactElement; album?: AlbumValue }) {
  const isEdit = Boolean(album)
  return (
    <FormDialog
      trigger={trigger}
      title={isEdit ? 'Editar álbum' : 'Novo álbum'}
      description="Agrupe memórias por tema, viagem ou fase da história de vocês."
      action={isEdit ? updateAlbumAction : createAlbumAction}
      submitLabel={isEdit ? 'Salvar alterações' : 'Criar álbum'}
    >
      {isEdit && <input type="hidden" name="id" value={album?.id} />}
      <Field>
        <FieldLabel htmlFor="album-name">Nome</FieldLabel>
        <Input
          id="album-name"
          name="name"
          required
          maxLength={60}
          defaultValue={album?.name ?? ''}
          placeholder="Ex.: Viagem dos sonhos"
          className="h-10 rounded-xl bg-card px-3"
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="album-description">Descrição</FieldLabel>
        <Textarea
          id="album-description"
          name="description"
          rows={2}
          maxLength={240}
          defaultValue={album?.description ?? ''}
          placeholder="Opcional"
          className="rounded-xl bg-card px-3"
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="album-category">Categoria</FieldLabel>
        <NativeSelect id="album-category" name="category" defaultValue={album?.category ?? 'outros'}>
          {ALBUM_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category[0].toUpperCase() + category.slice(1)}
            </option>
          ))}
        </NativeSelect>
      </Field>
    </FormDialog>
  )
}

type MemoryDialogProps = {
  trigger: React.ReactElement
  memory?: MemoryValue
  albums: AlbumOption[]
  defaultAlbumId?: string
  today: string
}

export function MemoryDialog({ trigger, memory, albums, defaultAlbumId, today }: MemoryDialogProps) {
  const isEdit = Boolean(memory)
  return (
    <FormDialog
      trigger={trigger}
      title={isEdit ? 'Editar memória' : 'Adicionar memória'}
      description={
        isEdit
          ? 'Ajuste legenda, data, local ou álbum.'
          : 'Guarde uma foto ou vídeo com legenda, data e local (até 4 MB).'
      }
      action={isEdit ? updateMemoryAction : createMemoryAction}
      submitLabel={isEdit ? 'Salvar alterações' : 'Guardar memória'}
      contentClassName="max-h-[90dvh] overflow-y-auto sm:max-w-lg"
    >
      {isEdit && <input type="hidden" name="id" value={memory?.id} />}

      {!isEdit && (
        <Field>
          <FieldLabel htmlFor="memory-file">Foto ou vídeo</FieldLabel>
          <Input
            id="memory-file"
            name="file"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime"
            required
            className="h-11 rounded-xl bg-card pt-2.5"
          />
          <FieldDescription>JPG, PNG, WebP, GIF, MP4 ou MOV com até 4 MB.</FieldDescription>
        </Field>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="memory-title">Título</FieldLabel>
          <Input
            id="memory-title"
            name="title"
            maxLength={120}
            defaultValue={memory?.title ?? ''}
            placeholder="Ex.: Nosso primeiro pôr do sol"
            className="h-10 rounded-xl bg-card px-3"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="memory-date">Data</FieldLabel>
          <Input
            id="memory-date"
            name="date"
            type="date"
            defaultValue={memory?.date ?? today}
            className="h-10 rounded-xl bg-card px-3"
          />
        </Field>
      </div>

      <Field>
        <FieldLabel htmlFor="memory-caption">Legenda</FieldLabel>
        <Textarea
          id="memory-caption"
          name="caption"
          rows={3}
          maxLength={600}
          defaultValue={memory?.caption ?? ''}
          placeholder="O que esse momento significou para vocês?"
          className="rounded-xl bg-card px-3"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="memory-location">Local</FieldLabel>
          <Input
            id="memory-location"
            name="location"
            maxLength={160}
            defaultValue={memory?.location ?? ''}
            placeholder="Opcional"
            className="h-10 rounded-xl bg-card px-3"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="memory-album">Álbum</FieldLabel>
          <NativeSelect
            id="memory-album"
            name="albumId"
            defaultValue={memory?.albumId ?? defaultAlbumId ?? ''}
          >
            <option value="">Sem álbum</option>
            {albums.map((album) => (
              <option key={album.id} value={album.id}>
                {album.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>

      <label htmlFor="memory-favorite" className="flex items-center gap-3 text-sm">
        <input
          id="memory-favorite"
          name="favorite"
          type="checkbox"
          defaultChecked={memory?.favorite ?? false}
          className="size-4 accent-[var(--primary)]"
        />
        Marcar como favorita
      </label>
    </FormDialog>
  )
}
