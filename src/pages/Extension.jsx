import Icon from '../components/Icon.jsx'

export default function Extension() {
  return (
    <div className="stack-lg">
      <section className="page-head">
        <h1>Browser extension</h1>
        <p className="muted">Found a job on LinkedIn, Indeed or a company website? Save it to your tracker in two clicks.</p>
      </section>
      <section className="card stack">
        <h2>Install it (Chrome, Edge or Brave)</h2>
        <ol className="plain-list">
          <li><a href="/stride-extension.zip" download className="link">Download the extension</a> and unzip it.</li>
          <li>Open <code>chrome://extensions</code> and switch on <strong>Developer mode</strong> (top right).</li>
          <li>Click <strong>Load unpacked</strong> and choose the unzipped <code>stride-extension</code> folder.</li>
          <li>Pin the Stride icon in your toolbar.</li>
        </ol>
        <div><a href="/stride-extension.zip" download className="btn btn-primary"><Icon name="download" size={16} />Download extension</a></div>
      </section>
      <section className="card stack">
        <h2>Use it</h2>
        <ol className="plain-list">
          <li>Open any job posting.</li>
          <li>Click the Stride icon. It fills in the title, company, location, salary and description when the site provides them. You can edit anything.</li>
          <li>Click <strong>Open in my tracker</strong>, check the details, and confirm. The job lands in your tracker, ready for interview prep.</li>
        </ol>
        <p className="muted small"><Icon name="lock" size={14} /> The extension reads a page only when you click it, and asks before saving anything.</p>
      </section>
    </div>
  )
}
