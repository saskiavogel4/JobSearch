// One place to rename, re-brand or change plan limits.
export const APP_NAME = 'Stride'
export const TAGLINE = 'A calmer way to find your first job.'

// Demo plan: free trial length and AI tailorings per day.
// The server enforces the same numbers (trial in the database, AI_DAILY_LIMIT in Netlify, default 7).
export const TRIAL_DAYS = 7
export const DAILY_AI_LIMIT = 7

// Features that are built but switched off for now.
export const FEATURES = {
  notifications: false,
}
