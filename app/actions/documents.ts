'use server'

import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { documents } from '@/lib/db/schema'
import { requireCoupleAction } from '@/lib/session'
import { deleteBlobFile, uploadCoupleFile } from '@/lib/blob'
import { fail, field, ok, optional, type ActionResult } from '@/lib/types'

function revalidateDocuments() {
  revalidatePath('/documentos')
}

export async function createDocumentAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple, member } = await requireCoupleAction()
  const parsed = z
    .object({
      name: z.string().min(1, 'Dê um nome ao documento.').max(120),
      category: z.string().min(1).max(60),
      notes: z.string().max(500).nullable(),
      expiresAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Validade inválida.').nullable(),
    })
    .safeParse({
      name: field(formData, 'name'),
      category: field(formData, 'category') || 'Outros',
      notes: optional(formData, 'notes'),
      expiresAt: optional(formData, 'expiresAt'),
    })
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  const upload = await uploadCoupleFile(couple.id, formData.get('file'), 'document')
  if (!upload.ok) return fail(upload.error)

  try {
    await db.insert(documents).values({
      coupleId: couple.id,
      ...parsed.data,
      filePath: upload.pathname,
      fileType: upload.contentType,
      fileSize: upload.size,
      uploadedSlot: member.slot,
    })
  } catch (error) {
    await deleteBlobFile(upload.pathname)
    console.error('[documents] erro ao salvar documento:', error)
    return fail('Não foi possível salvar o documento. Tente novamente.')
  }

  revalidateDocuments()
  return ok('Documento guardado no cofre.')
}

export async function updateDocumentAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Documento não encontrado.')

  const parsed = z
    .object({
      name: z.string().min(1, 'Dê um nome ao documento.').max(120),
      category: z.string().min(1).max(60),
      notes: z.string().max(500).nullable(),
      expiresAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Validade inválida.').nullable(),
    })
    .safeParse({
      name: field(formData, 'name'),
      category: field(formData, 'category') || 'Outros',
      notes: optional(formData, 'notes'),
      expiresAt: optional(formData, 'expiresAt'),
    })
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Confira os dados.')

  const updated = await db
    .update(documents)
    .set(parsed.data)
    .where(and(eq(documents.id, id), eq(documents.coupleId, couple.id)))
    .returning({ id: documents.id })
  if (!updated[0]) return fail('Documento não encontrado.')

  revalidateDocuments()
  return ok('Documento atualizado.')
}

export async function deleteDocumentAction(
  prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const { couple } = await requireCoupleAction()
  const id = field(formData, 'id')
  if (!id) return fail('Documento não encontrado.')

  const rows = await db
    .delete(documents)
    .where(and(eq(documents.id, id), eq(documents.coupleId, couple.id)))
    .returning({ filePath: documents.filePath })
  if (!rows[0]) return fail('Documento não encontrado.')

  await deleteBlobFile(rows[0].filePath)
  revalidateDocuments()
  return ok('Documento removido do cofre.')
}
