import { ChartColumn, Settings } from 'lucide-react'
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
              <PagePlaceholder
                title="Statistik"
                description="Lihat ringkasan dari transaksi yang Anda catat."
                icon={ChartColumn}
              />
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