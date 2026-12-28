import {
  pgTable,
  text,
  timestamp,
  boolean,
  date,
  numeric,
  integer,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core'

// --- Better Auth required tables -------------------------------------------
// Column names are camelCase to match Better Auth's defaults. Do not rename.

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt'),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
})

// --- App tables (multi-tenant por casal) ------------------------------------

const id = () =>
  text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID())

const money = (name: string) =>
  numeric(name, { precision: 12, scale: 2, mode: 'number' })

export const couples = pgTable('couples', {
  id: id(),
  name: text('name').notNull().default('Entre Nós'),
  partnerA: text('partner_a').notNull(),
  partnerB: text('partner_b').notNull(),
  startDate: date('start_date', { mode: 'string' }).notNull(),
  weddingDate: date('wedding_date', { mode: 'string' }),
  weddingBudget: money('wedding_budget'),
  coverPath: text('cover_path'),
  inviteCode: text('invite_code').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const coupleMembers = pgTable(
  'couple_members',
  {
    id: id(),
    coupleId: text('couple_id').notNull(),
    userId: text('user_id').notNull(),
    slot: text('slot').notNull(), // 'a' | 'b'
    role: text('role').notNull().default('partner'), // 'owner' | 'partner'
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('couple_members_user_idx').on(t.userId),
    index('couple_members_couple_idx').on(t.coupleId),
  ],
)

export const financeCategories = pgTable('finance_categories', {
  id: id(),
  coupleId: text('couple_id').notNull(),
  name: text('name').notNull(),
  kind: text('kind').notNull(), // 'income' | 'expense'
  color: text('color'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const transactions = pgTable(
  'transactions',
  {
    id: id(),
    coupleId: text('couple_id').notNull(),
    slot: text('slot').notNull().default('both'), // 'a' | 'b' | 'both'
    kind: text('kind').notNull(), // 'income' | 'expense'
    description: text('description').notNull(),
    amount: money('amount').notNull(),
    categoryId: text('category_id'),
    split: text('split').notNull().default('shared'), // 'shared' | 'individual'
    date: date('date', { mode: 'string' }).notNull(),
    status: text('status').notNull().default('paid'), // 'paid' | 'pending'
    recurring: boolean('recurring').notNull().default(false),
    recurrence: text('recurrence'), // 'monthly' | 'weekly' | 'yearly'
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('transactions_couple_date_idx').on(t.coupleId, t.date)],
)

export const savingsGoals = pgTable('savings_goals', {
  id: id(),
  coupleId: text('couple_id').notNull(),
  name: text('name').notNull(),
  description: text('description'),
  targetAmount: money('target_amount').notNull(),
  targetDate: date('target_date', { mode: 'string' }),
  color: text('color').notNull().default('#B77C74'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const goalContributions = pgTable(
  'goal_contributions',
  {
    id: id(),
    coupleId: text('couple_id').notNull(),
    goalId: text('goal_id').notNull(),
    slot: text('slot').notNull().default('both'),
    amount: money('amount').notNull(),
    kind: text('kind').notNull(), // 'deposit' | 'withdrawal' | 'transfer_in' | 'transfer_out'
    note: text('note'),
    date: date('date', { mode: 'string' }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('goal_contributions_goal_idx').on(t.goalId)],
)

export const albums = pgTable('albums', {
  id: id(),
  coupleId: text('couple_id').notNull(),
  name: text('name').notNull(),
  description: text('description'),
  category: text('category'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const memories = pgTable(
  'memories',
  {
    id: id(),
    coupleId: text('couple_id').notNull(),
    albumId: text('album_id'),
    title: text('title'),
    caption: text('caption'),
    mediaPath: text('media_path').notNull(),
    mediaType: text('media_type').notNull().default('image'), // 'image' | 'video'
    date: date('date', { mode: 'string' }),
    location: text('location'),
    favorite: boolean('favorite').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('memories_couple_idx').on(t.coupleId)],
)

export const events = pgTable(
  'events',
  {
    id: id(),
    coupleId: text('couple_id').notNull(),
    title: text('title').notNull(),
    description: text('description'),
    location: text('location'),
    // Horário de parede (sem fuso): a agenda do casal vive no horário local de vocês.
    startAt: timestamp('start_at', { mode: 'string' }).notNull(),
    endAt: timestamp('end_at', { mode: 'string' }),
    allDay: boolean('all_day').notNull().default(false),
    category: text('category').notNull().default('casal'),
    ownerSlot: text('owner_slot').notNull().default('shared'), // 'a' | 'b' | 'shared'
    reminderMinutes: integer('reminder_minutes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('events_couple_start_idx').on(t.coupleId, t.startAt)],
)

export const weddingTasks = pgTable('wedding_tasks', {
  id: id(),
  coupleId: text('couple_id').notNull(),
  title: text('title').notNull(),
  category: text('category').notNull().default('geral'),
  dueDate: date('due_date', { mode: 'string' }),
  done: boolean('done').notNull().default(false),
  doneAt: timestamp('done_at', { withTimezone: true }),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const guests = pgTable('guests', {
  id: id(),
  coupleId: text('couple_id').notNull(),
  name: text('name').notNull(),
  phone: text('phone'),
  groupName: text('group_name'),
  status: text('status').notNull().default('pendente'), // 'pendente' | 'confirmado' | 'recusado'
  companions: integer('companions').notNull().default(0),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const vendors = pgTable('vendors', {
  id: id(),
  coupleId: text('couple_id').notNull(),
  name: text('name').notNull(),
  category: text('category').notNull().default('outros'),
  contact: text('contact'),
  budgetAmount: money('budget_amount'),
  contractAmount: money('contract_amount'),
  contractPath: text('contract_path'),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const vendorPayments = pgTable('vendor_payments', {
  id: id(),
  coupleId: text('couple_id').notNull(),
  vendorId: text('vendor_id').notNull(),
  amount: money('amount').notNull(),
  date: date('date', { mode: 'string' }).notNull(),
  description: text('description'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const houseItems = pgTable('house_items', {
  id: id(),
  coupleId: text('couple_id').notNull(),
  room: text('room').notNull(),
  category: text('category').notNull(),
  name: text('name').notNull(),
  estimatedPrice: money('estimated_price'),
  paidPrice: money('paid_price'),
  status: text('status').notNull().default('ideia'), // 'ideia' | 'comprar' | 'comprado'
  ownerSlot: text('owner_slot'),
  imagePath: text('image_path'),
  link: text('link'),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const dreams = pgTable('dreams', {
  id: id(),
  coupleId: text('couple_id').notNull(),
  title: text('title').notNull(),
  description: text('description'),
  category: text('category').notNull().default('experiencia'),
  priority: text('priority').notNull().default('media'), // 'alta' | 'media' | 'baixa'
  targetDate: date('target_date', { mode: 'string' }),
  status: text('status').notNull().default('sonhando'), // 'sonhando' | 'planejando' | 'realizado'
  imagePath: text('image_path'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const letters = pgTable('letters', {
  id: id(),
  coupleId: text('couple_id').notNull(),
  authorSlot: text('author_slot').notNull(), // 'a' | 'b'
  recipientSlot: text('recipient_slot').notNull(), // 'a' | 'b'
  title: text('title').notNull(),
  content: text('content').notNull(),
  readAt: timestamp('read_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const diaryEntries = pgTable('diary_entries', {
  id: id(),
  coupleId: text('couple_id').notNull(),
  authorSlot: text('author_slot').notNull(),
  content: text('content').notNull(),
  mood: text('mood'),
  date: date('date', { mode: 'string' }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const questionAnswers = pgTable('question_answers', {
  id: id(),
  coupleId: text('couple_id').notNull(),
  question: text('question').notNull(),
  answer: text('answer').notNull(),
  authorSlot: text('author_slot').notNull(),
  date: date('date', { mode: 'string' }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const challenges = pgTable('challenges', {
  id: id(),
  coupleId: text('couple_id').notNull(),
  title: text('title').notNull(),
  description: text('description'),
  weekStart: date('week_start', { mode: 'string' }).notNull(),
  doneA: boolean('done_a').notNull().default(false),
  doneB: boolean('done_b').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const loveNotes = pgTable('love_notes', {
  id: id(),
  coupleId: text('couple_id').notNull(),
  aboutSlot: text('about_slot').notNull(), // 'a' | 'b' — sobre quem é
  content: text('content').notNull(),
  authorSlot: text('author_slot').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const specialDates = pgTable('special_dates', {
  id: id(),
  coupleId: text('couple_id').notNull(),
  title: text('title').notNull(),
  date: date('date', { mode: 'string' }).notNull(),
  recurring: boolean('recurring').notNull().default(true),
  kind: text('kind').notNull().default('outro'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const documents = pgTable('documents', {
  id: id(),
  coupleId: text('couple_id').notNull(),
  name: text('name').notNull(),
  category: text('category').notNull().default('outros'),
  filePath: text('file_path').notNull(),
  fileType: text('file_type'),
  fileSize: integer('file_size'),
  notes: text('notes'),
  expiresAt: date('expires_at', { mode: 'string' }),
  uploadedSlot: text('uploaded_slot'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export type Couple = typeof couples.$inferSelect
export type CoupleMember = typeof coupleMembers.$inferSelect
export type Transaction = typeof transactions.$inferSelect
export type SavingsGoal = typeof savingsGoals.$inferSelect
export type GoalContribution = typeof goalContributions.$inferSelect
export type Album = typeof albums.$inferSelect
export type Memory = typeof memories.$inferSelect
export type CalendarEvent = typeof events.$inferSelect
export type WeddingTask = typeof weddingTasks.$inferSelect
export type Guest = typeof guests.$inferSelect
export type Vendor = typeof vendors.$inferSelect
export type VendorPayment = typeof vendorPayments.$inferSelect
export type HouseItem = typeof houseItems.$inferSelect
export type Dream = typeof dreams.$inferSelect
export type Letter = typeof letters.$inferSelect
export type DiaryEntry = typeof diaryEntries.$inferSelect
export type QuestionAnswer = typeof questionAnswers.$inferSelect
export type Challenge = typeof challenges.$inferSelect
export type LoveNote = typeof loveNotes.$inferSelect
export type SpecialDate = typeof specialDates.$inferSelect
export type DocumentRow = typeof documents.$inferSelect
export type FinanceCategory = typeof financeCategories.$inferSelect
