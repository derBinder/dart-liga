'use client'
import { useCallback, useSyncExternalStore } from 'react'

const KEY = 'liga.me'
const listeners = new Set<() => void>()

function subscribe(cb: () => void) {
  listeners.add(cb)
  window.addEventListener('storage', cb) // other tabs
  return () => {
    listeners.delete(cb)
    window.removeEventListener('storage', cb)
  }
}

function getSnapshot(): number | null {
  try {
    const v = localStorage.getItem(KEY)
    return v && /^\d+$/.test(v) ? Number(v) : null
  } catch {
    return null
  }
}

/** The nuLiga person id of the player using this phone, or null. */
export function useMe(): [number | null, (id: number | null) => void] {
  const value = useSyncExternalStore(subscribe, getSnapshot, () => null)
  const set = useCallback((id: number | null) => {
    try {
      if (id == null) localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, String(id))
    } catch {}
    listeners.forEach(l => l())
  }, [])
  return [value, set]
}
