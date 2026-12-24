import { ChartColumn, History, Settings } from 'lucide-react'
import {
  HashRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom'
import PagePlaceholder from './components/common/PagePlaceholder'
import AppLayout from './components/layout/AppLayout'
import CashierPage from './features/cashier/CashierPage'

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<CashierPage />} />

          <Route
            path="riwayat"
            element={
              <PagePlaceholder
                title="Riwayat"
                description="Temukan dan periksa kembali transaksi yang dicatat."
                icon={History}
              />
            }
          />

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