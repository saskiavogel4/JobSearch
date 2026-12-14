// Tells the app which server features are switched on (without revealing any keys).
export default async () => {
  const env = process.env
  const db = Boolean(env.SUPABASE_SERVICE_ROLE_KEY && (env.SUPABASE_URL || env.VITE_SUPABASE_URL))
  return Response.json({
    configured: Boolean(env.ANTHROPIC_API_KEY && db),
    dailyLimit: Number(env.AI_DAILY_LIMIT || 7),
    agents: db,
    jobSearch: env.FANTASTIC_JOBS_API_KEY ? 'fantastic' : env.ADZUNA_APP_ID && env.ADZUNA_APP_KEY ? 'adzuna' : 'sample',
  })
}
