import { createContext, useContext, useEffect, useState } from 'react'

// Everything a user can personalize about the look. Saved locally and to their profile.
export const ACCENTS = [
  { id: 'sage', name: 'Sage', color: '#3f7d6b' },
  { id: 'ocean', name: 'Ocean', color: '#2f6fb3' },
  { id: 'plum', name: 'Plum', color: '#7a4fa3' },
  { id: 'coral', name: 'Coral', color: '#c8553d' },
  { id: 'rose', name: 'Rose', color: '#b8476f' },
  { id: 'amber', name: 'Amber', color: '#a8660b' },
  { id: 'teal', name: 'Teal', color: '#11808a' },
  { id: 'ink', name: 'Ink', color: '#2b2f36' },
]

export const FONTS = [
  { id: 'modern', name: 'Modern' },
  { id: 'classic', name: 'Classic' },
  { id: 'rounded', name: 'Rounded' },
  { id: 'readable', name: 'Extra readable' },
]

export const WIDGETS = [
  { id: 'stats', name: 'Numbers at a glance' },
  { id: 'followups', name: 'Follow-ups due' },
  { id: 'start', name: 'Getting started checklist' },
  { id: 'note', name: 'Note of encouragement' },
  { id: 'matches', name: 'Top job matches' },
]

const KEY = 'stride.theme'
export const themeDefaults = {
  accent: 'sage',
  customAccent: '#3f7d6b',
  mode: 'system',
  font: 'modern',
  textSize: 'normal',
  density: 'comfortable',
  corners: 'soft',
  contrast: 'normal',
  reduceMotion: false,
  startPage: '/app',
  widgets: WIDGETS.map((w) => w.id),
}
const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    try {
      return { ...themeDefaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') }
    } catch {
      return themeDefaults
    }
  })

  useEffect(() => {
    const root = document.documentElement
    for (const k of ['accent', 'mode', 'font', 'textSize', 'density', 'corners', 'contrast']) root.dataset[k] = theme[k]
    root.dataset.reduceMotion = theme.reduceMotion ? 'true' : 'false'
    if (theme.accent === 'custom') root.style.setProperty('--accent', theme.customAccent)
    else root.style.removeProperty('--accent')
    localStorage.setItem(KEY, JSON.stringify(theme))
  }, [theme])

  const update = (patch) => setTheme((t) => ({ ...t, ...patch }))
  const replace = (t) => setTheme({ ...themeDefaults, ...t })
  const reset = () => setTheme(themeDefaults)
  return <ThemeContext.Provider value={{ theme, update, replace, reset }}>{children}</ThemeContext.Provider>
}

export const useTheme = () => useContext(ThemeContext)
