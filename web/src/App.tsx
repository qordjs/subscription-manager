import { AppShell } from '@astryxdesign/core/AppShell'
import { Navigate, Route, Routes } from 'react-router'
import { MonthlySummaryPage } from './pages/MonthlySummaryPage'
import { SubscriptionCreatePage } from './pages/SubscriptionCreatePage'
import { SubscriptionDetailPage } from './pages/SubscriptionDetailPage'
import { SubscriptionEditPage } from './pages/SubscriptionEditPage'
import { SubscriptionListPage } from './pages/SubscriptionListPage'

function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<SubscriptionListPage />} />
        <Route path="/subscriptions/new" element={<SubscriptionCreatePage />} />
        <Route path="/subscriptions/:id" element={<SubscriptionDetailPage />} />
        <Route path="/subscriptions/:id/edit" element={<SubscriptionEditPage />} />
        <Route path="/summary" element={<MonthlySummaryPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  )
}

export default App
