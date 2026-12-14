import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell from './AuthShell.jsx'
import Icon from '../components/Icon.jsx'
import { useAuth } from '../lib/auth.jsx'

export default function SignUp() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [sentTo, setSentTo] = useState('')

  const strongEnough = form.password.length >= 8
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    if (!strongEnough) return setError('Please use at least 8 characters for your password.')
    setBusy(true)
    try {
      const res = await signUp(form)
      if (res?.needsConfirmation) setSentTo(form.email)
      else navigate('/app')
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  if (sentTo) {
    return (
      <AuthShell title="Check your email" footer={<Link to="/signin">Back to sign in</Link>}>
        <div className="success-box">
          <Icon name="check" size={22} />
          <p>We sent a confirmation link to <strong>{sentTo}</strong>. Click it to activate your account, then sign in.</p>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="7 days free, including up to 7 AI tailorings a day. No credit card."
      footer={<>Already have an account? <Link to="/signin">Sign in</Link></>}
    >
      <form onSubmit={onSubmit} className="form">
        <label className="field">
          <span>Your name</span>
          <input value={form.fullName} onChange={set('fullName')} placeholder="Alex Rivera" autoComplete="name" />
        </label>
        <label className="field">
          <span>Email</span>
          <input type="email" required value={form.email} onChange={set('email')} placeholder="you@email.com" autoComplete="email" />
        </label>
        <label className="field">
          <span>Password</span>
          <div className="input-with-btn">
            <input
              type={show ? 'text' : 'password'}
              required
              value={form.password}
              onChange={set('password')}
              placeholder="At least 8 characters"
              autoComplete="new-password"
            />
            <button type="button" className="icon-btn" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
              <Icon name="eye" size={17} />
            </button>
          </div>
          <small className={strongEnough ? 'ok' : 'muted'}>
            {strongEnough ? '✓ Looks good' : '8 or more characters'}
          </small>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  )
}
