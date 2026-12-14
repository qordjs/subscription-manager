import { useEffect, useState } from 'react'
import { AppShell } from '@astryxdesign/core/AppShell'
import { Layout, LayoutContent } from '@astryxdesign/core/Layout'
import { Navigate, Route, Routes, useNavigate } from 'react-router'
import { getMe } from './api/auth'
import { ApiError, setUnauthenticatedHandler } from './api/client'
import { LoadError } from './components/LoadError'
import { Loading } from './components/Loading'
import { LoginPage } from './pages/LoginPage'
import { MonthlySummaryPage } from './pages/MonthlySummaryPage'
import { SignupPage } from './pages/SignupPage'
import { SubscriptionCreatePage } from './pages/SubscriptionCreatePage'
import { SubscriptionDetailPage } from './pages/SubscriptionDetailPage'
import { SubscriptionEditPage } from './pages/SubscriptionEditPage'
import { SubscriptionListPage } from './pages/SubscriptionListPage'
import type { MemberResponse } from './types/auth'

type AuthState =
  | { status: 'loading' }
  | { status: 'authenticated'; member: MemberResponse }
  | { status: 'unauthenticated' }
  | { status: 'error'; error: Error }

function App() {
  const navigate = useNavigate()
  const [auth, setAuth] = useState<AuthState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    setUnauthenticatedHandler(() => {
      setAuth((current) => (current.status === 'authenticated' ? { status: 'unauthenticated' } : current))
    })
    return () => setUnauthenticatedHandler(undefined)
  }, [])

  useEffect(() => {
    let ignored = false
    getMe().then(
      (member) => {
        if (!ignored) setAuth({ status: 'authenticated', member })
      },
      (error: Error) => {
        if (ignored) return
        if (error instanceof ApiError && error.code === 'UNAUTHENTICATED') {
          setAuth({ status: 'unauthenticated' })
        } else {
          setAuth({ status: 'error', error })
        }
      },
    )
    return () => {
      ignored = true
    }
  }, [attempt])

  function handleRetry() {
    setAuth({ status: 'loading' })
    setAttempt((count) => count + 1)
  }

  function handleAuthenticated(member: MemberResponse) {
    setAuth({ status: 'authenticated', member })
    navigate('/', { replace: true })
  }

  function handleLoggedOut() {
    setAuth({ status: 'unauthenticated' })
    navigate('/login', { replace: true })
  }

  return (
    <AppShell variant="wash">
      {auth.status === 'loading' ? (
        <Layout contentWidth={640} padding={4} content={<LayoutContent><Loading /></LayoutContent>} />
      ) : auth.status === 'error' ? (
        <Layout
          contentWidth={640}
          padding={4}
          content={<LayoutContent><LoadError error={auth.error} onRetry={handleRetry} /></LayoutContent>}
        />
      ) : auth.status === 'unauthenticated' ? (
        <Routes>
          <Route path="/login" element={<LoginPage onAuthenticated={handleAuthenticated} />} />
          <Route path="/signup" element={<SignupPage onAuthenticated={handleAuthenticated} />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      ) : (
        <Routes>
          <Route path="/" element={<SubscriptionListPage onLoggedOut={handleLoggedOut} />} />
          <Route path="/subscriptions/new" element={<SubscriptionCreatePage />} />
          <Route path="/subscriptions/:id" element={<SubscriptionDetailPage />} />
          <Route path="/subscriptions/:id/edit" element={<SubscriptionEditPage />} />
          <Route path="/summary" element={<MonthlySummaryPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}
    </AppShell>
  )
}

export default App
