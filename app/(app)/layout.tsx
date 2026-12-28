import { requireCouple } from '@/lib/session'
import { AppShell } from '@/components/app-shell'

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { user, couple } = await requireCouple()
  return (
    <AppShell
      user={{ name: user.name, email: user.email }}
      couple={{
        name: couple.name,
        partnerA: couple.partnerA,
        partnerB: couple.partnerB,
        coverPath: couple.coverPath,
      }}
    >
      {children}
    </AppShell>
  )
}
