import { useEffect, useMemo, useState } from 'react'
import { sampleJobs } from './sampleJobs.js'
import { listScoutedJobs } from './agents/client.js'

export const JOBS_UPDATED = 'stride:jobs-updated'
const isReal = (j) => j.source && j.source !== 'Sample'

// Jobs for you: the real jobs the background search has found for this user. Until it has found
// some (no job search keys yet, or the first search hasn't run), the bundled sample jobs fill in.
export function useJobs() {
  const [base, setBase] = useState(sampleJobs)
  const [scouted, setScouted] = useState([])
  useEffect(() => {
    fetch('/.netlify/functions/jobs')
      .then((r) => (r.ok && r.headers.get('content-type')?.includes('json') ? r.json() : null))
      .then((d) => d?.jobs && setBase(d.jobs))
      .catch(() => {})
    const load = () => listScoutedJobs().then(setScouted).catch(() => {})
    load()
    window.addEventListener(JOBS_UPDATED, load)
    return () => window.removeEventListener(JOBS_UPDATED, load)
  }, [])
  return useMemo(() => {
    const real = scouted.filter(isReal)
    if (real.length) return real
    const ids = new Set(scouted.map((j) => j.id))
    return [...scouted, ...base.filter((j) => !ids.has(j.id))]
  }, [base, scouted])
}
