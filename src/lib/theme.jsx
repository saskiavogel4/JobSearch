import { createContext, useContext, useEffect, useState } from 'react'

// Personalization lives here: accent color, light/dark, text size, density.
export const ACCENTS = [
  { id: 'sage', name: 'Sage', color: '#3f7d6b' },
  { id: 'ocean', name: 'Ocean', color: '#2f6fb3' },
  { id: 'plum', name: 'Plum', color: '#7a4fa3' },
  { id: 'coral', name: 'Coral', color: '#c8553d' },
  { id: 'ink', name: 'Ink', color: '#2b2f36' },
]

const KEY = 'stride.theme'
const defaults = { accent: 'sage', mode: 'system', textSize: 'normal', density: 'comfortable' }
const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    try {
      return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') }
    } catch {
      return defaults
    }
  })

  useEffect(() => {
    const root = document.documentElement
    root.dataset.accent = theme.accent
    root.dataset.mode = theme.mode
    root.dataset.textSize = theme.textSize
    root.dataset.density = theme.density
    localStorage.setItem(KEY, JSON.stringify(theme))
  }, [theme])

  const update = (patch) => setTheme((t) => ({ ...t, ...patch }))
  const reset = () => setTheme(defaults)
  return <ThemeContext.Provider value={{ theme, update, reset }}>{children}</ThemeContext.Provider>
}

export const useTheme = () => useContext(ThemeContext)
