import Icon from '../components/Icon.jsx'

const kinds = [
  { name: 'Résumé', hint: 'Your main one-page résumé. PDF or Word.' },
  { name: 'CV', hint: 'A longer academic or full-history version, if you have one.' },
  { name: 'Portfolio & projects', hint: 'Capstone reports, case studies, writing samples.' },
  { name: 'Certificates & transcripts', hint: 'Anything that proves a skill or a grade.' },
]

export default function Documents() {
  return (
    <div className="stack-lg">
      <section className="page-head">
        <h1>My documents</h1>
        <p className="muted">
          Everything here helps tailoring pull real, specific details about you. Nothing is ever invented.
        </p>
      </section>
      <div className="dropzone card">
        <Icon name="upload" size={28} />
        <h3>Drop files here to upload</h3>
        <p className="muted">PDF or Word, up to 10 MB each. Private to your account.</p>
        <button className="btn btn-soft" disabled>Uploading arrives in the next release</button>
      </div>
      <div className="grid-2">
        {kinds.map((k) => (
          <div key={k.name} className="card doc-kind">
            <span className="feature-icon"><Icon name="file" /></span>
            <div>
              <h3>{k.name}</h3>
              <p className="muted">{k.hint}</p>
            </div>
            <span className="pill">Empty</span>
          </div>
        ))}
      </div>
    </div>
  )
}
