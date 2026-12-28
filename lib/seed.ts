import 'server-only'
import { db } from '@/lib/db'
import { albums, financeCategories, specialDates, weddingTasks } from '@/lib/db/schema'
import {
  DEFAULT_ALBUMS,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  WEDDING_TASK_DEFAULTS,
} from '@/lib/constants'

export function generateInviteCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
}

function iso(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function addMonths(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth() + n, 1)
}

/** Aceita tanto o db quanto uma transação aberta. */
type Executor = Pick<typeof db, 'select' | 'insert' | 'update' | 'delete'>

/** Categorias, álbuns, checklist e datas base — todo casal novo recebe. */
export async function seedCoupleDefaults(
  coupleId: string,
  couple: { partnerA: string; partnerB: string; startDate: string; weddingDate?: string | null },
  exec?: Executor,
) {
  const d = exec ?? db
  await d.insert(financeCategories).values([
    ...EXPENSE_CATEGORIES.map((c) => ({
      coupleId,
      name: c.name,
      kind: 'expense',
      color: c.color,
    })),
    ...INCOME_CATEGORIES.map((c) => ({
      coupleId,
      name: c.name,
      kind: 'income',
      color: c.color,
    })),
  ])

  await d.insert(albums).values(DEFAULT_ALBUMS.map((a) => ({ coupleId, ...a })))

  await d.insert(weddingTasks).values(
    WEDDING_TASK_DEFAULTS.map((t, index) => ({
      coupleId,
      title: t.title,
      category: t.category,
      done: false,
      dueDate: iso(addMonths(new Date(), Math.min(index * 1, 10))),
    })),
  )

  const dates = [
    { coupleId, title: 'Nosso início', date: couple.startDate, recurring: true, kind: 'namoro' },
  ]
  if (couple.weddingDate) {
    dates.push({
      coupleId,
      title: 'Nosso casamento',
      date: couple.weddingDate,
      recurring: true,
      kind: 'casamento',
    })
  }
  await d.insert(specialDates).values(dates)
}
