import type { Arrival } from './protocol'

const NAME = 'silent-orders/name'
const TOKEN = 'silent-orders/token'
const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ'
const CODE_LENGTH = 5

const read = (storage: Storage, key: string) => {
  try {
    return storage.getItem(key)
  } catch {
    return null
  }
}
const write = (storage: Storage, key: string, value: string) => {
  try {
    storage.setItem(key, value)
  } catch {
    // The player simply types their name again next time.
  }
}

export const knownName = () => read(localStorage, NAME) ?? ''

// The token proves that a place is ours when we come back. Tabs used as separate players each need their own.
const tokenIn = (storage: Storage) => {
  const token = read(storage, TOKEN) ?? crypto.randomUUID()
  write(storage, TOKEN, token)
  return token
}

export const arrivalOf = (name: string): Arrival => {
  write(localStorage, NAME, name)
  const separateTabs = import.meta.env.DEV && new URLSearchParams(location.search).has('tabs')
  return { name, token: tokenIn(separateTabs ? sessionStorage : localStorage), handheld: matchMedia('(pointer: coarse)').matches }
}

export const newCode = () => {
  const picks = crypto.getRandomValues(new Uint32Array(CODE_LENGTH))
  return Array.from(picks, (pick) => CODE_LETTERS[pick % CODE_LETTERS.length]).join('')
}

export const cleanCode = (text: string) =>
  [...text.toUpperCase()]
    .filter((letter) => CODE_LETTERS.includes(letter))
    .slice(0, CODE_LENGTH)
    .join('')

export const isCode = (code: string) => code.length === CODE_LENGTH

export const invitedTo = () => cleanCode(new URLSearchParams(location.search).get('room') ?? '')

export const inviteUrl = (code: string) => {
  const url = new URL(location.href)
  url.searchParams.set('room', code)
  return url.href
}

// Keeps the code in the address, so that reloading the page comes back to the same game.
export const showCode = (code: string | null) => {
  const url = new URL(location.href)
  if (code) url.searchParams.set('room', code)
  else url.searchParams.delete('room')
  history.replaceState(null, '', url)
}
