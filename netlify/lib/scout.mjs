// Scout: finds fresh job listings for one user.
// Uses the Adzuna job search API when ADZUNA_APP_ID and ADZUNA_APP_KEY are set (free developer account),
// otherwise the bundled sample jobs, so everything still works in a demo.
import { sampleJobs } from '../../src/lib/sampleJobs.js'
import { extractSkills } from '../../src/lib/agents/skills.js'
import { compassCheck } from '../../src/lib/agents/rules.js'

const COUNTRY_NAMES = { us: 'United States', gb: 'United Kingdom', ca: 'Canada', de: 'Germany', au: 'Australia', nl: 'Netherlands', fr: 'France', in: 'India', sg: 'Singapore', nz: 'New Zealand', ie: 'Ireland' }
const INDUSTRY_WORDS = [
  ['Technology', /\b(it|software|tech|developer|engineering|data)\b/i],
  ['Marketing & Media', /(marketing|pr|advertising|media|creative|design)/i],
  ['Finance & Insurance', /(accounting|finance|insurance|banking)/i],
  ['Healthcare', /(health|nursing|medical|pharma|care)/i],
  ['Logistics & Supply Chain', /(logistics|warehouse|supply|transport)/i],
  ['Retail & Consumer', /(retail|sales|hospitality|customer)/i],
  ['Education', /(teach|education|graduate jobs)/i],
  ['Energy', /(energy|oil|gas|utilities|renewable)/i],
  ['Nonprofit & Government', /(charity|voluntary|government|public sector|social work)/i],
]
const AUTH_LABEL = { sponsor: 'Visa sponsorship available', opt: 'OPT / CPT friendly', intl: 'Open to international applicants', none: 'US work authorization required' }

function normalizeAdzuna(r, country) {
  const text = `${r.title} ${r.description || ''}`
  const lower = text.toLowerCase()
  const contract = /intern/i.test(r.title) ? 'Internship'
    : r.contract_type === 'contract' ? 'Contract'
    : r.contract_time === 'part_time' ? 'Part-time' : 'Full-time'
  const job = {
    id: `adz-${r.id}`,
    source: 'Adzuna',
    title: r.title?.replace(/<[^>]+>/g, '') || 'Untitled',
    company: r.company?.display_name || 'Company not listed',
    location: r.location?.display_name || '',
    country: COUNTRY_NAMES[country] || country.toUpperCase(),
    workplace: /\bremote\b/.test(lower) ? 'Remote' : /\bhybrid\b/.test(lower) ? 'Hybrid' : 'On-site',
    contract,
    industry: (INDUSTRY_WORDS.find(([, re]) => re.test(r.category?.label || '')) || ['Technology'])[0],
    salaryMin: Math.round(r.salary_min || 0),
    salaryMax: Math.round(r.salary_max || r.salary_min || 0),
    postedAt: r.created || new Date().toISOString(),
    level: /(intern|graduate|junior|entry|trainee|associate|\bi\b)/i.test(r.title) ? 'Entry level' : 'Not specified',
    url: r.redirect_url,
    repostCount: 0,
    knownSponsor: false,
    description: (r.description || '').replace(/<[^>]+>/g, ''),
    tags: extractSkills(text),
    match: 60,
  }
  job.workAuth = AUTH_LABEL[compassCheck(job).level]
  return job
}

export async function scoutJobs(prefs = {}, env = process.env) {
  const id = env.ADZUNA_APP_ID
  const key = env.ADZUNA_APP_KEY
  if (!id || !key) return { source: 'sample', jobs: sampleJobs.map((j) => ({ ...j, source: 'Sample' })) }

  const country = (env.ADZUNA_COUNTRY || 'us').toLowerCase()
  const roles = String(prefs.roles || '').split(/[,;]/).map((s) => s.trim()).filter(Boolean).slice(0, 3)
  const queries = roles.length ? roles : ['entry level']
  const seen = new Map()
  for (const what of queries) {
    const p = new URLSearchParams({
      app_id: id, app_key: key, results_per_page: '20', what, sort_by: 'date', max_days_old: '3', 'content-type': 'application/json',
    })
    if (prefs.location && !/remote/i.test(prefs.location)) p.set('where', String(prefs.location).slice(0, 80))
    if (prefs.entryLevelOnly !== false) p.set('what_exclude', 'senior lead principal director manager head')
    if (prefs.minSalary) p.set('salary_min', String(Number(prefs.minSalary) || 0))
    try {
      const res = await fetch(`https://api.adzuna.com/v1/api/jobs/${country}/search/1?${p}`, { signal: AbortSignal.timeout(15000) })
      if (!res.ok) { console.warn('Adzuna', res.status); continue }
      const data = await res.json()
      for (const r of data.results || []) if (!seen.has(r.id)) seen.set(r.id, normalizeAdzuna(r, country))
    } catch (e) {
      console.warn('Adzuna error', e.message)
    }
  }
  return { source: 'adzuna', jobs: [...seen.values()] }
}
