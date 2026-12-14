import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout.jsx'
import Protected from './components/Protected.jsx'
import Landing from './pages/Landing.jsx'
import SignUp from './pages/SignUp.jsx'
import SignIn from './pages/SignIn.jsx'
import ResetPassword from './pages/ResetPassword.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Jobs from './pages/Jobs.jsx'
import Documents from './pages/Documents.jsx'
import Tracker from './pages/Tracker.jsx'
import Settings from './pages/Settings.jsx'
import Progress from './pages/Progress.jsx'
import MockInterview from './pages/MockInterview.jsx'
import Agents from './pages/Agents.jsx'
import Extension from './pages/Extension.jsx'
import { useAuth } from './lib/auth.jsx'
import { useTheme } from './lib/theme.jsx'

function PublicOnly({ children }) {
  const { user, loading } = useAuth()
  const { theme } = useTheme()
  if (loading) return null
  return user ? <Navigate to={theme.startPage || '/app'} replace /> : children
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/signup" element={<PublicOnly><SignUp /></PublicOnly>} />
      <Route path="/signin" element={<PublicOnly><SignIn /></PublicOnly>} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/app" element={<Protected><AppLayout /></Protected>}>
        <Route index element={<Dashboard />} />
        <Route path="jobs" element={<Jobs />} />
        <Route path="documents" element={<Documents />} />
        <Route path="tracker" element={<Tracker />} />
        <Route path="account" element={<Settings />} />
        <Route path="settings" element={<Navigate to="/app/account" replace />} />
        <Route path="progress" element={<Progress />} />
        <Route path="interview" element={<MockInterview />} />
        <Route path="agents" element={<Agents />} />
        <Route path="extension" element={<Extension />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
