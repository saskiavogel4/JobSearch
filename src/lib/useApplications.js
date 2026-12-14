import { useCallback, useEffect, useState } from 'react'
import { addApplication, deleteApplication, listApplications, updateApplication } from './db.js'

// Shared hook for the tracking spreadsheet and the "Add to tracker" buttons.
export function useApplications() {
  const [apps, setApps] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(() => {
    setLoading(true)
    return listApplications()
      .then(setApps)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { refresh() }, [refresh])

  async function add(row) {
    const rec = await addApplication(row)
    setApps((a) => [rec, ...a])
    return rec
  }
  function patchLocal(id, patch) {
    setApps((a) => a.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }
  async function save(id, patch) {
    patchLocal(id, patch)
    try {
      await updateApplication(id, patch)
    } catch (e) {
      setError(e.message)
    }
  }
  async function remove(id) {
    setApps((a) => a.filter((r) => r.id !== id))
    await deleteApplication(id).catch((e) => setError(e.message))
  }
  async function addJob(job) {
    if (apps.some((a) => a.job_ref === job.id)) return null
    return add({
      company: job.company,
      title: job.title,
      job_url: job.url,
      location: `${job.location} · ${job.workplace}`,
      salary: `$${Math.round(job.salaryMin / 1000)}k – $${Math.round(job.salaryMax / 1000)}k`,
      contract: job.contract,
      source: 'Stride',
      job_ref: job.id,
      job_description: job.description || null,
      // Fantastic.jobs sometimes names the hiring manager in the posting itself.
      contact: job.hiringManager ? `${job.hiringManager} (hiring manager, named in the posting)` : null,
    })
  }

  return { apps, loading, error, setError, add, addJob, save, patchLocal, remove, refresh }
}
