import { useEffect, useMemo, useState } from 'react'
import { sampleJobs } from './sampleJobs.js'
import { listScoutedJobs } from './agents/client.js'

// Jobs for you: what Scout has found for this user first, then the shared job feed
// (the Netlify Function, or the bundled samples in plain `vite dev`).
export function useJobs() {
  const [base, setBase] = useState(sampleJobs)
  const [scouted, setScouted] = useState([])
  useEffect(() => {
    fetch('/.netlify/functions/jobs')
      .then((r) => (r.ok && r.headers.get('content-type')?.includes('json') ? r.json() : null))
      .then((d) => d?.jobs && setBase(d.jobs))
      .catch(() => {})
    listScoutedJobs().then(setScouted).catch(() => {})
  }, [])
  return useMemo(() => {
    const ids = new Set(scouted.map((j) => j.id))
    return [...scouted, ...base.filter((j) => !ids.has(j.id))]
  }, [base, scouted])
}
