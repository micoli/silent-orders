import { useEffect } from 'react'

// Calls the action of a key, unless a field has the focus. Keys pressed with Ctrl or Cmd are named `mod+z`.
export const useKeys = (actions: Record<string, () => void>) => {
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return
      const mod = event.ctrlKey || event.metaKey
      const key = `${mod ? 'mod+' : ''}${event.shiftKey && mod ? 'shift+' : ''}${event.key.toLowerCase()}`
      const action = actions[key]
      if (!action) return
      event.preventDefault()
      action()
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  })
}
