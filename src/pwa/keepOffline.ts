export const keepOffline = () => {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  // The game plays the same without it, only not offline.
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined)
}
