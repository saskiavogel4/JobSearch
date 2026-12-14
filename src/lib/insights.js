// Job insights computed in the browser from the user's own documents and preferences.
// Nothing here is sent anywhere.

const norm = (s) => (s || '').toLowerCase()

/** Skills the user has: from uploaded document text plus skills they typed in. */
export function userSkillText(docs = [], prefs = {}) {
  return norm([...(docs || []).map((d) => d.parsed_text || ''), (prefs.skills || []).join(' '), prefs.roles || ''].join(' \n '))
}

/** Match score 0–100 and the job's skills the user is missing. */
export function matchJob(job, skillText, prefs = {}) {
  const hasProfile = skillText.trim().length > 20
  const tags = job.tags || []
  const have = tags.filter((t) => skillText.includes(norm(t)))
  const missing = tags.filter((t) => !skillText.includes(norm(t)))
  const skillScore = tags.length ? have.length / tags.length : 0.5

  const roles = norm(prefs.roles).split(/[,;/]/).map((r) => r.trim()).filter(Boolean)
  const titleWords = norm(job.title)
  const roleScore = roles.length
    ? Math.max(...roles.map((r) => { const w = r.split(/\s+/).filter((x) => x.length > 2); return w.length ? w.filter((x) => titleWords.includes(x)).length / w.length : 0 }))
    : 0.5

  const wp = prefs.workplace?.length ? (prefs.workplace.includes(job.workplace) ? 1 : 0.2) : 0.7
  const loc = prefs.location ? (norm(job.location).includes(norm(prefs.location).split(',')[0].trim()) || job.workplace === 'Remote' ? 1 : 0.3) : 0.7
  const sal = prefs.minSalary ? (job.salaryMax >= Number(prefs.minSalary) ? 1 : 0.2) : 0.7

  if (!hasProfile && !roles.length) return { score: job.match, have, missing, personalized: false }
  const score = Math.round(100 * (0.45 * skillScore + 0.2 * roleScore + 0.12 * wp + 0.11 * loc + 0.12 * sal))
  return { score: Math.max(5, Math.min(99, score)), have, missing, personalized: true }
}

/** Ghost job detector: warns about postings that may not be real or active. */
export function ghostSignals(job) {
  const reasons = []
  const age = (Date.now() - new Date(job.postedAt).getTime()) / 86400000
  if (age > 30) reasons.push(`Posted ${Math.floor(age)} days ago`)
  if ((job.repostCount || 0) >= 3) reasons.push(`Reposted ${job.repostCount} times`)
  if (!job.salaryMin && !job.salaryMax) reasons.push('No salary listed')
  if (/wear many hats|fast-paced|rockstar|ninja/i.test(job.description || '')) reasons.push('Vague description')
  const risk = reasons.length >= 2 || age > 45 ? 'high' : reasons.length === 1 ? 'some' : 'low'
  return { risk, reasons }
}

/** Visa info for international students and workers. */
export function visaInfo(job) {
  if (job.knownSponsor || job.workAuth === 'Visa sponsorship available') return { level: 'sponsor', label: job.knownSponsor ? 'Known visa sponsor' : 'Sponsorship offered' }
  if (job.workAuth === 'OPT / CPT friendly') return { level: 'opt', label: 'OPT / CPT friendly' }
  if (job.workAuth === 'Open to international applicants') return { level: 'intl', label: 'Open internationally' }
  return { level: 'none', label: 'Local work authorization needed' }
}

/** Salary insight: where this job's pay sits among similar jobs (same field or contract) in the current results. */
export function salaryInsight(job, allJobs) {
  const similar = allJobs.filter((j) => j.id !== job.id && (j.industry === job.industry || j.contract === job.contract) && j.salaryMax)
  if (similar.length < 2) return null
  const mids = similar.map((j) => (j.salaryMin + j.salaryMax) / 2).sort((a, b) => a - b)
  const median = mids[Math.floor(mids.length / 2)]
  const mine = (job.salaryMin + job.salaryMax) / 2
  const diff = Math.round(((mine - median) / median) * 100)
  return {
    median,
    diff,
    count: similar.length,
    text: diff >= 5 ? `${diff}% above similar jobs` : diff <= -5 ? `${Math.abs(diff)}% below similar jobs` : 'About average for similar jobs',
    tip: diff <= -5
      ? 'Pay is on the low side. It is reasonable to ask whether there is flexibility, citing the typical range.'
      : 'When an offer comes, it is still normal to ask, politely, whether the salary has any flexibility.',
  }
}
