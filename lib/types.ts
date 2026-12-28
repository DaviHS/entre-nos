export type ActionResult = {
  ok: boolean
  error?: string
  message?: string
}

export const ok = (message?: string): ActionResult => ({ ok: true, message })
export const fail = (error: string): ActionResult => ({ ok: false, error })

/** Lê string de FormData com trim; retorna null se vazia. */
export function field(formData: FormData, name: string): string {
  const value = formData.get(name)
  return typeof value === 'string' ? value.trim() : ''
}

export function optional(formData: FormData, name: string): string | null {
  const value = field(formData, name)
  return value.length > 0 ? value : null
}

export function money(formData: FormData, name: string): number | null {
  const raw = field(formData, name)
  if (!raw) return null
  // Aceita "1.234,56" (pt-BR) e "1234.56" (input numérico).
  const normalized = raw.includes(',') ? raw.replace(/\./g, '').replace(',', '.') : raw.replace(/,/g, '')
  const n = Number(normalized)
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null
}
