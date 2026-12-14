import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthShell from './AuthShell.jsx'
import Icon from '../components/Icon.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useTheme } from '../lib/theme.jsx'

export default function SignIn() {
  const { signIn, sendPasswordReset } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { theme } = useTheme()
  const [form, setForm] = useState({ email: '', password: '' })
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await signIn(form)
      navigate(location.state?.from || theme.startPage || '/app')
    } catch (err) {
      setError(err.message === 'Invalid login credentials' ? 'That email and password don’t match. Try again?' : /api key/i.test(err.message) ? 'Sign-in is temporarily unavailable because of a setup problem on our side. Please try again later.' : err.message)
    } finally {
      setBusy(false)
    }
  }

  async function onForgot() {
    setError('')
    if (!form.email) return setError('Type your email above first, then click “Forgot password”.')
    try {
      await sendPasswordReset(form.email)
      setInfo(`If an account exists for ${form.email}, a reset link is on its way.`)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Pick up right where you left off."
      footer={<>New here? <Link to="/signup">Create an account</Link></>}
    >
      <form onSubmit={onSubmit} className="form">
        <label className="field">
          <span>Email</span>
          <input type="email" required value={form.email} onChange={set('email')} placeholder="you@email.com" autoComplete="email" />
        </label>
        <label className="field">
          <span className="row between">Password
            <button type="button" className="link-btn" onClick={onForgot}>Forgot password?</button>
          </span>
          <div className="input-with-btn">
            <input type={show ? 'text' : 'password'} required value={form.password} onChange={set('password')} autoComplete="current-password" />
            <button type="button" className="icon-btn" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
              <Icon name="eye" size={17} />
            </button>
          </div>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        {info && <p className="ok">{info}</p>}
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </AuthShell>
  )
}
