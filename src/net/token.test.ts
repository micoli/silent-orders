import { describe, expect, it } from 'vitest'
import { takeToken } from './token'

const storage = () => {
  const items = new Map<string, string>()
  return { getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => void items.set(key, value) }
}

const openBrowser = () => {
  const browser = storage()
  const held = new Set<string>()
  const hold = async (token: string) => !held.has(token) && !!held.add(token)
  return { take: (tab: ReturnType<typeof storage>) => takeToken(tab, browser, hold), close: (token: string) => held.delete(token) }
}

describe('the token of a player', () => {
  it('differs between two tabs open together', async () => {
    const { take } = openBrowser()
    expect(await take(storage())).not.toBe(await take(storage()))
  })

  it('comes back in a new tab once the first one is closed', async () => {
    const { take, close } = openBrowser()
    const token = await take(storage())
    close(token)
    expect(await take(storage())).toBe(token)
  })

  it('stays the same when either tab reloads', async () => {
    const { take, close } = openBrowser()
    const [first, second] = [storage(), storage()]
    const tokens = [await take(first), await take(second)]
    for (const token of tokens) close(token)
    expect([await take(second), await take(first)]).toEqual(tokens.reverse())
  })
})
