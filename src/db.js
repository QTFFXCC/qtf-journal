// Tiny IndexedDB key-value store (much larger quota than localStorage — screenshots fit)
const DB = 'qtf-journal', STORE = 'kv'
let dbp
const open = () => dbp ||= new Promise((res, rej) => {
  const r = indexedDB.open(DB, 1)
  r.onupgradeneeded = () => r.result.createObjectStore(STORE)
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error)
})
const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction(STORE, mode); const q = fn(t.objectStore(STORE)); t.oncomplete = () => res(q?.result); t.onerror = () => rej(t.error) }) }
export const idbGet = k => tx('readonly', s => s.get(k))
export const idbSet = (k, v) => tx('readwrite', s => s.put(v, k))
// one-time migration from localStorage
export async function loadKey(k, init) {
  try {
    const v = await idbGet(k)
    if (v !== undefined) return v
    const ls = localStorage.getItem(k)
    if (ls) { const parsed = JSON.parse(ls); await idbSet(k, parsed); return parsed }
  } catch (e) { console.warn('IndexedDB unavailable, using localStorage', e); try { return JSON.parse(localStorage.getItem(k)) ?? init } catch {} }
  return init
}
