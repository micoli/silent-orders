const CACHE = `silent-orders/${__VERSION__}`
const FILES = __FILES__
const PATIENCE = 4000

const urlOf = (file) => new URL(file, self.registration.scope).href

self.addEventListener('install', (event) => {
  const requests = FILES.map((file) => new Request(urlOf(file), { cache: 'no-cache' }))
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(requests))
      .then(() => self.skipWaiting()),
  )
})

// Other games may share the origin, hence the prefix.
self.addEventListener('activate', (event) => {
  const dropOld = async () => {
    const names = await caches.keys()
    await Promise.all(names.filter((name) => name.startsWith('silent-orders/') && name !== CACHE).map((name) => caches.delete(name)))
    await self.clients.claim()
  }
  event.waitUntil(dropOld())
})

const answer = async (request, url) => {
  const cache = await caches.open(CACHE)
  const kept = await cache.match(url)
  if (!kept) return fetch(request)
  // Built files carry a hash of their content in their name.
  if (url.startsWith(urlOf('assets/'))) return kept
  const patience = new Promise((resolve) => setTimeout(resolve, PATIENCE, kept))
  return Promise.race([fetch(request).catch(() => kept), patience])
}

const isPage = (url) => url === urlOf('./') || url === urlOf('index.html')

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const { origin, pathname } = new URL(request.url)
  const url = origin + pathname
  const kept = isPage(url) ? urlOf('index.html') : url
  if (FILES.some((file) => urlOf(file) === kept)) event.respondWith(answer(request, kept))
})
