import { useEffect, useState } from 'react'
import { sampleJobs } from './sampleJobs.js'

// Loads jobs from the Netlify Function; falls back to bundled samples in plain `vite dev`.
export function useJobs() {
  const [jobs, setJobs] = useState(sampleJobs)
  useEffect(() => {
    fetch('/.netlify/functions/jobs')
      .then((r) => (r.ok && r.headers.get('content-type')?.includes('json') ? r.json() : null))
      .then((d) => d?.jobs && setJobs(d.jobs))
      .catch(() => {})
  }, [])
  return jobs
}

const SAVED_KEY = 'stride.savedJobs'
export function useSavedJobs() {
  const [saved, setSaved] = useState(() => JSON.parse(localStorage.getItem(SAVED_KEY) || '[]'))
  const toggle = (id) => {
    setSaved((s) => {
      const next = s.includes(id) ? s.filter((x) => x !== id) : [...s, id]
      localStorage.setItem(SAVED_KEY, JSON.stringify(next))
      return next
    })
  }
  return [saved, toggle]
}
