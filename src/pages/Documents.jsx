import { useEffect, useRef, useState } from 'react'
import Icon from '../components/Icon.jsx'
import { useAuth } from '../lib/auth.jsx'
import {
  ALLOWED_TYPES, DOC_KINDS, MAX_BYTES, deleteDocument, listDocuments, openDocument, updateDocumentKind, uploadDocument,
} from '../lib/db.js'

const kindLabel = (id) => DOC_KINDS.find((k) => k.id === id)?.label || 'Other'
const size = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)
const guessKind = (name) => {
  const n = name.toLowerCase()
  if (/cover/.test(n)) return 'cover_letter'
  if (/\bcv\b|curriculum/.test(n)) return 'cv'
  if (/resume|résumé/.test(n)) return 'resume'
  if (/transcript/.test(n)) return 'transcript'
  if (/cert/.test(n)) return 'certificate'
  if (/portfolio|capstone|project/.test(n)) return 'portfolio'
  return null
}

export default function Documents() {
  const { user, demo } = useAuth()
  const [docs, setDocs] = useState([])
  const [kind, setKind] = useState('resume')
  const [busy, setBusy] = useState(false)
  const [drag, setDrag] = useState(false)
  const [error, setError] = useState('')
  const [confirmId, setConfirmId] = useState(null)
  const input = useRef(null)

  useEffect(() => { listDocuments().then(setDocs).catch((e) => setError(e.message)) }, [])

  async function handleFiles(files) {
    setError('')
    setBusy(true)
    for (const f of files) {
      try {
        const doc = await uploadDocument(user.id, f, guessKind(f.name) || kind)
        setDocs((d) => [doc, ...d])
      } catch (e) {
        setError(e.message)
      }
    }
    setBusy(false)
    if (input.current) input.current.value = ''
  }

  async function onDelete(doc) {
    setConfirmId(null)
    try {
      await deleteDocument(doc)
      setDocs((d) => d.filter((x) => x.id !== doc.id))
    } catch (e) {
      setError(e.message)
    }
  }

  async function onKind(doc, k) {
    setDocs((d) => d.map((x) => (x.id === doc.id ? { ...x, kind: k } : x)))
    await updateDocumentKind(doc, k).catch((e) => setError(e.message))
  }

  const grouped = DOC_KINDS.map((k) => ({ ...k, items: docs.filter((d) => d.kind === k.id) })).filter((g) => g.items.length)

  return (
    <div className="stack-lg">
      <section className="page-head">
        <h1>My documents</h1>
        <p className="muted">Upload your résumé, CV and anything else that shows what you can do. Job matching and tailoring use only what's here, so nothing is ever invented.</p>
      </section>

      <div
        className={`dropzone card ${drag ? 'drag' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); handleFiles([...e.dataTransfer.files]) }}
      >
        <Icon name="upload" size={28} />
        <h3>{busy ? 'Uploading…' : 'Drag files here, or choose them'}</h3>
        <p className="muted small">PDF, Word, text or image · up to {MAX_BYTES / 1048576} MB each</p>
        <div className="row gap-sm center">
          <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Document type" className="select-pill">
            {DOC_KINDS.map((k) => <option key={k.id} value={k.id}>Upload as: {k.label}</option>)}
          </select>
          <button className="btn btn-primary" onClick={() => input.current?.click()} disabled={busy}>
            <Icon name="upload" size={16} />Choose files
          </button>
        </div>
        <input ref={input} type="file" multiple hidden accept={Object.keys(ALLOWED_TYPES).join(',')} onChange={(e) => handleFiles([...e.target.files])} />
        {demo && <p className="notice small">Demo mode: only the file names are kept in this browser, not the files.</p>}
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      {grouped.length === 0 ? (
        <div className="card empty">
          <Icon name="file" size={28} />
          <h3>No documents yet</h3>
          <p className="muted">Start with your résumé. You can add your CV, capstone project, certificates and transcripts later.</p>
        </div>
      ) : (
        grouped.map((g) => (
          <section key={g.id} className="stack">
            <h2>{g.label} <span className="muted small">({g.items.length})</span></h2>
            <div className="card doc-list">
              {g.items.map((d) => (
                <div key={d.id} className="doc-row">
                  <span className="feature-icon"><Icon name="file" /></span>
                  <div className="doc-info">
                    <strong>{d.name}</strong>
                    <span className="muted small">{ALLOWED_TYPES[d.mime_type] || 'File'} · {size(d.size_bytes || 0)} · added {new Date(d.created_at).toLocaleDateString()}</span>
                  </div>
                  <select value={d.kind} onChange={(e) => onKind(d, e.target.value)} className="select-pill small" aria-label="Change type">
                    {DOC_KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
                  </select>
                  <button className="icon-btn" title="Open" aria-label={`Open ${d.name}`} onClick={() => openDocument(d).catch((e) => setError(e.message))}>
                    <Icon name="download" />
                  </button>
                  {confirmId === d.id ? (
                    <span className="row gap-xs">
                      <button className="btn btn-danger small" onClick={() => onDelete(d)}>Delete</button>
                      <button className="btn btn-ghost small" onClick={() => setConfirmId(null)}>Keep</button>
                    </span>
                  ) : (
                    <button className="icon-btn" title="Delete" aria-label={`Delete ${d.name}`} onClick={() => setConfirmId(d.id)}>
                      <Icon name="trash" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))
      )}

      <section className="card security">
        <span className="feature-icon"><Icon name="lock" /></span>
        <div className="stack-sm">
          <h2>How your documents are protected</h2>
          <ul className="plain-list">
            <li>Files are stored in a <strong>private</strong> storage space. There are no public links.</li>
            <li>Database rules make sure only <strong>you</strong> can see, open or delete your files, even if someone guesses a file name.</li>
            <li>When you open a file, we create a link that <strong>expires after 60 seconds</strong>.</li>
            <li>Everything is encrypted in transit (HTTPS) and at rest by our storage provider.</li>
            <li>Delete a file and it's gone from storage right away.</li>
          </ul>
        </div>
      </section>
    </div>
  )
}
