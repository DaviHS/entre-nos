/** URL de exibição de um arquivo salvo (Blob privado ou asset público). */
export function fileUrl(path: string | null | undefined, opts?: { download?: boolean }) {
  if (!path) return ''
  if (path.startsWith('/')) return path
  const base = `/api/file?pathname=${encodeURIComponent(path)}`
  return opts?.download ? `${base}&download=1` : base
}

export function isImagePath(path: string | null | undefined) {
  if (!path) return false
  return /\.(jpe?g|png|webp|gif|avif)$/i.test(path)
}

export function isVideoPath(path: string | null | undefined) {
  if (!path) return false
  return /\.(mp4|webm|mov|m4v)$/i.test(path)
}
