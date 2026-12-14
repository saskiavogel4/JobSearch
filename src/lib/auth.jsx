import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { supabase, isSupabaseConfigured } from './supabase.js'
import { loadProfile, saveProfile } from './db.js'
import { useTheme } from './theme.jsx'
import { TRIAL_DAYS } from '../config.js'

const AuthContext = createContext(null)
const DEMO_KEY = 'stride.demoUser'

export const defaultPrefs = {
  roles: '',
  location: '',
  workplace: ['Remote', 'Hybrid'],
  minSalary: '',
  entryLevelOnly: true,
  candidateType: 'domestic', // domestic | intl_student | intl_worker
  industries: [],
  contracts: ['Full-time'],
  skills: [],
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const demo = !isSupabaseConfigured
  const { theme, replace } = useTheme()
  const themeLoaded = useRef(false)

  useEffect(() => {
    if (demo) {
      const saved = sessionStorage.getItem(DEMO_KEY)
      setUser(saved ? JSON.parse(saved) : null)
      setLoading(false)
      return
    }
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => sub.subscription.unsubscribe()
  }, [demo])

  // Load the profile (preferences + saved look) whenever the signed-in user changes.
  const userId = user?.id
  useEffect(() => {
    themeLoaded.current = false
    if (!userId) {
      setProfile(null)
      return
    }
    let cancelled = false
    loadProfile(userId)
      .then((p) => {
        if (cancelled) return
        setProfile(p)
        if (p?.theme && Object.keys(p.theme).length) replace(p.theme)
        themeLoaded.current = true
      })
      .catch((e) => {
        console.error('Could not load profile', e)
        themeLoaded.current = true
      })
    return () => { cancelled = true }
  }, [userId]) // eslint-disable-line react-hooks/exhaustive-deps

  // Save look & feel to the profile so it follows the user to every device.
  useEffect(() => {
    if (!userId || !themeLoaded.current) return
    const t = setTimeout(() => {
      saveProfile(userId, { theme }).catch((e) => console.error('Could not save theme', e))
    }, 800)
    return () => clearTimeout(t)
  }, [theme, userId])

  async function signUp({ email, password, fullName }) {
    if (demo) return demoSignIn(email, fullName)
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName }, emailRedirectTo: `${window.location.origin}/app` },
    })
    if (error) throw error
    return { needsConfirmation: !data.session }
  }

  async function signIn({ email, password }) {
    if (demo) return demoSignIn(email)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    return {}
  }

  async function signOut() {
    if (demo) {
      sessionStorage.removeItem(DEMO_KEY)
      setUser(null)
      return
    }
    await supabase.auth.signOut()
  }

  async function sendPasswordReset(email) {
    if (demo) return
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (error) throw error
  }

  async function updatePassword(password) {
    if (demo) return
    const { error } = await supabase.auth.updateUser({ password })
    if (error) throw error
  }

  const prefs = { ...defaultPrefs, ...(profile?.prefs || {}) }

  // Free trial: the end date comes from the database (set at sign-up, not editable by users).
  const trialEndsAt = profile?.trial_ends_at
    ? new Date(profile.trial_ends_at)
    : user?.created_at ? new Date(new Date(user.created_at).getTime() + TRIAL_DAYS * 86400000) : null
  const trialMsLeft = trialEndsAt ? trialEndsAt.getTime() - Date.now() : TRIAL_DAYS * 86400000
  const trial = {
    endsAt: trialEndsAt,
    daysLeft: Math.max(0, Math.ceil(trialMsLeft / 86400000)),
    expired: Boolean(profile) && trialMsLeft <= 0,
  }

  async function updateProfile(patch) {
    const next = await saveProfile(userId, patch)
    setProfile((p) => ({ ...p, ...next }))
  }
  const savePrefs = (p) => updateProfile({ prefs: p })

  async function updateName(fullName) {
    if (demo) {
      const next = { ...user, user_metadata: { ...user.user_metadata, full_name: fullName } }
      sessionStorage.setItem(DEMO_KEY, JSON.stringify(next))
      setUser(next)
      return
    }
    const { data, error } = await supabase.auth.updateUser({ data: { full_name: fullName } })
    if (error) throw error
    setUser(data.user)
    await updateProfile({ full_name: fullName })
  }

  function demoSignIn(email, fullName) {
    const u = { id: 'demo', email: email || 'you@example.com', created_at: new Date().toISOString(), user_metadata: { full_name: fullName || 'Demo user' }, demo: true }
    sessionStorage.setItem(DEMO_KEY, JSON.stringify(u))
    setUser(u)
    return {}
  }

  const value = {
    user, loading, demo, profile, prefs, trial,
    signUp, signIn, signOut, sendPasswordReset, updatePassword,
    savePrefs, updateProfile, updateName,
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)

export function firstName(user) {
  const full = user?.user_metadata?.full_name?.trim()
  if (full) return full.split(/\s+/)[0]
  return user?.email?.split('@')[0] || 'there'
}
