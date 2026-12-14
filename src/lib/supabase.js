import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY

// When keys are missing (e.g. a fresh Netlify deploy), the app runs in demo mode instead of crashing.
// Catch a common setup slip: pasting the project id or a secret key into the publishable key variable.
if (key && !/^(sb_publishable_|eyJ)/.test(key)) {
  console.error('VITE_SUPABASE_PUBLISHABLE_KEY does not look like a Supabase publishable key (it should start with sb_publishable_). Sign-in will fail until it is fixed in Netlify and the site is redeployed.')
}

export const isSupabaseConfigured = Boolean(url && key)
export const supabase = isSupabaseConfigured ? createClient(url, key) : null
