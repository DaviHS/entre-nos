const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

export function brl(value: number | string | null | undefined) {
  const n = typeof value === 'string' ? Number(value) : (value ?? 0)
  return brlFormatter.format(Number.isFinite(n) ? n : 0)
}

/** 'YYYY-MM-DD' → 'DD/MM/AAAA' sem sofrer deslocamento de fuso. */
export function formatDate(value: string | Date | null | undefined) {
  if (!value) return ''
  if (typeof value === 'string') {
    const [y, m, d] = value.slice(0, 10).split('-')
    if (!y || !m || !d) return value
    return `${d}/${m}/${y}`
  }
  return new Intl.DateTimeFormat('pt-BR').format(value)
}

const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

/** 'YYYY-MM-DD' (ou Date) → '20 de maio de 2023' */
export function formatDateLong(value: string | Date | null | undefined) {
  if (!value) return ''
  const str =
    value instanceof Date
      ? `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
      : value
  const [y, m, d] = str.slice(0, 10).split('-')
  if (!y || !m || !d) return typeof value === 'string' ? value : ''
  return `${Number(d)} de ${MONTHS[Number(m) - 1]} de ${y}`
}

/** Interpreta "YYYY-MM-DD HH:MM:SS" como horário local (sem deslocar fuso). */
export function parseWall(value: string | Date) {
  if (value instanceof Date) return value
  return new Date(value.includes('T') ? value : value.replace(' ', 'T'))
}

export function wallString(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:00`
}

export function formatDateTime(value: Date | string) {
  const date = parseWall(value)
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function formatTime(value: Date | string) {
  const date = parseWall(value)
  return new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(date)
}

export function todayISO() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function monthLabel(ym: string) {
  const [y, m] = ym.split('-')
  return `${MONTHS[Number(m) - 1]?.slice(0, 3) ?? m}/${y?.slice(2)}`
}

/** Tempo juntos em anos, meses e dias (aniversário "de calendário"). */
export function relationshipDuration(startDate: string, now: Date = new Date()) {
  const [sy, sm, sd] = startDate.slice(0, 10).split('-').map(Number)
  const start = new Date(sy, sm - 1, sd)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  let years = today.getFullYear() - start.getFullYear()
  let months = today.getMonth() - start.getMonth()
  let days = today.getDate() - start.getDate()

  if (days < 0) {
    months -= 1
    const prevMonth = new Date(today.getFullYear(), today.getMonth(), 0)
    days += prevMonth.getDate()
  }
  if (months < 0) {
    years -= 1
    months += 12
  }

  const totalDays = Math.max(
    0,
    Math.floor((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)),
  )

  return { years: Math.max(0, years), months: Math.max(0, months), days, totalDays }
}

/** Próxima ocorrência de uma data (anual ou única) a partir de hoje. */
export function nextOccurrence(dateStr: string, recurring = true, now: Date = new Date()) {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  let next = new Date(y, m - 1, d)
  if (!recurring) return { date: next, daysUntil: Math.ceil((next.getTime() - today.getTime()) / 86400000) }

  next = new Date(today.getFullYear(), m - 1, d)
  if (next < today) next = new Date(today.getFullYear() + 1, m - 1, d)
  const daysUntil = Math.round((next.getTime() - today.getTime()) / 86400000)
  return { date: next, daysUntil }
}

export function daysUntilLabel(days: number) {
  if (days === 0) return 'Hoje'
  if (days === 1) return 'Amanhã'
  return `Em ${days} dias`
}
