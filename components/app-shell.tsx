'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Armchair,
  CalendarDays,
  FolderLock,
  Gem,
  Heart,
  HeartHandshake,
  Home,
  Images,
  LogOut,
  Menu,
  PiggyBank,
  Settings,
  Sparkles,
  Wallet,
} from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { InstallBanner } from '@/components/pwa-install'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Spinner } from '@/components/ui/spinner'

const SECTIONS = [
  {
    title: 'Nosso dia a dia',
    items: [
      { href: '/inicio', label: 'Início', icon: Home },
      { href: '/financeiro', label: 'Financeiro', icon: Wallet },
      { href: '/caixinhas', label: 'Caixinhas', icon: PiggyBank },
      { href: '/agenda', label: 'Agenda', icon: CalendarDays },
    ],
  },
  {
    title: 'Nossa história',
    items: [
      { href: '/memorias', label: 'Memórias', icon: Images },
      { href: '/sonhos', label: 'Sonhos', icon: Sparkles },
    ],
  },
  {
    title: 'Preparativos',
    items: [
      { href: '/casamento', label: 'Casamento', icon: Gem },
      { href: '/casa', label: 'Nossa Casa', icon: Armchair },
      { href: '/documentos', label: 'Documentos', icon: FolderLock },
    ],
  },
  {
    title: 'Só nosso',
    items: [{ href: '/cantinho', label: 'Nosso Cantinho', icon: HeartHandshake }],
  },
]

type ShellProps = {
  user: { name: string; email: string }
  couple: { name: string; partnerA: string; partnerB: string; coverPath: string | null }
  children: React.ReactNode
}

export function AppShell({ user, couple, children }: ShellProps) {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const router = useRouter()

  async function handleSignOut() {
    setSigningOut(true)
    await authClient.signOut()
    router.replace('/entrar')
    router.refresh()
  }

  function NavList({ onNavigate }: { onNavigate?: () => void }) {
    return (
      <nav aria-label="Navegação principal" className="flex flex-1 flex-col gap-6 overflow-y-auto">
        {SECTIONS.map((section) => (
          <div key={section.title} className="flex flex-col gap-1">
            <p className="px-3 text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
              {section.title}
            </p>
            {section.items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors',
                    active
                      ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                      : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
                  )}
                >
                  <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                  {item.label}
                </Link>
              )
            })}
          </div>
        ))}
      </nav>
    )
  }

  function Brand() {
    return (
      <Link href="/inicio" className="flex items-center gap-3">
        <span className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-primary-foreground">
          <Heart className="size-5" aria-hidden="true" />
        </span>
        <span className="flex flex-col leading-tight">
          <span className="font-display text-lg">Entre Nós</span>
          <span className="text-xs text-muted-foreground">
            {couple.partnerA} &amp; {couple.partnerB}
          </span>
        </span>
      </Link>
    )
  }

  function Footer({ onNavigate }: { onNavigate?: () => void }) {
    return (
      <div className="flex flex-col gap-2 border-t border-sidebar-border pt-4">
        <Link
          href="/configuracoes"
          onClick={onNavigate}
          aria-current={pathname === '/configuracoes' ? 'page' : undefined}
          className={cn(
            'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors',
            pathname === '/configuracoes'
              ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
              : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60',
          )}
        >
          <Settings className="size-[18px]" aria-hidden="true" />
          Configurações
        </Link>
        <div className="flex items-center justify-between gap-2 px-3 pt-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={handleSignOut}
            disabled={signingOut}
            aria-label="Sair da conta"
            className="shrink-0 rounded-lg"
          >
            {signingOut ? <Spinner /> : <LogOut aria-hidden="true" />}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[268px] flex-col gap-6 border-r border-sidebar-border bg-sidebar p-5 lg:flex">
        <Brand />
        <NavList />
        <Footer />
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border/70 bg-background/90 px-4 py-3 backdrop-blur lg:hidden">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Abrir menu de navegação"
          onClick={() => setMenuOpen(true)}
          className="rounded-xl"
        >
          <Menu aria-hidden="true" />
        </Button>
        <Brand />
        <span className="size-9" aria-hidden="true" />
      </header>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-[300px] bg-sidebar p-5 sm:max-w-[300px]">
          <SheetHeader className="p-0">
            <SheetTitle className="sr-only">Menu de navegação</SheetTitle>
            <Brand />
          </SheetHeader>
          <NavList onNavigate={() => setMenuOpen(false)} />
          <Footer onNavigate={() => setMenuOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="lg:pl-[268px]">
        <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-16 sm:px-6 lg:px-10 lg:pt-10">
          <InstallBanner />
          {children}
        </main>
      </div>
    </div>
  )
}
