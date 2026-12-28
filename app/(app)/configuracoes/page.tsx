import { eq } from 'drizzle-orm'
import { HeartHandshake, Info, KeyRound, Settings2, UserRound } from 'lucide-react'
import { db } from '@/lib/db'
import { coupleMembers } from '@/lib/db/schema'
import { requireCouple } from '@/lib/session'
import { PageHeader } from '@/components/page-header'
import { InstallCard } from '@/components/pwa-install'
import { CoupleForm, InviteCard, ProfileForm, SignOutButton } from '@/components/settings/settings-forms'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

export const metadata = { title: 'Configurações · Entre Nós' }

export default async function SettingsPage() {
  const { couple, user, member } = await requireCouple()

  const memberRows = await db
    .select({ slot: coupleMembers.slot })
    .from(coupleMembers)
    .where(eq(coupleMembers.coupleId, couple.id))

  const partnerJoined = memberRows.some((m) => m.slot === 'b')

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Nosso espaço"
        title="Configurações"
        description="Ajustem os nomes, as datas do casal e o acesso do parceiro a este espaço."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="rounded-3xl border-border/80">
          <CardHeader>
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <UserRound className="size-5" aria-hidden="true" />
              </span>
              <div>
                <CardTitle className="font-display text-xl">Meu perfil</CardTitle>
                <CardDescription>Como você aparece para seu par.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ProfileForm name={user.name} email={user.email} />
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-border/80">
          <CardHeader>
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-rose-soft text-rose">
                <KeyRound className="size-5" aria-hidden="true" />
              </span>
              <div>
                <CardTitle className="font-display text-xl">Convidar meu par</CardTitle>
                <CardDescription>Conecte as duas contas ao mesmo espaço.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <InviteCard
              code={couple.inviteCode}
              partnerJoined={partnerJoined}
              partnerB={couple.partnerB}
            />
            <Alert>
              <Info aria-hidden="true" />
              <AlertTitle>Você está como {member.slot === 'a' ? couple.partnerA : couple.partnerB}</AlertTitle>
              <AlertDescription>
                Cada pessoa usa a própria conta, mas os dois veem o mesmo conteúdo do espaço.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-3xl border-border/80">
        <CardHeader>
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
              <HeartHandshake className="size-5" aria-hidden="true" />
            </span>
            <div>
              <CardTitle className="font-display text-xl">Nosso espaço</CardTitle>
              <CardDescription>
                Nomes, datas e meta do casamento usados em todo o app.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <CoupleForm
            name={couple.name}
            partnerA={couple.partnerA}
            partnerB={couple.partnerB}
            startDate={couple.startDate}
            weddingDate={couple.weddingDate}
            weddingBudget={couple.weddingBudget == null ? null : Number(couple.weddingBudget)}
          />
        </CardContent>
      </Card>

      <InstallCard />

      <Card className="rounded-3xl border-border/80">
        <CardHeader>
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
              <Settings2 className="size-5" aria-hidden="true" />
            </span>
            <div>
              <CardTitle className="font-display text-xl">Acesso e privacidade</CardTitle>
              <CardDescription>Seus dados ficam só neste espaço.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Fotos, cartas, documentos e finanças ficam guardados em um cofre privado e só podem
            ser acessados por quem entra neste espaço com uma das duas contas do casal.
          </p>
          <SignOutButton />
        </CardContent>
      </Card>
    </div>
  )
}
