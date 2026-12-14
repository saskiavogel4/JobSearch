// Data layer. Uses Supabase when configured; falls back to this browser's storage in demo mode.
// Every Supabase table is protected by Row Level Security, so a user can only reach their own rows.
import { supabase, isSupabaseConfigured } from './supabase.js'
import { extractText } from './parseDoc.js'

const demo = !isSupabaseConfigured
const BUCKET = 'documents'
const ls = {
  get: (k, d) => {
    try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d }
  },
  set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
}
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()))

/* ---------- Profile (preferences, theme, notification setting) ---------- */
export async function loadProfile(userId) {
  if (demo) {
    const p = ls.get('stride.profile', { prefs: {}, theme: null, notify_daily: false })
    if (!p.trial_ends_at) { p.trial_ends_at = new Date(Date.now() + 7 * 86400000).toISOString(); ls.set('stride.profile', p) }
    return p
  }
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) throw error
  if (data) return data
  const { data: created, error: e2 } = await supabase.from('profiles').insert({ id: userId }).select().single()
  if (e2) throw e2
  return created
}

/** How many AI drafts the user has used today (server-counted). */
export async function aiUsedToday(userId) {
  if (demo) return 0
  const today = new Date().toISOString().slice(0, 10)
  const { data } = await supabase.from('ai_usage').select('count').eq('user_id', userId).eq('day', today).maybeSingle()
  return data?.count || 0
}

export async function saveProfile(userId, patch) {
  if (demo) {
    const next = { ...ls.get('stride.profile', {}), ...patch }
    ls.set('stride.profile', next)
    return next
  }
  const { data, error } = await supabase.from('profiles').update(patch).eq('id', userId).select().single()
  if (error) throw error
  return data
}

/* ---------- Documents (private storage bucket + metadata table) ---------- */
export const DOC_KINDS = [
  { id: 'resume', label: 'Résumé' },
  { id: 'cv', label: 'CV' },
  { id: 'cover_letter', label: 'Cover letter' },
  { id: 'portfolio', label: 'Portfolio / project' },
  { id: 'certificate', label: 'Certificate' },
  { id: 'transcript', label: 'Transcript' },
  { id: 'other', label: 'Other' },
]
export const ALLOWED_TYPES = {
  'application/pdf': 'PDF',
  'application/msword': 'Word',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word',
  'text/plain': 'Text',
  'image/png': 'Image',
  'image/jpeg': 'Image',
}
export const MAX_BYTES = 10 * 1024 * 1024

export async function listDocuments() {
  if (demo) return ls.get('stride.docs', [])
  const { data, error } = await supabase.from('documents').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function uploadDocument(userId, file, kind) {
  if (!ALLOWED_TYPES[file.type]) throw new Error(`${file.name}: only PDF, Word, text or image files are allowed.`)
  if (file.size > MAX_BYTES) throw new Error(`${file.name} is larger than 10 MB.`)
  const safeName = file.name.replace(/[^\w.\-]+/g, '_').slice(-120)
  const parsed_text = await extractText(file)
  const meta = { kind, name: file.name, size_bytes: file.size, mime_type: file.type, parsed_text }

  if (demo) {
    const doc = { id: uid(), ...meta, file_path: `demo/${safeName}`, created_at: new Date().toISOString(), demo: true }
    ls.set('stride.docs', [doc, ...ls.get('stride.docs', [])])
    return doc
  }
  const path = `${userId}/${uid()}-${safeName}`
  const up = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false })
  if (up.error) throw up.error
  const { data, error } = await supabase.from('documents').insert({ ...meta, file_path: path }).select().single()
  if (error) {
    await supabase.storage.from(BUCKET).remove([path])
    throw error
  }
  return data
}

export async function updateDocumentKind(doc, kind) {
  if (demo) {
    ls.set('stride.docs', ls.get('stride.docs', []).map((d) => (d.id === doc.id ? { ...d, kind } : d)))
    return
  }
  const { error } = await supabase.from('documents').update({ kind }).eq('id', doc.id)
  if (error) throw error
}

export async function deleteDocument(doc) {
  if (demo) {
    ls.set('stride.docs', ls.get('stride.docs', []).filter((d) => d.id !== doc.id))
    return
  }
  const rm = await supabase.storage.from(BUCKET).remove([doc.file_path])
  if (rm.error) throw rm.error
  const { error } = await supabase.from('documents').delete().eq('id', doc.id)
  if (error) throw error
}

// Short-lived private link (60 seconds), so files are never publicly reachable.
export async function openDocument(doc) {
  if (demo) throw new Error('Files are not stored in demo mode. Connect Supabase to keep real files.')
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(doc.file_path, 60)
  if (error) throw error
  window.open(data.signedUrl, '_blank', 'noopener')
}

/* ---------- Applications (the tracking spreadsheet) ---------- */
export const STATUSES = ['Saved', 'Preparing', 'Applied', 'Interviewing', 'Offer', 'Rejected', 'Withdrawn']

export async function listApplications() {
  if (demo) return ls.get('stride.apps', [])
  const { data, error } = await supabase.from('applications').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function addApplication(row) {
  const base = { status: 'Saved', date_added: new Date().toISOString().slice(0, 10), company: '', title: '', ...row }
  if (demo) {
    const rec = { id: uid(), created_at: new Date().toISOString(), ...base }
    ls.set('stride.apps', [rec, ...ls.get('stride.apps', [])])
    return rec
  }
  const { data, error } = await supabase.from('applications').insert(base).select().single()
  if (error) throw error
  return data
}

export async function updateApplication(id, patch) {
  // Empty strings become NULL so date columns stay valid.
  const clean = Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, v === '' && k !== 'company' && k !== 'title' ? null : v]))
  if (demo) {
    ls.set('stride.apps', ls.get('stride.apps', []).map((a) => (a.id === id ? { ...a, ...clean } : a)))
    return
  }
  const { error } = await supabase.from('applications').update(clean).eq('id', id)
  if (error) throw error
}

export async function deleteApplication(id) {
  if (demo) {
    ls.set('stride.apps', ls.get('stride.apps', []).filter((a) => a.id !== id))
    return
  }
  const { error } = await supabase.from('applications').delete().eq('id', id)
  if (error) throw error
}

/* ---------- Push subscriptions ---------- */
export async function savePushSubscription(sub) {
  if (demo) return
  const json = sub.toJSON()
  const { error } = await supabase
    .from('push_subscriptions')
    .upsert({ endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth }, { onConflict: 'endpoint' })
  if (error) throw error
}

export async function removePushSubscription(endpoint) {
  if (demo) return
  await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint)
}
