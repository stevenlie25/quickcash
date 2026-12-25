import {
  Banknote,
  ChartColumn,
  History,
  Settings,
  Wallet,
} from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { PwaNotice } from '../../pwa/PwaNotice'

const navigation = [
  { to: '/', label: 'Kasir', icon: Banknote },
  { to: '/riwayat', label: 'Riwayat', icon: History },
  { to: '/statistik', label: 'Statistik', icon: ChartColumn },
]

export default function AppLayout() {
  return (
    <div className="mx-auto min-h-dvh max-w-lg bg-slate-50 sm:border-x sm:border-slate-200">
      <header className="border-b border-slate-200 bg-white px-5 pb-4 pt-[calc(1rem+env(safe-area-inset-top))]">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/"
            aria-label="QuickCash, halaman kasir"
            className="flex min-h-11 items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-green-700"
          >
            <span className="flex size-11 items-center justify-center rounded-2xl bg-green-700 text-white">
              <Wallet size={24} aria-hidden="true" />
            </span>

            <div>
              <p className="text-xl font-bold tracking-tight text-slate-900">
                QuickCash
              </p>
              <p className="text-xs text-slate-500">
                Catatan transaksi tunai
              </p>
            </div>
          </Link>

          <NavLink
            to="/pengaturan"
            aria-label="Pengaturan"
            className={({ isActive }) =>
              `flex size-11 items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700 ${
                isActive
                  ? 'bg-green-100 text-green-800'
                  : 'text-slate-500 hover:bg-slate-100'
              }`
            }
          >
            <Settings size={22} aria-hidden="true" />
          </NavLink>
        </div>
      </header>

      <main
        id="main-content"
        className="px-5 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom))]"
      >
        <PwaNotice />
        <Outlet />
      </main>

      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-0 bottom-0 z-10 mx-auto max-w-lg border-t border-slate-200 bg-white px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-3 gap-2">
          {navigation.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700 ${
                  isActive
                    ? 'bg-green-50 text-green-800'
                    : 'text-slate-500 hover:bg-slate-50'
                }`
              }
            >
              <Icon size={22} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
