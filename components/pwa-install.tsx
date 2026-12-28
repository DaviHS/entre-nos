'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { Check, EllipsisVertical, Share, Smartphone, SquarePlus } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

type InstallStatus = 'pending' | 'installed' | 'promptable' | 'ios' | 'manual'

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type InstallContextValue = {
  status: InstallStatus
  bannerVisible: boolean
  dismissBanner: () => void
  install: () => void
}

const InstallContext = createContext<InstallContextValue | null>(null)
const BANNER_DISMISSED_KEY = 'entre-nos:install-banner-dismissed'

function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function isIOSDevice() {
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
}

function useInstall() {
  const context = useContext(InstallContext)
  if (!context) throw new Error('useInstall precisa estar dentro de PwaInstallProvider')
  return context
}

export function PwaInstallProvider({ children }: { children: ReactNode }) {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(false)
  const [ios, setIos] = useState(false)
  const [hydrated, setHydrated] = useState(false)
  const [bannerDismissed, setBannerDismissed] = useState(true)
  const [instructionsOpen, setInstructionsOpen] = useState(false)

  useEffect(() => {
    setInstalled(isStandalone())
    setIos(isIOSDevice())
    setHydrated(true)
    try {
      setBannerDismissed(window.localStorage.getItem(BANNER_DISMISSED_KEY) === '1')
    } catch {
      setBannerDismissed(false)
    }

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault()
      setPromptEvent(event as InstallPromptEvent)
    }
    const handleInstalled = () => {
      setInstalled(true)
      setPromptEvent(null)
      setBannerDismissed(true)
      toast.success('Pronto! O Entre Nós já está na tela inicial.')
    }
    const displayMode = window.matchMedia('(display-mode: standalone)')
    const handleDisplayMode = (event: MediaQueryListEvent) => {
      if (event.matches) setInstalled(true)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall)
    window.addEventListener('appinstalled', handleInstalled)
    displayMode.addEventListener('change', handleDisplayMode)
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
      window.removeEventListener('appinstalled', handleInstalled)
      displayMode.removeEventListener('change', handleDisplayMode)
    }
  }, [])

  const status: InstallStatus = installed
    ? 'installed'
    : promptEvent
      ? 'promptable'
      : !hydrated
        ? 'pending'
        : ios
          ? 'ios'
          : 'manual'

  const dismissBanner = useCallback(() => {
    setBannerDismissed(true)
    try {
      window.localStorage.setItem(BANNER_DISMISSED_KEY, '1')
    } catch {
      // Sem localStorage (modo privado): só esconde nesta sessão.
    }
  }, [])

  const install = useCallback(() => {
    if (!promptEvent) {
      setInstructionsOpen(true)
      return
    }
    const event = promptEvent
    setPromptEvent(null)
    void event.prompt()
    void event.userChoice.then((choice) => {
      if (choice.outcome === 'dismissed') {
        toast('Tudo bem! Se mudarem de ideia, é só instalar em Configurações.')
      }
    })
  }, [promptEvent])

  const value = useMemo<InstallContextValue>(
    () => ({
      status,
      bannerVisible:
        hydrated && !bannerDismissed && (status === 'promptable' || status === 'ios'),
      dismissBanner,
      install,
    }),
    [status, hydrated, bannerDismissed, dismissBanner, install],
  )

  return (
    <InstallContext.Provider value={value}>
      {children}
      <Dialog open={instructionsOpen} onOpenChange={setInstructionsOpen}>
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">
              {ios ? 'Instalar no iPhone ou iPad' : 'Instalar o Entre Nós'}
            </DialogTitle>
            <DialogDescription>
              {ios
                ? 'O Safari guarda o app na tela inicial em três toques.'
                : 'O navegador deixa o Entre Nós na tela inicial em três passos.'}
            </DialogDescription>
          </DialogHeader>
          {ios ? (
            <StepList
              steps={[
                {
                  icon: <Share aria-hidden="true" />,
                  title: 'Toque em Compartilhar',
                  detail: 'O ícone fica na barra do Safari, embaixo ou ao lado do endereço.',
                },
                {
                  icon: <SquarePlus aria-hidden="true" />,
                  title: 'Escolha “Adicionar à Tela de Início”',
                  detail: 'Role as opções até encontrar esse item na lista.',
                },
                {
                  icon: <Check aria-hidden="true" />,
                  title: 'Confirme em “Adicionar”',
                  detail: 'O ícone do Entre Nós aparece na tela inicial e o app abre em tela cheia.',
                },
              ]}
            />
          ) : (
            <StepList
              steps={[
                {
                  icon: <EllipsisVertical aria-hidden="true" />,
                  title: 'Abra o menu do navegador',
                  detail: 'Os três pontinhos ficam no canto do Chrome, Edge ou do navegador usado.',
                },
                {
                  icon: <SquarePlus aria-hidden="true" />,
                  title: 'Escolha “Instalar Entre Nós”',
                  detail: 'Também pode aparecer como “Instalar aplicativo” ou “Adicionar à tela inicial”.',
                },
                {
                  icon: <Check aria-hidden="true" />,
                  title: 'Confirme a instalação',
                  detail: 'O app ganha ícone próprio e abre em uma janela sem a barra do navegador.',
                },
              ]}
            />
          )}
        </DialogContent>
      </Dialog>
    </InstallContext.Provider>
  )
}

function StepList({
  steps,
}: {
  steps: { icon: ReactNode; title: string; detail: string }[]
}) {
  return (
    <ol className="flex flex-col gap-4">
      {steps.map((step, index) => (
        <li key={step.title} className="flex items-start gap-3">
          <span className="relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            {step.icon}
            <span className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
              {index + 1}
            </span>
          </span>
          <div className="flex flex-col gap-0.5 pt-0.5">
            <p className="text-sm font-medium">{step.title}</p>
            <p className="text-sm leading-relaxed text-muted-foreground">{step.detail}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

export function InstallBanner() {
  const { status, bannerVisible, dismissBanner, install } = useInstall()
  const pathname = usePathname()

  if (!bannerVisible || pathname === '/configuracoes') return null

  return (
    <section
      aria-label="Instalar o aplicativo"
      className="rise mb-6 flex flex-col gap-4 rounded-2xl border border-border/80 bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-5"
    >
      <div className="flex items-start gap-3">
        <Image
          src="/icons/icon-192.png"
          alt=""
          width={44}
          height={44}
          className="size-11 shrink-0 rounded-2xl"
        />
        <div className="flex flex-col gap-1">
          <p className="font-display text-lg leading-tight text-balance">
            Deixem o Entre Nós na tela inicial
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground text-pretty">
            {status === 'ios'
              ? 'Pelo Safari o app abre em tela cheia, com ícone próprio e sem a barra do navegador.'
              : 'O app abre em tela cheia, com ícone próprio e uma tela amigável quando faltar internet.'}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Button className="h-10 flex-1 rounded-xl sm:flex-none" onClick={install}>
          {status === 'ios' ? 'Como instalar' : 'Instalar app'}
        </Button>
        <Button variant="ghost" className="h-10 flex-1 rounded-xl sm:flex-none" onClick={dismissBanner}>
          Agora não
        </Button>
      </div>
    </section>
  )
}

export function InstallCard() {
  const { status, install } = useInstall()
  const installed = status === 'installed'

  return (
    <Card className="rounded-3xl border-border/80">
      <CardHeader>
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-rose-soft text-rose">
            <Smartphone className="size-5" aria-hidden="true" />
          </span>
          <div>
            <CardTitle className="font-display text-xl">Aplicativo</CardTitle>
            <CardDescription>O Entre Nós na tela inicial do celular.</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {installed
            ? 'Neste aparelho o Entre Nós já abre como app: em tela cheia e com uma tela própria quando faltar internet.'
            : 'Instalem o Entre Nós para abrir em tela cheia, com ícone próprio e uma tela amigável quando faltar internet.'}
        </p>
        {installed ? (
          <Badge variant="secondary" className="h-8 gap-1.5 rounded-xl px-3 text-sm">
            <Check aria-hidden="true" />
            Instalado neste aparelho
          </Badge>
        ) : (
          status !== 'pending' && (
            <Button className="h-10 w-fit gap-1.5 rounded-xl" onClick={install}>
              <Smartphone aria-hidden="true" />
              {status === 'promptable' ? 'Instalar aplicativo' : 'Como instalar'}
            </Button>
          )
        )}
      </CardContent>
    </Card>
  )
}
