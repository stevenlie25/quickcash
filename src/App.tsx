import { Settings } from 'lucide-react'
import { lazy, Suspense } from 'react'
import {
  HashRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom'
import PagePlaceholder from './components/common/PagePlaceholder'
import AppLayout from './components/layout/AppLayout'
import CashierPage from './features/cashier/CashierPage'
import TransactionHistoryPage from './features/transactions/TransactionHistoryPage'

const StatisticsPage = lazy(() => import('./features/statistics/StatisticsPage'))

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
              <PagePlaceholder
                title="Pengaturan"
                description="Kelola preferensi aplikasi dan cadangan data."
                icon={Settings}
              />
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
