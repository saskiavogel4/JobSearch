// Placeholder job feed. Later this function will call real job APIs (e.g. Adzuna, USAJOBS)
// with server-side keys from Netlify env vars and filter by the user's saved preferences.
import { sampleJobs } from '../../src/lib/sampleJobs.js'

export default async (req) => {
  const url = new URL(req.url)
  const q = (url.searchParams.get('q') || '').toLowerCase()
  const jobs = q
    ? sampleJobs.filter((j) => `${j.title} ${j.company} ${j.tags.join(' ')}`.toLowerCase().includes(q))
    : sampleJobs
  return Response.json({ source: 'sample', jobs })
}
