// Scout: finds fresh job listings for one user. Sources, in order:
//   1. Fantastic.jobs (FANTASTIC_JOBS_API_KEY): jobs from company career sites, refreshed hourly, with AI-enriched fields.
//   2. Adzuna (ADZUNA_APP_ID + ADZUNA_APP_KEY).
//   3. The bundled sample jobs, so everything still works in a demo.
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

/* ---------- Fantastic.jobs ---------- */
const US_STATES = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' }
const COUNTRY_ALIASES = { us: 'United States', usa: 'United States', uk: 'United Kingdom', uae: 'United Arab Emirates' }

/** Fantastic.jobs needs full place names: "Columbus, OH" becomes "Columbus" in "Ohio, United States". */
export function fantasticLocation(raw, fallback = 'United States') {
  const text = String(raw || '').trim()
  if (!text || /^remote/i.test(text)) return fallback
  const parts = text.split(',').map((x) => x.trim()).filter(Boolean)
  const last = parts[parts.length - 1]
  if (parts.length >= 2 && US_STATES[last.toUpperCase()]) return `${US_STATES[last.toUpperCase()]}, United States`
  if (parts.length === 1 && US_STATES[last.toUpperCase()]) return `${US_STATES[last.toUpperCase()]}, United States`
  if (Object.values(US_STATES).some((st) => st.toLowerCase() === last.toLowerCase())) return `${last}, United States`
  return COUNTRY_ALIASES[last.toLowerCase()] || last
}

const CONTRACTS = { FULL_TIME: 'Full-time', PART_TIME: 'Part-time', CONTRACTOR: 'Contract', TEMPORARY: 'Temporary', PER_DIEM: 'Temporary', INTERN: 'Internship' }
const PER_YEAR = { HOUR: 2080, DAY: 260, WEEK: 52, MONTH: 12, YEAR: 1 }
const TAXONOMY_TO_INDUSTRY = [
  ['Technology', /technology|software|data|engineering|it\b/i],
  ['Marketing & Media', /marketing|media|creative|design|communications|sales/i],
  ['Finance & Insurance', /finance|accounting|insurance|banking/i],
  ['Healthcare', /health|medical|care|pharma/i],
  ['Logistics & Supply Chain', /logistics|supply|transport|operations|manufacturing/i],
  ['Retail & Consumer', /retail|consumer|hospitality|customer/i],
  ['Education', /education|teaching|training/i],
  ['Energy', /energy|utilities|environment/i],
  ['Nonprofit & Government', /government|public|non-?profit|social/i],
]

function normalizeFantastic(r) {
  const unit = PER_YEAR[r.ai_salary_unit_text] || 1
  const lo = (r.ai_salary_min_value ?? r.ai_salary_value ?? 0) * unit
  const hi = (r.ai_salary_max_value ?? r.ai_salary_value ?? 0) * unit
  const arrangement = r.ai_work_arrangement || (r.location_type === 'TELECOMMUTE' ? 'Remote Solely' : '')
  const types = r.ai_employment_type || []
  const description = (r.description_text || r.ai_core_responsibilities || '').slice(0, 6000)
  const taxonomy = (r.ai_taxonomies_a || [])[0] || ''
  const location = (r.locations_normalized || [])[0] || (r.locations_alt || [])[0] || (arrangement.startsWith('Remote') ? 'Remote' : '')
  const job = {
    id: `fj-${r.id}`,
    source: 'Fantastic.jobs',
    title: r.title || 'Untitled',
    company: r.organization || 'Company not listed',
    location,
    country: location.split(',').pop().trim() || 'International',
    workplace: arrangement.startsWith('Remote') ? 'Remote' : arrangement === 'Hybrid' ? 'Hybrid' : 'On-site',
    contract: CONTRACTS[types.find((t) => CONTRACTS[t])] || 'Full-time',
    industry: (TAXONOMY_TO_INDUSTRY.find(([, re]) => re.test(taxonomy)) || ['Technology'])[0],
    salaryMin: Math.round(lo),
    salaryMax: Math.round(hi || lo),
    salaryCurrency: r.ai_salary_currency || 'USD',
    postedAt: (r.date_posted || r.date_created || new Date().toISOString()).replace(/(\.\d+)?$/, '').concat(/Z|[+-]\d\d:?\d\d$/.test(r.date_posted || '') ? '' : 'Z'),
    level: types.includes('INTERN') ? 'Internship' : r.ai_experience_level === '0-2' ? 'Entry level' : r.ai_experience_level ? `${r.ai_experience_level} years` : 'Not specified',
    url: r.url,
    repostCount: 0,
    knownSponsor: false,
    description: description || `${r.ai_core_responsibilities || ''} ${r.ai_requirements_summary || ''}`.trim(),
    summary: r.ai_core_responsibilities || '',
    requirements: r.ai_requirements_summary || '',
    tags: (r.ai_key_skills || []).slice(0, 6).length ? r.ai_key_skills.slice(0, 6) : extractSkills(`${r.title} ${description}`),
    hiringManager: r.ai_hiring_manager_name || '',
    match: 60,
  }
  job.workAuth = r.ai_visa_sponsorship ? AUTH_LABEL.sponsor : AUTH_LABEL[compassCheck(job).level]
  return job
}

async function fantasticJobs(prefs, env) {
  const roles = String(prefs.roles || '').split(/[,;]/).map((x) => x.trim().replace(/"/g, '')).filter(Boolean).slice(0, 4)
  const p = new URLSearchParams({
    time_frame: '24h',
    limit: String(Math.min(100, Math.max(5, Number(env.FANTASTIC_JOBS_LIMIT) || 20))),
    description_format: 'text',
    location: fantasticLocation(prefs.location, env.FANTASTIC_JOBS_LOCATION || 'United States'),
  })
  if (roles.length) p.set('title', roles.map((r) => (r.includes(' ') ? `"${r}"` : r)).join(' OR '))
  if (prefs.entryLevelOnly !== false) p.set('ai_experience_level', '0-2')
  if (prefs.candidateType === 'intl_worker') p.set('ai_visa_sponsorship', 'only')
  // The API asks for %20 rather than + for spaces.
  const res = await fetch(`https://data.fantastic.jobs/v1/active-ats?${String(p).replace(/\+/g, '%20')}`, {
    headers: { Authorization: `Bearer ${env.FANTASTIC_JOBS_API_KEY}` },
    signal: AbortSignal.timeout(25000),
  })
  if (!res.ok) throw new Error(`Fantastic.jobs ${res.status}: ${(await res.text()).slice(0, 200)}`)
  const data = await res.json()
  return (Array.isArray(data) ? data : []).map(normalizeFantastic)
}

export async function scoutJobs(prefs = {}, env = process.env) {
  if (env.FANTASTIC_JOBS_API_KEY) {
    try {
      return { source: 'fantastic', jobs: await fantasticJobs(prefs, env) }
    } catch (e) {
      console.warn(e.message) // fall through to the next source
    }
  }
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
