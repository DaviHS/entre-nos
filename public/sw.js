const CACHE_PREFIX = 'entre-nos-'
const CACHE_NAME = `${CACHE_PREFIX}v1`
const OFFLINE_URL = '/offline.html'
const PRECACHE_URLS = [
  OFFLINE_URL,
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/maskable-512.png',
  '/icons/apple-touch-icon.png',
  '/icons/icon.svg',
]
const CACHEABLE_DESTINATIONS = new Set(['style', 'script', 'font', 'image', 'manifest'])
const CACHING_ENABLED = new URL(self.location.href).searchParams.get('env') === 'production'

self.addEventListener('install', (event) => {
  if (CACHING_ENABLED) {
    event.waitUntil(
      caches
        .open(CACHE_NAME)
        .then((cache) =>
          Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(new Request(url, { cache: 'reload' })))),
        ),
    )
  }
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      if (CACHING_ENABLED) {
        const keys = await caches.keys()
        await Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        )
      }
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/')) return
  if (request.headers.has('range')) return

  // Navegação nunca usa cache de páginas autenticadas: só a tela offline.
  if (request.mode === 'navigate') {
    event.respondWith(handleNavigate(request))
    return
  }

  const isStatic =
    url.pathname.startsWith('/_next/static/') || CACHEABLE_DESTINATIONS.has(request.destination)
  if (CACHING_ENABLED && isStatic) {
    event.respondWith(networkFirst(request))
  }
})

async function handleNavigate(request) {
  try {
    return await fetch(request)
  } catch {
    if (CACHING_ENABLED) {
      const offline = await caches.match(OFFLINE_URL)
      if (offline) return offline
    }
    return new Response('Sem conexão', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME)
  try {
    const response = await fetch(request)
    if (response.ok && response.type === 'basic') {
      cache.put(request, response.clone())
    }
    return response
  } catch (error) {
    const cached = await cache.match(request)
    if (cached) return cached
    throw error
  }
}
