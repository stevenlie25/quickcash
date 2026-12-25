import { useId } from 'react'
import { formatRupiah } from '../../../utils/currency'
import { useDailySummary } from '../hooks/useDailySummary'

export default function DailySummaryCard() {
  const { day, result, retry } = useDailySummary()
  const titleId = useId()
  const dateLabel = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'long',
    timeZone: day.timeZone,
  }).format(day.start)

  return (
    <section
      aria-labelledby={titleId}
      aria-busy={result === undefined}
      className="mt-6 rounded-3xl border border-slate-200 bg-white p-5"
    >
      <h2 id={titleId} className="text-base font-semibold text-slate-900">
        Ringkasan hari ini
      </h2>
      <p className="mt-1 text-xs leading-5 text-slate-500">
        {dateLabel} · {day.timeZone}
      </p>

      {result === undefined && (
        <p role="status" className="mt-4 text-sm text-slate-500">
          Memuat ringkasan hari ini...
        </p>
      )}

      {result?.status === 'error' && (
        <div className="mt-4">
          <p role="alert" className="text-sm leading-6 text-red-700">
            {result.message}
          </p>
          <button
            type="button"
            onClick={retry}
            className="mt-3 min-h-11 rounded-xl bg-slate-100 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700"
          >
            Coba lagi
          </button>
        </div>
      )}

      {result?.status === 'ready' && (
        <>
          <dl className="mt-4 grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-3">
            <div className="min-w-0 rounded-2xl bg-green-50 p-3">
              <dt className="text-xs font-semibold leading-5 text-green-800">
                Penjualan tercatat
              </dt>
              <dd className="mt-1 break-words text-2xl font-bold text-green-900 tabular-nums [overflow-wrap:anywhere]">
                {formatRupiah(result.summary.totalSales)}
              </dd>
            </div>
            <div className="min-w-0 rounded-2xl bg-slate-50 p-3">
              <dt className="text-xs font-semibold leading-5 text-slate-600">
                Transaksi
              </dt>
              <dd className="mt-1 break-words text-2xl font-bold text-slate-900 tabular-nums">
                {result.summary.transactionCount}
              </dd>
            </div>
          </dl>
          <dl className="mt-4 grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <dt className="text-xs leading-5 text-slate-500">Total pembayaran</dt>
              <dd className="mt-1 break-words text-sm font-semibold text-slate-700 tabular-nums [overflow-wrap:anywhere]">
                {formatRupiah(result.summary.totalReceived)}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs leading-5 text-slate-500">Total kembalian</dt>
              <dd className="mt-1 break-words text-sm font-semibold text-slate-700 tabular-nums [overflow-wrap:anywhere]">
                {formatRupiah(result.summary.totalChange)}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-xs leading-5 text-slate-500">
            Hanya transaksi selesai. Transaksi batal tidak dihitung.
          </p>
        </>
      )}
    </section>
  )
}
