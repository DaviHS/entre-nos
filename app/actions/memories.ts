'use server'

import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { albums, memories } from '@/lib/db/schema'
import { requireCoupleAction } from '@/lib/session'
import { deleteBlobFile, uploadCoupleFile } from '@/lib/blob'
import { fail, field, ok, optional, type ActionResult } from '@/lib/types'

function revalidateMemories(albumId?: string | null) {
  revalidatePath('/memorias')
  revalidatePath('/inicio')
  if (albumId) revalidatePath(`/memorias/${albumId}`)
}

const albumSchema = z.object({
  name: z.string().min(2, 'Dê um nome ao álbum.').max(60),
  description: z.string().max(240).nullable(),
  category: z.string().max(40).nullable(),
})

export async function createAlbumAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const parsed = albumSchema.safeParse({
    name: field(formData, 'name'),
    description: optional(formData, 'description'),
    category: optional(formData, 'category'),
  })
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  await db.insert(albums).values({ coupleId: couple.id, ...parsed.data })
  revalidateMemories()
  return ok('Álbum criado.')
}

export async function updateAlbumAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Álbum não encontrado.')
  const parsed = albumSchema.safeParse({
    name: field(formData, 'name'),
    description: optional(formData, 'description'),
    category: optional(formData, 'category'),
  })
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  const updated = await db
    .update(albums)
    .set(parsed.data)
    .where(and(eq(albums.id, id), eq(albums.coupleId, couple.id)))
    .returning({ id: albums.id })
  if (!updated[0]) return fail('Álbum não encontrado.')

  revalidateMemories(id)
  return ok('Álbum atualizado.')
}

export async function deleteAlbumAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Álbum não encontrado.')

  const owned = await db
    .select({ id: albums.id })
    .from(albums)
    .where(and(eq(albums.id, id), eq(albums.coupleId, couple.id)))
    .limit(1)
  if (!owned[0]) return fail('Álbum não encontrado.')

  // Memórias continuam salvas, apenas sem álbum.
  await db
    .update(memories)
    .set({ albumId: null })
    .where(and(eq(memories.albumId, id), eq(memories.coupleId, couple.id)))
  await db.delete(albums).where(and(eq(albums.id, id), eq(albums.coupleId, couple.id)))

  revalidateMemories()
  return ok('Álbum removido. As memórias continuam guardadas.')
}

export async function createMemoryAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const title = field(formData, 'title')
  const caption = optional(formData, 'caption')
  const date = optional(formData, 'date')
  const location = optional(formData, 'location')
  const albumId = optional(formData, 'albumId')

  if (title.length > 120) return fail('Título muito longo.')
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail('Informe uma data válida.')
  if (caption && caption.length > 600) return fail('Legenda muito longa.')

  let validAlbumId: string | null = null
  if (albumId) {
    const album = await db
      .select({ id: albums.id })
      .from(albums)
      .where(and(eq(albums.id, albumId), eq(albums.coupleId, couple.id)))
      .limit(1)
    if (!album[0]) return fail('Álbum não encontrado.')
    validAlbumId = albumId
  }

  const upload = await uploadCoupleFile(couple.id, formData.get('file'), 'media')
  if (!upload.ok) return fail(upload.error)

  try {
    await db.insert(memories).values({
      coupleId: couple.id,
      albumId: validAlbumId,
      title: title || null,
      caption,
      date,
      location,
      mediaPath: upload.pathname,
      mediaType: upload.contentType.startsWith('video/') ? 'video' : 'image',
      favorite: field(formData, 'favorite') === 'on',
    })
  } catch (error) {
    await deleteBlobFile(upload.pathname)
    console.error('[memories] erro ao salvar memória:', error)
    return fail('Não foi possível salvar a memória. Tente novamente.')
  }

  revalidateMemories(validAlbumId)
  return ok('Memória guardada com carinho.')
}

export async function updateMemoryAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Memória não encontrada.')

  const title = field(formData, 'title')
  const caption = optional(formData, 'caption')
  const date = optional(formData, 'date')
  const location = optional(formData, 'location')
  const albumId = optional(formData, 'albumId')

  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail('Informe uma data válida.')

  let validAlbumId: string | null = null
  if (albumId) {
    const album = await db
      .select({ id: albums.id })
      .from(albums)
      .where(and(eq(albums.id, albumId), eq(albums.coupleId, couple.id)))
      .limit(1)
    if (!album[0]) return fail('Álbum não encontrado.')
    validAlbumId = albumId
  }

  const updated = await db
    .update(memories)
    .set({
      title: title || null,
      caption,
      date,
      location,
      albumId: validAlbumId,
      favorite: field(formData, 'favorite') === 'on',
    })
    .where(and(eq(memories.id, id), eq(memories.coupleId, couple.id)))
    .returning({ id: memories.id })
  if (!updated[0]) return fail('Memória não encontrada.')

  revalidateMemories(validAlbumId)
  return ok('Memória atualizada.')
}

export async function deleteMemoryAction(prev: unknown, formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Memória não encontrada.')

  const rows = await db
    .delete(memories)
    .where(and(eq(memories.id, id), eq(memories.coupleId, couple.id)))
    .returning({ mediaPath: memories.mediaPath })
  if (!rows[0]) return fail('Memória não encontrada.')

  await deleteBlobFile(rows[0].mediaPath)
  revalidateMemories()
  return ok('Memória removida.')
}

export async function toggleFavoriteAction(formData: FormData): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  const favorite = field(formData, 'favorite') === 'true'
  if (!id) return fail('Memória não encontrada.')

  const updated = await db
    .update(memories)
    .set({ favorite })
    .where(and(eq(memories.id, id), eq(memories.coupleId, couple.id)))
    .returning({ id: memories.id })
  if (!updated[0]) return fail('Memória não encontrada.')

  revalidateMemories()
  return ok(favorite ? 'Adicionada aos favoritos.' : 'Removida dos favoritos.')
}
