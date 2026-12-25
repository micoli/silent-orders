type Tokens = Pick<Storage, 'getItem' | 'setItem'>

const KEY = 'silent-orders/token'

const read = (tokens: Tokens) => {
  try {
    return tokens.getItem(KEY)
  } catch {
    return null
  }
}
const write = (tokens: Tokens, token: string) => {
  try {
    tokens.setItem(KEY, token)
  } catch {
    // The player simply gets a new place next time.
  }
}

// Held until the tab closes or reloads.
export const holdToken = (token: string) =>
  new Promise<boolean>((resolve) => {
    if (!navigator.locks) return resolve(true)
    void navigator.locks
      .request(`${KEY}/${token}`, { ifAvailable: true }, (lock) => {
        resolve(lock !== null)
        return lock && new Promise(() => {})
      })
      .catch(() => resolve(true))
  })

// The token proves that a place is ours when we come back. A tab opened next to one that plays is another player.
export const takeToken = async (tab: Tokens, browser: Tokens, hold: (token: string) => Promise<boolean>) => {
  for (const known of new Set([read(tab), read(browser)])) {
    if (!known || !(await hold(known))) continue
    write(tab, known)
    return known
  }
  const token = crypto.randomUUID()
  await hold(token)
  write(tab, token)
  if (!read(browser)) write(browser, token)
  return token
}
