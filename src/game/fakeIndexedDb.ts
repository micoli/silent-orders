// The little of IndexedDB the game uses, in memory: a transaction is applied whole, or not at all.
export const fakeIndexedDb = () => {
  const kept = new Map<string, string>()
  const faults = { open: null as 'error' | 'blocked' | 'silent' | null, write: false, garble: false }
  let created = false

  const transaction = () => {
    const done: (() => void)[] = []
    // Null for a deleted entry.
    const writes = new Map<string, string | null>()
    const self = {
      error: null as Error | null,
      oncomplete: () => {},
      onabort: () => {},
      objectStore: () => ({
        get: (key: string) => request(() => kept.get(key)),
        getAll: () => request(() => [...kept.values()]),
        getAllKeys: () => request(() => [...kept.keys()]),
        put: (value: string, key: string) => void writes.set(key, faults.garble ? value.slice(1) : value),
        delete: (key: string) => void writes.set(key, null),
      }),
    }
    const request = <T>(read: () => T) => {
      const asked = { result: undefined as T, onsuccess: () => {} }
      done.push(() => {
        asked.result = read()
        asked.onsuccess()
      })
      return asked
    }
    setTimeout(() => {
      for (const answer of done) answer()
      if (faults.write && writes.size) {
        self.error = new Error('QuotaExceededError')
        return self.onabort()
      }
      for (const [key, value] of writes) {
        if (value === null) kept.delete(key)
        else kept.set(key, value)
      }
      self.oncomplete()
    })
    return self
  }

  const database = { createObjectStore: () => {}, transaction, close: () => {}, onversionchange: () => {} }

  const open = () => {
    const request = { result: database, error: new Error('Refused'), onupgradeneeded: () => {}, onsuccess: () => {} }
    const handled = { ...request, onerror: () => {}, onblocked: () => {} }
    setTimeout(() => {
      if (faults.open === 'silent') return
      if (faults.open === 'error') return handled.onerror()
      if (faults.open === 'blocked') return handled.onblocked()
      if (!created) handled.onupgradeneeded()
      created = true
      handled.onsuccess()
    })
    return handled
  }

  return { indexedDB: { open } as unknown as IDBFactory, kept, faults }
}
