import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Entre Nós',
    short_name: 'Entre Nós',
    description:
      'O cantinho do casal: finanças, caixinhas, agenda, memórias, casamento e sonhos a dois.',
    lang: 'pt-BR',
    dir: 'ltr',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#faf5ef',
    theme_color: '#faf5ef',
    categories: ['lifestyle', 'productivity'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
    shortcuts: [
      { name: 'Início', url: '/inicio' },
      { name: 'Financeiro', url: '/financeiro' },
      { name: 'Agenda', url: '/agenda' },
    ],
  }
}
