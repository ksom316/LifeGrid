import { useEffect, useState } from 'react'
import { useAuth } from './AuthContext'

const STORAGE_VERSION = 1

/** Persist lightweight UI preferences per account without mixing them into app records. */
export function usePersistentPageState<T>(page: string, initialValue: T): [T, (value: T | ((current: T) => T)) => void] {
  const { user } = useAuth()
  const key = `life-grid:page-state:v${STORAGE_VERSION}:${user?.id ?? 'local'}:${page}`
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(key)
      if (!stored) return initialValue
      const parsed = JSON.parse(stored) as { value?: T; savedAt?: number }
      if (!parsed || typeof parsed.savedAt !== 'number' || Date.now() - parsed.savedAt > 90 * 24 * 60 * 60 * 1000) return initialValue
      return parsed.value ?? initialValue
    } catch {
      return initialValue
    }
  })

  useEffect(() => {
    try {
      const stored = localStorage.getItem(key)
      if (stored) {
        const parsed = JSON.parse(stored) as { value?: T; savedAt?: number }
        if (parsed?.value !== undefined && typeof parsed.savedAt === 'number' && Date.now() - parsed.savedAt <= 90 * 24 * 60 * 60 * 1000) {
          setValue(parsed.value)
          return
        }
      }
    } catch { /* Ignore unavailable or malformed browser storage. */ }
    setValue(initialValue)
  }, [key])

  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify({ value, savedAt: Date.now() })) } catch { /* Storage may be disabled or full. */ }
  }, [key, value])

  return [value, setValue]
}
