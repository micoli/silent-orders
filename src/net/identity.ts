import type { Arrival } from './protocol'
import { holdToken, takeToken } from './token'

const NAME = 'silent-orders/name'
const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ'
const CODE_LENGTH = 5

const storedName = () => {
  try {
    return localStorage.getItem(NAME)
  } catch {
    return null
  }
}
const storeName = (name: string) => {
  try {
    localStorage.setItem(NAME, name)
  } catch {
    // The player simply types their name again next time.
  }
}

export const knownName = () => storedName() ?? ''

let token: Promise<string> | undefined

export const arrivalOf = async (name: string): Promise<Arrival> => {
  storeName(name)
  token ??= takeToken(sessionStorage, localStorage, holdToken)
  return { name, token: await token, handheld: matchMedia('(pointer: coarse)').matches }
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
