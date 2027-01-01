import { useHotkey } from '@tanstack/react-hotkeys'
import { useEffect, useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'

export const THEME_KEYS = 'D' as const

/** The theme on screen. `<html class="dark">` is the one source of truth. */
export const currentTheme = (): Theme =>
  document.documentElement.classList.contains('dark') ? 'dark' : 'light'

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributeFilter: ['class'] })
  return () => observer.disconnect()
}

function themeWasChosen(): boolean {
  try {
    const stored = localStorage.getItem('theme')
    return stored === 'dark' || stored === 'light'
  } catch {
    return false
  }
}

export function toggleTheme(): void {
  const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark'
  document.documentElement.classList.toggle('dark', next === 'dark')
  try {
    localStorage.setItem('theme', next)
  } catch {}
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, currentTheme, () => 'light' as const)
  return { theme, toggleTheme }
}

/** Keeps to the system's theme until one is chosen, and listens for the theme hotkey. */
export function ThemeKeeper() {
  useHotkey(
    { key: THEME_KEYS, shift: false, ctrl: false, alt: false, meta: false },
    (event) => {
      if (event.repeat || event.isComposing) return
      toggleTheme()
    },
    {
      meta: {
        name: 'Toggle theme',
        description: 'Switch between light and dark appearance',
      },
    },
  )

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const system = window.matchMedia('(prefers-color-scheme: dark)')
    const follow = () => {
      if (!themeWasChosen()) {
        document.documentElement.classList.toggle('dark', system.matches)
      }
    }
    system.addEventListener('change', follow)
    return () => {
      system.removeEventListener('change', follow)
    }
  }, [])

  return null
}
