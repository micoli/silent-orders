// Known to Chromium browsers only, and absent from the types of the DOM.
interface InstallPrompt extends Event {
  prompt: () => Promise<unknown>
}

let offer: InstallPrompt | null = null
const listeners = new Set<() => void>()

const change = (next: InstallPrompt | null) => {
  offer = next
  for (const listener of listeners) listener()
}

// Listened to from the start: the browser makes its offer once, maybe before the title is shown.
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  change(event as InstallPrompt)
})
window.addEventListener('appinstalled', () => change(null))

export const onOfferChange = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const hasOffer = () => offer !== null

// An offer can be used only once.
export const acceptOffer = () => {
  const used = offer
  change(null)
  void used?.prompt()
}

// Safari installs only from its own menus, and is alone in having this property.
export const installsByHand = () => 'standalone' in navigator && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches
