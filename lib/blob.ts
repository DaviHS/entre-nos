import 'server-only'
import { put, del } from '@vercel/blob'

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024 // limite de corpo das Functions da Vercel

const IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
}

const VIDEO_TYPES: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
}

const DOCUMENT_TYPES: Record<string, string> = {
  'application/pdf': 'pdf',
  ...IMAGE_TYPES,
}

export type UploadKind = 'image' | 'media' | 'document'

export type UploadResult =
  | { ok: true; pathname: string; contentType: string; size: number }
  | { ok: false; error: string }

function extensionFor(kind: UploadKind, contentType: string) {
  if (kind === 'image') return IMAGE_TYPES[contentType]
  if (kind === 'media') return IMAGE_TYPES[contentType] ?? VIDEO_TYPES[contentType]
  return DOCUMENT_TYPES[contentType]
}

/** Valida e envia um arquivo para o namespace do casal no Blob privado. */
export async function uploadCoupleFile(
  coupleId: string,
  file: FormDataEntryValue | null,
  kind: UploadKind,
): Promise<UploadResult> {
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: 'Escolha um arquivo válido.' }
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, error: 'Arquivo maior que 4 MB. Escolha um arquivo menor.' }
  }
  const ext = extensionFor(kind, file.type)
  if (!ext) {
    return {
      ok: false,
      error:
        kind === 'image'
          ? 'Use uma imagem JPG, PNG, WebP, GIF ou AVIF.'
          : kind === 'media'
            ? 'Use uma imagem ou vídeo MP4, WebM ou MOV.'
            : 'Use um PDF ou imagem.',
    }
  }
  const pathname = `couples/${coupleId}/${crypto.randomUUID()}.${ext}`
  // O store provisionado é público; arquivos só são entregues pelo /api/file,
  // que exige sessão e vínculo com o casal dono do prefixo.
  const blob = await put(pathname, file, {
    access: 'public',
    contentType: file.type,
    addRandomSuffix: false,
    allowOverwrite: false,
  })
  return { ok: true, pathname: blob.pathname, contentType: file.type, size: file.size }
}

export async function deleteBlobFile(pathname: string | null | undefined) {
  if (!pathname || pathname.startsWith('/')) return
  try {
    await del(pathname)
  } catch {
    // Arquivo já removido ou inexistente — não bloqueia a exclusão do registro.
  }
}
