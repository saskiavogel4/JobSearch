import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AuthShell from './AuthShell.jsx'
import { useAuth } from '../lib/auth.jsx'

// Supabase signs the user in from the emailed link, then they choose a new password here.
export default function ResetPassword() {
  const { updatePassword } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function onSubmit(e) {
    e.preventDefault()
    if (password.length < 8) return setError('Please use at least 8 characters.')
    try {
      await updatePassword(password)
      navigate('/app')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <AuthShell title="Choose a new password">
      <form onSubmit={onSubmit} className="form">
        <label className="field">
          <span>New password</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn btn-primary btn-block">Save password</button>
      </form>
    </AuthShell>
  )
}
