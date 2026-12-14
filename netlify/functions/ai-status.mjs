// Tells the app whether AI drafting is switched on (without revealing any keys).
export default async () => {
  const env = process.env
  const configured = Boolean(env.ANTHROPIC_API_KEY && env.SUPABASE_SERVICE_ROLE_KEY && (env.SUPABASE_URL || env.VITE_SUPABASE_URL))
  return Response.json({ configured, dailyLimit: Number(env.AI_DAILY_LIMIT || 7) })
}
