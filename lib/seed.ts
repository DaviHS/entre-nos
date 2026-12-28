import 'server-only'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import {
  albums,
  challenges,
  diaryEntries,
  dreams,
  events,
  financeCategories,
  goalContributions,
  guests,
  houseItems,
  letters,
  loveNotes,
  memories,
  questionAnswers,
  savingsGoals,
  specialDates,
  transactions,
  vendorPayments,
  vendors,
  weddingTasks,
} from '@/lib/db/schema'
import {
  CHALLENGE_IDEAS,
  DAILY_QUESTIONS,
  DEFAULT_ALBUMS,
  EXPENSE_CATEGORIES,
  GOAL_COLORS,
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

function addDays(d: Date, n: number) {
  const c = new Date(d)
  c.setDate(c.getDate() + n)
  return c
}

function addMonths(d: Date, n: number) {
  const c = new Date(d.getFullYear(), d.getMonth() + n, 1)
  return c
}

function startOfWeek(d: Date) {
  const c = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  c.setDate(c.getDate() - c.getDay())
  return c
}

function vary(base: number, m: number, i: number) {
  return Math.round(base * (1 + ((((m * 7 + i * 13) % 5) - 2) * 0.05)))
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

/** Dados de exemplo completos (perfil Davi & Glenda). */
export async function seedDemoData(coupleId: string, exec?: Executor) {
  const d = exec ?? db
  const now = new Date()
  const today = iso(now)

  const cats = await d.select().from(financeCategories)
  const catId = (name: string, kind: 'income' | 'expense') =>
    cats.find((c) => c.coupleId === coupleId && c.name === name && c.kind === kind)?.id ?? null

  // --- Lançamentos dos últimos 6 meses --------------------------------
  const templates: {
    day: number
    description: string
    base: number
    kind: 'income' | 'expense'
    category: string
    split?: 'shared' | 'individual'
    slot?: 'a' | 'b' | 'both'
    recurring?: boolean
    recurrence?: string
  }[] = [
    { day: 5, description: 'Salário do Davi', base: 6200, kind: 'income', category: 'Salário', slot: 'a', recurring: true, recurrence: 'monthly' },
    { day: 5, description: 'Salário da Glenda', base: 4800, kind: 'income', category: 'Salário', slot: 'b', recurring: true, recurrence: 'monthly' },
    { day: 10, description: 'Aluguel', base: 1850, kind: 'expense', category: 'Moradia', recurring: true, recurrence: 'monthly' },
    { day: 12, description: 'Condomínio', base: 620, kind: 'expense', category: 'Moradia', recurring: true, recurrence: 'monthly' },
    { day: 8, description: 'Supermercado', base: 760, kind: 'expense', category: 'Alimentação' },
    { day: 22, description: 'Supermercado do mês', base: 540, kind: 'expense', category: 'Alimentação' },
    { day: 15, description: 'Energia elétrica', base: 195, kind: 'expense', category: 'Contas', recurring: true, recurrence: 'monthly' },
    { day: 6, description: 'Internet', base: 120, kind: 'expense', category: 'Contas', recurring: true, recurrence: 'monthly' },
    { day: 18, description: 'Combustível', base: 320, kind: 'expense', category: 'Transporte' },
    { day: 20, description: 'Aplicativo de transporte', base: 140, kind: 'expense', category: 'Transporte' },
    { day: 14, description: 'Jantar a dois', base: 230, kind: 'expense', category: 'Lazer', split: 'shared' },
    { day: 9, description: 'Cinema e pipoca', base: 110, kind: 'expense', category: 'Lazer', split: 'individual', slot: 'a' },
    { day: 19, description: 'Farmácia', base: 135, kind: 'expense', category: 'Saúde' },
    { day: 3, description: 'Academia', base: 175, kind: 'expense', category: 'Saúde', split: 'individual', slot: 'b', recurring: true, recurrence: 'monthly' },
    { day: 25, description: 'Compras online', base: 265, kind: 'expense', category: 'Compras' },
    { day: 21, description: 'Salão e estética', base: 160, kind: 'expense', category: 'Compras', split: 'individual', slot: 'b' },
    { day: 20, description: 'Parcela do espaço da festa', base: 980, kind: 'expense', category: 'Casamento', recurring: true, recurrence: 'monthly' },
  ]

  const txRows: (typeof transactions.$inferInsert)[] = []
  for (let monthsAgo = 6; monthsAgo >= 0; monthsAgo--) {
    const ref = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1)
    templates.forEach((t, i) => {
      const day = Math.min(t.day, new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate())
      const date = new Date(ref.getFullYear(), ref.getMonth(), day)
      if (monthsAgo === 6 && day < 15) return // primeiro mês entra parcial
      const dateStr = iso(date)
      const isFuture = dateStr > today
      txRows.push({
        coupleId,
        slot: t.slot ?? 'both',
        kind: t.kind,
        description: t.description,
        amount: vary(t.base, monthsAgo, i),
        categoryId: catId(t.category, t.kind),
        split: t.split ?? 'shared',
        date: dateStr,
        status: isFuture ? 'pending' : 'paid',
        recurring: t.recurring ?? false,
        recurrence: t.recurrence ?? null,
      })
    })
    // Entrada extra eventual
    if (monthsAgo % 2 === 0) {
      txRows.push({
        coupleId,
        slot: monthsAgo % 4 === 0 ? 'a' : 'b',
        kind: 'income',
        description: 'Projeto freelance',
        amount: vary(1250, monthsAgo, 3),
        categoryId: catId('Freelance', 'income'),
        split: 'individual',
        date: iso(new Date(ref.getFullYear(), ref.getMonth(), 24)),
        status: 'paid',
      })
    }
  }
  await d.insert(transactions).values(txRows)

  // --- Caixinhas --------------------------------------------------------
  const goals = await db
    .insert(savingsGoals)
    .values([
      {
        coupleId,
        name: 'Nosso casamento',
        description: 'Festa, lua de mel e os primeiros passos da nossa vida juntos.',
        targetAmount: 45000,
        targetDate: iso(new Date(now.getFullYear() + 1, 10, 14)),
        color: GOAL_COLORS[0],
      },
      {
        coupleId,
        name: 'Lua de mel',
        description: 'Uma praia tranquila, café da manhã demorado e nenhuma pressa.',
        targetAmount: 12000,
        targetDate: iso(new Date(now.getFullYear() + 1, 11, 1)),
        color: GOAL_COLORS[2],
      },
      {
        coupleId,
        name: 'Reserva de emergência',
        description: 'Tranquilidade para imprevistos.',
        targetAmount: 15000,
        color: GOAL_COLORS[5],
      },
      {
        coupleId,
        name: 'Nossa casa',
        description: 'Móveis, decoração e aquele cantinho de leitura.',
        targetAmount: 8000,
        color: GOAL_COLORS[4],
      },
    ])
    .returning()

  const contribs: (typeof goalContributions.$inferInsert)[] = []
  goals.forEach((goal, gi) => {
    const deposits: number[] = gi === 0 ? [3500, 3000, 4200, 2800, 5000] : gi === 1 ? [1200, 1000, 2000] : gi === 2 ? [2500, 2500, 4100] : [900, 1250, 1000]
    deposits.forEach((amount, di) => {
      contribs.push({
        coupleId,
        goalId: goal.id,
        slot: gi === 1 && di === 1 ? 'b' : di % 2 === 0 ? 'a' : 'both',
        amount,
        kind: 'deposit',
        note: di === 0 ? 'Primeiro depósito' : gi === 0 && di === 3 ? 'Bônus do trabalho' : null,
        date: iso(new Date(now.getFullYear(), now.getMonth() - deposits.length + di + 1, 6 + (di % 3) * 7)),
      })
    })
    if (gi === 3) {
      contribs.push({
        coupleId,
        goalId: goal.id,
        slot: 'both',
        amount: 450,
        kind: 'withdrawal',
        note: 'Luminária da sala',
        date: iso(addDays(now, -12)),
      })
    }
  })
  await d.insert(goalContributions).values(contribs)

  // --- Datas especiais -------------------------------------------------
  await d.insert(specialDates).values([
    { coupleId, title: 'Nosso noivado', date: iso(new Date(now.getFullYear() - 1, 0, 18)), recurring: true, kind: 'noivado' },
    { coupleId, title: 'Aniversário do Davi', date: iso(new Date(1996, 2, 12)), recurring: true, kind: 'aniversario' },
    { coupleId, title: 'Aniversário da Glenda', date: iso(new Date(1997, 8, 4)), recurring: true, kind: 'aniversario' },
  ])

  // --- Agenda ----------------------------------------------------------
  const wall = (d: Date, hour = 9, minute = 0) => {
    const c = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour, minute, 0)
    const p = (n: number) => String(n).padStart(2, '0')
    return `${c.getFullYear()}-${p(c.getMonth() + 1)}-${p(c.getDate())} ${p(c.getHours())}:${p(c.getMinutes())}:00`
  }
  await d.insert(events).values([
    {
      coupleId,
      title: 'Jantar de degustação do buffet',
      location: 'Espaço Villa Jardim',
      startAt: wall(addDays(now, 3), 19, 30),
      endAt: wall(addDays(now, 3), 22, 0),
      category: 'casamento',
      ownerSlot: 'shared',
      description: 'Levar as dúvidas sobre o cardápio.',
      reminderMinutes: 1440,
    },
    {
      coupleId,
      title: 'Reunião de planejamento do mês',
      location: 'Casa',
      startAt: wall(addDays(now, 6), 20, 0),
      category: 'financeiro',
      ownerSlot: 'shared',
      description: 'Revisar o orçamento e as caixinhas.',
    },
    {
      coupleId,
      title: 'Aula de dança para o casamento',
      location: 'Studio Passo Leve',
      startAt: wall(addDays(now, 9), 18, 30),
      category: 'pessoal',
      ownerSlot: 'b',
    },
    {
      coupleId,
      title: 'Prova do vestido',
      location: 'Ateliê Nuvem',
      startAt: wall(addDays(now, 12), 15, 0),
      category: 'pessoal',
      ownerSlot: 'b',
    },
    {
      coupleId,
      title: 'Fim de semana na serra',
      location: 'Campos do Jordão',
      startAt: wall(addDays(now, 20), 8, 0),
      endAt: wall(addDays(now, 22), 18, 0),
      allDay: true,
      category: 'viagens',
      ownerSlot: 'shared',
      description: 'Nosso primeiro descanso depois do início dos preparativos.',
    },
    {
      coupleId,
      title: 'Visita ao apartamento novo',
      location: 'Imobiliária Centro',
      startAt: wall(addDays(now, 15), 11, 0),
      category: 'casal',
      ownerSlot: 'shared',
    },
  ])

  // --- Casamento -------------------------------------------------------
  const tasks = await d.select().from(weddingTasks)
  const coupleTasks = tasks.filter((t) => t.coupleId === coupleId)
  const doneTitles = ['Definir orçamento', 'Escolher local', 'Lista de convidados', 'Fotografia', 'Vestido e traje']
  await Promise.all(
    coupleTasks
      .filter((t) => doneTitles.includes(t.title))
      .map((t) =>
        d
          .update(weddingTasks)
          .set({ done: true, doneAt: new Date() })
          .where(eq(weddingTasks.id, t.id)),
      ),
  )

  await d.insert(guests).values([
    { coupleId, name: 'Mariana Alves', phone: '(11) 98888-1010', groupName: 'Família da noiva', status: 'confirmado', companions: 1 },
    { coupleId, name: 'Rafael e Camila', phone: '(11) 97777-2020', groupName: 'Amigos do casal', status: 'confirmado', companions: 0 },
    { coupleId, name: 'Tio Roberto', phone: '(11) 96666-3030', groupName: 'Família do noivo', status: 'pendente', companions: 1 },
    { coupleId, name: 'Beatriz Nogueira', phone: '(11) 95555-4040', groupName: 'Trabalho', status: 'pendente', companions: 0 },
    { coupleId, name: 'Lucas e Júlia', groupName: 'Amigos do casal', status: 'pendente', companions: 0 },
    { coupleId, name: 'Vó Cecília', groupName: 'Família da noiva', status: 'confirmado', companions: 0 },
    { coupleId, name: 'Pedro Henrique', groupName: 'Trabalho', status: 'recusado', companions: 0 },
    { coupleId, name: 'Padrinho André', groupName: 'Padrinhos', status: 'confirmado', companions: 1 },
  ])

  const vendorRows = await db
    .insert(vendors)
    .values([
      { coupleId, name: 'Villa Jardim', category: 'Espaço', contact: 'contato@villajardim.com.br', budgetAmount: 12000, contractAmount: 14500, notes: 'Inclui mobiliário rústico.' },
      { coupleId, name: 'Sabor & Afeto', category: 'Buffet', contact: '(11) 94444-1212', budgetAmount: 9000, contractAmount: 8600, notes: 'Degustação no próximo fim de semana.' },
      { coupleId, name: 'Luz de Outono', category: 'Fotografia', contact: 'oi@luzdeoutono.com', budgetAmount: 4500, contractAmount: 4500 },
      { coupleId, name: 'Flor do Peito', category: 'Decoração', contact: '(11) 93333-2323', budgetAmount: 3800, contractAmount: 4200 },
      { coupleId, name: 'Banda Meia-Noite', category: 'Música', contact: 'agenda@meianoite.com', budgetAmount: 3200, contractAmount: 3000 },
    ])
    .returning()

  const payments: (typeof vendorPayments.$inferInsert)[] = []
  vendorRows.forEach((v, i) => {
    const total = v.contractAmount ?? 0
    payments.push({
      coupleId,
      vendorId: v.id,
      amount: Math.round(total * 0.3),
      date: iso(new Date(now.getFullYear(), now.getMonth() - 3, 10)),
      description: 'Sinal (30%)',
    })
    if (i < 2 || i === 4) {
      payments.push({
        coupleId,
        vendorId: v.id,
        amount: Math.round(total * 0.3),
        date: iso(new Date(now.getFullYear(), now.getMonth() - 1, 15)),
        description: 'Parcela do contrato',
      })
    }
  })
  await d.insert(vendorPayments).values(payments)

  // --- Nossa casa ------------------------------------------------------
  await d.insert(houseItems).values([
    { coupleId, room: 'Sala', category: 'Móveis', name: 'Sofá de três lugares', estimatedPrice: 3200, status: 'comprar', ownerSlot: 'both', notes: 'Preferência por tecido cinza ou cru.', link: 'https://exemplo.com/sofa' },
    { coupleId, room: 'Sala', category: 'Compras', name: 'Luminária de piso', estimatedPrice: 480, paidPrice: 449, status: 'comprado', ownerSlot: 'b' },
    { coupleId, room: 'Sala', category: 'Móveis', name: 'Rack com painel ripado', estimatedPrice: 1600, status: 'ideia', ownerSlot: 'a' },
    { coupleId, room: 'Quarto', category: 'Móveis', name: 'Cama box queen', estimatedPrice: 2900, status: 'comprar', ownerSlot: 'both' },
    { coupleId, room: 'Quarto', category: 'Enxoval', name: 'Jogo de cama 200 fios', estimatedPrice: 320, paidPrice: 289, status: 'comprado', ownerSlot: 'b' },
    { coupleId, room: 'Cozinha', category: 'Eletrodomésticos', name: 'Geladeira frost free', estimatedPrice: 4100, status: 'comprar', ownerSlot: 'both' },
    { coupleId, room: 'Cozinha', category: 'Eletrodomésticos', name: 'Air fryer', estimatedPrice: 550, paidPrice: 499, status: 'comprado', ownerSlot: 'a' },
    { coupleId, room: 'Cozinha', category: 'Utensílios', name: 'Jogo de panelas antiaderente', estimatedPrice: 690, status: 'ideia', ownerSlot: 'b' },
    { coupleId, room: 'Banheiro', category: 'Compras', name: 'Espelho com iluminação', estimatedPrice: 420, status: 'ideia', ownerSlot: 'both' },
    { coupleId, room: 'Lavanderia', category: 'Eletrodomésticos', name: 'Máquina de lavar 12kg', estimatedPrice: 2700, status: 'comprar', ownerSlot: 'both' },
    { coupleId, room: 'Área externa', category: 'Móveis', name: 'Mesa e cadeiras de varanda', estimatedPrice: 1450, status: 'ideia', ownerSlot: 'a' },
  ])

  // --- Sonhos ----------------------------------------------------------
  await d.insert(dreams).values([
    { coupleId, title: 'Ver o pôr do sol em Santorini', description: 'Uma viagem de Lua de mel sem pressa.', category: 'lugar', priority: 'alta', status: 'planejando', targetDate: iso(new Date(now.getFullYear() + 2, 5, 1)) },
    { coupleId, title: 'Conhecer a Chapada Diamantina', description: 'Trilhas, cachoeiras e céu estrelado.', category: 'viagem', priority: 'media', status: 'sonhando' },
    { coupleId, title: 'Aprender a fazer pão de fermentação natural', description: 'Domingos de manhã com cheirinho de pão.', category: 'experiencia', priority: 'baixa', status: 'planejando' },
    { coupleId, title: 'Montar nossa biblioteca', description: 'Uma estante cheia de livros que amamos.', category: 'objeto', priority: 'media', status: 'sonhando' },
    { coupleId, title: 'Ter um cantinho de leitura em casa', description: 'Poltrona, manta e luz quentinha.', category: 'projeto', priority: 'alta', status: 'planejando' },
    { coupleId, title: 'Corrida de 5 km juntos', description: 'Treinar três vezes por semana.', category: 'meta', priority: 'media', status: 'sonhando' },
  ])

  // --- Nosso cantinho --------------------------------------------------
  await d.insert(letters).values([
    {
      coupleId,
      authorSlot: 'a',
      recipientSlot: 'b',
      title: 'Para o nosso primeiro ano',
      content:
        'Glenda, lembrar de você me faz sorrir antes mesmo de abrir os olhos. Obrigado por escolher construir tudo isso comigo. Que a gente nunca perca o costume de se admirar.',
      createdAt: new Date(now.getFullYear(), now.getMonth() - 2, 14),
      readAt: new Date(now.getFullYear(), now.getMonth() - 2, 14),
    },
    {
      coupleId,
      authorSlot: 'b',
      recipientSlot: 'a',
      title: 'Sobre dias comuns',
      content:
        'Davi, amo a nossa vida comum: o café de sábado, a playlist na cozinha, o jeito que você me chama antes de dormir. É aqui que eu quero estar.',
      createdAt: addDays(now, -5),
    },
  ])

  await d.insert(diaryEntries).values([
    { coupleId, authorSlot: 'a', content: 'Reservamos o espaço da festa hoje. Foi tudo tão simples e alegre quanto a gente imaginou.', mood: 'realizado', date: iso(addDays(now, -18)) },
    { coupleId, authorSlot: 'b', content: 'Domingo de chuva, filme antigo e pipoca. Nada aconteceu e foi tudo.', mood: 'grato', date: iso(addDays(now, -9)) },
    { coupleId, authorSlot: 'a', content: 'Conversamos sobre o orçamento e ficou tudo mais leve. Time bom de par.', mood: 'gratidão', date: iso(addDays(now, -2)) },
  ])

  const questionIndex = Math.floor(
    (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000) % DAILY_QUESTIONS.length,
  )
  await d.insert(questionAnswers).values([
    {
      coupleId,
      question: DAILY_QUESTIONS[questionIndex],
      answer: 'Tem algo no teu jeito de olhar que continua me deixando sem chão.',
      authorSlot: 'a',
      date: today,
      createdAt: addDays(now, -1),
    },
  ])

  const weekStart = startOfWeek(now)
  await d.insert(challenges).values([
    { coupleId, ...CHALLENGE_IDEAS[0], weekStart: iso(weekStart), doneA: true },
    { coupleId, ...CHALLENGE_IDEAS[3], weekStart: iso(addDays(weekStart, -7)), doneA: true, doneB: true },
    { coupleId, ...CHALLENGE_IDEAS[5], weekStart: iso(addDays(weekStart, -14)), doneA: true, doneB: true },
  ])

  await d.insert(loveNotes).values([
    { coupleId, aboutSlot: 'b', content: 'Do sorriso que chega primeiro que o bom dia.', authorSlot: 'a' },
    { coupleId, aboutSlot: 'b', content: 'Do jeito que cuida de quem ama.', authorSlot: 'a' },
    { coupleId, aboutSlot: 'b', content: 'Das tuas mãos geladas e do teu coração quente.', authorSlot: 'a' },
    { coupleId, aboutSlot: 'a', content: 'De como você me faz rir até nos dias difíceis.', authorSlot: 'b' },
    { coupleId, aboutSlot: 'a', content: 'Do teu cuidado com os detalhes.', authorSlot: 'b' },
    { coupleId, aboutSlot: 'a', content: 'Da tua paciência e do teu abraço.', authorSlot: 'b' },
  ])

  // --- Memórias (imagens de exemplo em /public/seed) ---------------------
  const albumRows = await d.select().from(albums)
  const albumId = (name: string) => albumRows.find((a) => a.coupleId === coupleId && a.name === name)?.id ?? null
  const lastYear = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate())

  await d.insert(memories).values([
    { coupleId, albumId: albumId('Nosso começo'), title: 'Café da manhã de sábado', caption: 'O primeiro de muitos sábados sem pressa.', mediaPath: '/seed/memoria-cafe.jpg', date: iso(new Date(now.getFullYear() - 3, 5, 10)), location: 'Casa', favorite: true },
    { coupleId, albumId: albumId('Nossos passeios'), title: 'Piquenique no parque', caption: 'Canga, frutas e boa conversa.', mediaPath: '/seed/memoria-passeio.jpg', date: iso(addDays(now, -140)), location: 'Parque Ibirapuera' },
    { coupleId, albumId: albumId('Viagens'), title: 'Pôr do sol na praia', caption: 'Ficamos até escurecer, sem falar nada.', mediaPath: '/seed/memoria-viagem.jpg', date: iso(new Date(now.getFullYear() - 1, 0, 15)), location: 'Búzios', favorite: true },
    { coupleId, albumId: albumId('Nosso noivado'), title: 'O pedido', caption: 'Ela disse sim antes do fim da pergunta.', mediaPath: '/seed/memoria-noivado.jpg', date: iso(new Date(now.getFullYear() - 1, 0, 18)), location: 'Jardim Botânico', favorite: true },
    { coupleId, albumId: albumId('Nossa família'), title: 'Nosso primeiro apê', caption: 'Colchão no chão e a maior alegria do mundo.', mediaPath: '/seed/memoria-casa.jpg', date: iso(new Date(now.getFullYear() - 1, 10, 1)), location: 'Nosso apartamento' },
    { coupleId, albumId: albumId('Momentos especiais'), title: 'Jantar de fim de ano', caption: 'A mesa bonita que a gente montou com tanto carinho.', mediaPath: '/seed/memoria-mesa.jpg', date: iso(lastYear), location: 'Casa', favorite: false },
  ])
}
