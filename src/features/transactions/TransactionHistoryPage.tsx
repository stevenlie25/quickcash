import { History } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getDeviceTimeZone } from '../../utils/date'
import { getInternshipBounds, INTERNSHIP_LABEL } from '../../constants/internship'
import TransactionCard from './components/TransactionCard'
import TransactionFiltersPanel from './components/TransactionFiltersPanel'
import TransactionSearch from './components/TransactionSearch'
import { useTransactionFilters } from './hooks/useTransactionFilters'
import { useTransactionHistory } from './hooks/useTransactionHistory'

export default function TransactionHistoryPage() {
  const { history, retry } = useTransactionHistory()
  const [actionFeedback, setActionFeedback] = useState<string | null>(null)
  const timeZone = getDeviceTimeZone()

  const internship = getInternshipBounds()
  const transactions = history?.status === 'ready'
    ? history.transactions.filter((transaction) =>
        transaction.createdAt >= internship.start && transaction.createdAt < internship.end,
      )
    : []

  const {
    searchQuery,
    setSearchQuery,
    draftFilters,
    updateDraftFilters,
    filterError,
    hasActiveFilters,
    filtered,
    applyFilters,
    resetFilters,
    clearAll,
  } = useTransactionFilters(transactions)

  const matchingTransactions =
    filtered.valid === true ? filtered.transactions : []

  return (
    <section aria-labelledby="history-title">
      <h1
        id="history-title"
        className="text-2xl font-bold tracking-tight text-slate-900"
      >
        Riwayat
      </h1>

      <p className="mt-2 text-sm leading-6 text-slate-500">
        Periksa kembali transaksi yang Anda catat.
      </p>

      <p className="mt-2 text-xs text-slate-500">
        Zona waktu perangkat: {timeZone}
      </p>
      <p className="mt-2 text-xs leading-5 text-slate-500">
        Masa magang: {INTERNSHIP_LABEL}. Bawaan: hari ini.
      </p>
      {history?.status === 'ready' && history.transactions.length > transactions.length && (
        <p className="mt-2 text-xs leading-5 text-slate-500">
          Catatan di luar masa magang tetap tersimpan, tetapi tidak masuk daftar ini.
        </p>
      )}

      <TransactionSearch
        value={searchQuery}
        onValueChange={setSearchQuery}
      />

      <TransactionFiltersPanel
        value={draftFilters}
        onValueChange={updateDraftFilters}
        onApply={applyFilters}
        onReset={resetFilters}
        error={filterError}
        isActive={hasActiveFilters}
      />

      {actionFeedback && (
        <p
          role="status"
          className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800"
        >
          {actionFeedback}
        </p>
      )}

      {history?.status === 'ready' && filtered.valid === false && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {filtered.error}
        </p>
      )}

      {history === undefined && (
        <p role="status" className="mt-6 text-sm text-slate-500">
          Memuat transaksi…
        </p>
      )}

      {history?.status === 'error' && (
        <div
          role="alert"
          className="mt-6 rounded-3xl border border-red-200 bg-white p-5"
        >
          <p className="text-sm leading-6 text-red-700">
            {history.message}
          </p>

          <button
            type="button"
            onClick={retry}
            className="mt-4 min-h-11 rounded-xl bg-slate-100 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700"
          >
            Coba lagi
          </button>
        </div>
      )}

      {history?.status === 'ready' && filtered.valid === true && (
        transactions.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-slate-200 bg-white px-6 py-10 text-center">
            <History
              size={32}
              aria-hidden="true"
              className="mx-auto text-green-700"
            />

            <h2 className="mt-4 text-lg font-semibold text-slate-900">
              Belum ada transaksi selama magang
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Transaksi yang dicatat pada periode magang akan muncul di sini.
            </p>

            <Link
              to="/"
              className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-green-700 px-5 text-sm font-semibold text-white hover:bg-green-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700"
            >
              Buka Kasir
            </Link>
          </div>
        ) : (
          <div className="mt-6">
            <p role="status" className="text-xs leading-5 text-slate-500">
              Menampilkan {matchingTransactions.length} dari{' '}
              {transactions.length} transaksi · Terbaru dahulu
            </p>

            {matchingTransactions.length === 0 ? (
              <div className="mt-3 rounded-3xl border border-slate-200 bg-white px-6 py-8 text-center">
                <h2 className="text-base font-semibold text-slate-900">
                  Tidak ada transaksi yang cocok
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Coba kata kunci lain atau ubah filter.
                </p>

                <button
                  type="button"
                  onClick={clearAll}
                  className="mt-4 min-h-11 rounded-xl bg-green-50 px-4 text-sm font-semibold text-green-800 hover:bg-green-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700"
                >
                  Hapus pencarian dan filter
                </button>
              </div>
            ) : (
              <ul className="mt-3 space-y-4">
                {matchingTransactions.map((transaction) => (
                  <li key={transaction.id}>
                    <TransactionCard
                      transaction={transaction}
                      timeZone={timeZone}
                      onActionStart={() => setActionFeedback(null)}
                      onActionSuccess={setActionFeedback}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        )
      )}
    </section>
  )
}
