import Brand from '../components/Brand.jsx'
import { useAuth } from '../lib/auth.jsx'

export default function AuthShell({ title, subtitle, children, footer }) {
  const { demo } = useAuth()
  return (
    <div className="auth-page">
      <div className="auth-side">
        <Brand />
        <blockquote>
          “I spend about two hours a day just <em>finding</em> things worth applying to.
          If something could show me the 10 jobs that actually fit me, I would cry with relief.”
          <cite>Maya, marketing graduate</cite>
        </blockquote>
      </div>
      <div className="auth-main">
        <div className="auth-card">
          <h1>{title}</h1>
          {subtitle && <p className="muted">{subtitle}</p>}
          {demo && (
            <div className="notice">
              Accounts aren't connected yet, so this runs as a demo. Anything you enter stays in this browser.
            </div>
          )}
          {children}
        </div>
        {footer && <p className="auth-footer">{footer}</p>}
      </div>
    </div>
  )
}
