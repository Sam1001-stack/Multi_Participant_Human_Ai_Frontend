/**
 * Wipe client-side persistence used by the experiment so the next visit
 * starts from a clean welcome screen.
 */
export async function clearBrowserStorage(): Promise<void> {
  try {
    sessionStorage.clear()
  } catch {
    // Private mode / blocked storage.
  }

  try {
    localStorage.clear()
  } catch {
    // Private mode / blocked storage.
  }

  // Cache Storage (service workers / fetch caches), if present.
  try {
    if (typeof caches !== 'undefined' && caches.keys) {
      const keys = await caches.keys()
      await Promise.all(keys.map((key) => caches.delete(key)))
    }
  } catch {
    // Ignore cache API failures.
  }

  // IndexedDB databases (any third-party / browser storage used by the origin).
  try {
    if (typeof indexedDB !== 'undefined') {
      const anyIdb = indexedDB as IDBFactory & {
        databases?: () => Promise<Array<{ name?: string | null }>>
      }
      if (typeof anyIdb.databases === 'function') {
        const dbs = await anyIdb.databases()
        await Promise.all(
          dbs
            .map((db) => db.name)
            .filter((name): name is string => Boolean(name))
            .map(
              (name) =>
                new Promise<void>((resolve) => {
                  const req = indexedDB.deleteDatabase(name)
                  req.onsuccess = () => resolve()
                  req.onerror = () => resolve()
                  req.onblocked = () => resolve()
                }),
            ),
        )
      }
    }
  } catch {
    // Ignore IndexedDB enumeration/delete failures.
  }
}
