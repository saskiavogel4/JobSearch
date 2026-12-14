// A daily key that lets the scheduled Conductor start the background run, without a new secret to manage.
import { createHash } from 'node:crypto'
export const conductorKey = (env, day = new Date().toISOString().slice(0, 10)) =>
  createHash('sha256').update(`stride-conductor:${env.SUPABASE_SERVICE_ROLE_KEY}:${day}`).digest('hex')
