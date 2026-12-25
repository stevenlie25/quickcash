import { lazy, Suspense } from 'react'
import {
  HashRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom'
import AppLayout from './components/layout/AppLayout'
import CashierPage from './features/cashier/CashierPage'
import TransactionHistoryPage from './features/transactions/TransactionHistoryPage'

const StatisticsPage = lazy(() => import('./features/statistics/StatisticsPage'))
const SettingsPage = lazy(() => import('./features/settings/SettingsPage'))

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<CashierPage />} />

          <Route path="riwayat" element={<TransactionHistoryPage />} />

          <Route
            path="statistik"
            element={
              <Suspense fallback={<p role="status">Memuat statistik...</p>}>
                <StatisticsPage />
              </Suspense>
            }
          />

          <Route
            path="pengaturan"
            element={
              <Suspense fallback={<p role="status">Memuat pengaturan...</p>}>
                <SettingsPage />
              </Suspense>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
