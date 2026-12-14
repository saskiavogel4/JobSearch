import { Link } from 'react-router-dom'
import Brand from '../components/Brand.jsx'
import Icon from '../components/Icon.jsx'
import { APP_NAME, TAGLINE } from '../config.js'

const features = [
  {
    icon: 'search',
    title: 'Jobs that actually fit',
    text: 'Tell us your roles, location, remote preference and salary once. Get a short, honest list of real entry-level jobs every day.',
  },
  {
    icon: 'sparkle',
    title: 'Tailoring that sounds like you',
    text: 'Résumé and cover letter drafts built only from your own experience, in a clean ATS-friendly format. You always review before sending.',
  },
  {
    icon: 'file',
    title: 'Everything in one place',
    text: 'Keep your résumé, CV, portfolio and certificates together, and see exactly what you sent to each company.',
  },
  {
    icon: 'list',
    title: 'Progress you can see',
    text: 'Track every application, get a nudge when it is time to follow up, and celebrate the small wins along the way.',
  },
]

export default function Landing() {
  return (
    <div className="landing">
      <header className="landing-nav">
        <Brand />
        <div className="row gap-sm">
          <Link to="/signin" className="btn btn-ghost">Sign in</Link>
          <Link to="/signup" className="btn btn-primary">Try free for 7 days</Link>
        </div>
      </header>

      <section className="hero">
        <span className="pill">Built for recent graduates</span>
        <h1>The job market is hard.<br /><span className="accent-text">Your search doesn't have to be.</span></h1>
        <p className="lead">
          {TAGLINE} {APP_NAME} finds roles that match what you want, helps you tailor every application
          honestly, and keeps track of it all, so you can spend your energy on the parts that matter.
        </p>
        <div className="row gap-sm center">
          <Link to="/signup" className="btn btn-primary btn-lg">Start your 7-day free trial</Link>
          <Link to="/signin" className="btn btn-ghost btn-lg">I already have an account</Link>
        </div>
        <p className="reassure"><Icon name="heart" size={15} /> If you've sent 100 applications and heard nothing back, it's not just you.</p>
      </section>

      <section className="feature-grid">
        {features.map((f) => (
          <div key={f.title} className="card feature">
            <span className="feature-icon"><Icon name={f.icon} size={20} /></span>
            <h3>{f.title}</h3>
            <p className="muted">{f.text}</p>
          </div>
        ))}
      </section>

      <footer className="landing-footer muted">
        <span>© {new Date().getFullYear()} {APP_NAME}</span>
        <span><Icon name="shield" size={14} /> Your documents are private to your account.</span>
      </footer>
    </div>
  )
}
