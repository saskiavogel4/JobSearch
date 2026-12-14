// Reads job details from the current tab (JobPosting structured data when the site provides it),
// lets the user edit them, then opens Stride with the details in the URL fragment
// (the fragment is never sent to any server).
const DEFAULT_SITE = 'https://jobsearch26.netlify.app'
const $ = (id) => document.getElementById(id)

function scrape() {
  const out = { url: location.href, title: '', company: '', location: '', salary: '', description: '' }
  const flat = (x) => (Array.isArray(x) ? x : [x])
  for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const data = JSON.parse(s.textContent)
      const items = flat(data['@graph'] || data)
      const job = items.find((i) => i && flat(i['@type']).includes('JobPosting'))
      if (job) {
        out.title = job.title || ''
        out.company = job.hiringOrganization?.name || ''
        const addr = flat(job.jobLocation)[0]?.address
        out.location = addr
          ? [addr.addressLocality, addr.addressRegion, addr.addressCountry?.name || addr.addressCountry].filter(Boolean).join(', ')
          : job.jobLocationType === 'TELECOMMUTE' ? 'Remote' : ''
        const v = job.baseSalary?.value
        if (v) out.salary = [v.minValue, v.maxValue].filter(Boolean).map((n) => `$${Math.round(n / 1000)}k`).join(' – ') || (v.value ? `$${v.value}` : '')
        const tmp = new DOMParser().parseFromString(job.description || '', 'text/html')
        out.description = (tmp.body.textContent || '').trim()
        break
      }
    } catch {}
  }
  if (!out.title) out.title = document.querySelector('h1')?.textContent.trim() || document.title
  if (!out.company) out.company = document.querySelector('meta[property="og:site_name"]')?.content || ''
  if (!out.description) out.description = (document.querySelector('meta[name="description"]')?.content || '').trim()
  return out
}

let pageUrl = ''
chrome.tabs.query({ active: true, currentWindow: true }, async ([tab]) => {
  try {
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: scrape })
    pageUrl = result.url
    for (const k of ['title', 'company', 'location', 'salary']) $(k).value = (result[k] || '').slice(0, 200)
    $('description').value = (result.description || '').slice(0, 3000)
  } catch {
    pageUrl = tab.url || ''
    $('title').value = tab.title || ''
  }
})

$('save').addEventListener('click', async () => {
  const { site } = await chrome.storage.sync.get({ site: DEFAULT_SITE })
  const data = {
    title: $('title').value,
    company: $('company').value,
    location: $('location').value,
    salary: $('salary').value,
    job_description: $('description').value,
    job_url: pageUrl,
  }
  const hash = encodeURIComponent(JSON.stringify(data))
  chrome.tabs.create({ url: `${site.replace(/\/$/, '')}/app/tracker#add=${hash}` })
  window.close()
})
