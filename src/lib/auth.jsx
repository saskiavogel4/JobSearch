import { createContext, useContext, useEffect, useState } from 'react'
import { supabase, isSupabaseConfigured } from './supabase.js'

const AuthContext = createContext(null)
const DEMO_KEY = 'stride.demoUser'
const DEMO_PREFS_KEY = 'stride.demoPrefs'

export const defaultPrefs = {
  roles: '',
  location: '',
  workplace: ['Remote', 'Hybrid'],
  minSalary: '',
  entryLevelOnly: true,
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const demo = !isSupabaseConfigured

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

  async function signUp({ email, password, fullName }) {
    if (demo) return demoSignIn(email, fullName)
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/app`,
      },
    })
    if (error) throw error
    // If email confirmation is on, there is no session until the user clicks the link.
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

  // Job preferences live in the user's metadata for now; they move to a profiles table later.
  function getPrefs() {
    if (demo) {
      const saved = localStorage.getItem(DEMO_PREFS_KEY)
      return { ...defaultPrefs, ...(saved ? JSON.parse(saved) : {}) }
    }
    return { ...defaultPrefs, ...(user?.user_metadata?.prefs || {}) }
  }

  async function savePrefs(prefs) {
    if (demo) {
      localStorage.setItem(DEMO_PREFS_KEY, JSON.stringify(prefs))
      return
    }
    const { data, error } = await supabase.auth.updateUser({ data: { prefs } })
    if (error) throw error
    setUser(data.user)
  }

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
  }

  function demoSignIn(email, fullName) {
    const u = {
      id: 'demo',
      email: email || 'you@example.com',
      user_metadata: { full_name: fullName || 'Demo user' },
      demo: true,
    }
    sessionStorage.setItem(DEMO_KEY, JSON.stringify(u))
    setUser(u)
    return {}
  }

  const value = {
    user,
    loading,
    demo,
    signUp,
    signIn,
    signOut,
    sendPasswordReset,
    updatePassword,
    getPrefs,
    savePrefs,
    updateName,
    demoSignIn,
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)

export function firstName(user) {
  const full = user?.user_metadata?.full_name?.trim()
  if (full) return full.split(/\s+/)[0]
  return user?.email?.split('@')[0] || 'there'
}
