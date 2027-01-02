// 'silent-orders' alone belongs to the shared games.
const NAME = 'silent-orders-games'
const SHARED_GAMES = 'silent-orders'
const STORE = 'games'

export const openDatabase = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    let refused = false
    const request = indexedDB.open(NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => {
      if (refused) return request.result.close()
      request.result.onversionchange = () => request.result.close()
      resolve(request.result)
    }
    request.onerror = () => reject(request.error)
    request.onblocked = () => {
      refused = true
      reject(new Error('Database blocked'))
    }
  })

// Settles once all that was asked in `use` is committed, or none of it.
export const transact = (database: IDBDatabase, mode: IDBTransactionMode, use: (store: IDBObjectStore) => void): Promise<void> =>
  new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE, mode)
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error)
    use(transaction.objectStore(STORE))
  })

export const readAll = async (database: IDBDatabase): Promise<Map<string, string>> => {
  let keys: IDBRequest<IDBValidKey[]>
  let values: IDBRequest<string[]>
  await transact(database, 'readonly', (store) => {
    keys = store.getAllKeys()
    values = store.getAll()
  })
  return new Map(keys!.result.map((key, i) => [String(key), values!.result[i]!]))
}

// A first version of this move wrote in the database of the shared games, on development devices only.
export const readStray = async (): Promise<[string, string][]> => {
  const all = (await indexedDB.databases?.()) ?? []
  if (!all.some(({ name }) => name === SHARED_GAMES)) return []
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(SHARED_GAMES)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  try {
    return database.objectStoreNames.contains(STORE) ? [...(await readAll(database))] : []
  } finally {
    database.close()
  }
}

// To call only once its content is safe elsewhere: the shared games create it anew.
export const dropStray = (): void => void indexedDB.deleteDatabase(SHARED_GAMES)
