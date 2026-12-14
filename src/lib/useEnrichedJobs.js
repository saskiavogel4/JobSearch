import { useEffect, useMemo, useState } from 'react'
import { useJobs } from './useJobs.js'
import { listDocuments } from './db.js'
import { useAuth } from './auth.jsx'
import { ghostSignals, matchJob, salaryInsight, userSkillText, visaInfo } from './insights.js'

// Jobs with personal match score, missing skills, visa info, ghost-job signals and salary insight.
export function useEnrichedJobs() {
  const jobs = useJobs()
  const { prefs } = useAuth()
  const [docs, setDocs] = useState([])
  useEffect(() => { listDocuments().then(setDocs).catch(() => {}) }, [])

  return useMemo(() => {
    const skills = userSkillText(docs, prefs)
    return jobs.map((j) => {
      const m = matchJob(j, skills, prefs)
      return { ...j, match: m.score, insight: { ...m, ghost: ghostSignals(j), visa: visaInfo(j), salary: salaryInsight(j, jobs) } }
    })
  }, [jobs, docs, prefs])
}
