import { useState } from 'react'
import { INTERNSHIP_LABEL } from '../../constants/internship'
import { formatRupiah } from '../../utils/currency'
import SalesChart from './components/SalesChart'
import { getDefaultStatisticsFilters, STATISTICS_PERIODS, type StatisticsFilters } from './constants'
import { useStatistics } from './hooks/useStatistics'

const fieldClass = 'mt-2 min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-base text-slate-900 focus-visible:outline-2 focus-visible:outline-green-700'

export default function StatisticsPage() {
  const [draft, setDraft] = useState<StatisticsFilters>(getDefaultStatisticsFilters)
  const [applied, setApplied] = useState<StatisticsFilters>(getDefaultStatisticsFilters)
  const { day, range, result, retry } = useStatistics(applied)
  const dateFormatter = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: day.timeZone })
  const statistics = result?.status === 'ready' ? result.statistics : null
  const metrics = statistics ? [
    { label: 'Penjualan tercatat', value: formatRupiah(statistics.totalSales), primary: true },
    { label: 'Jumlah transaksi', value: String(statistics.transactionCount) },
    { label: 'Total pembayaran', value: formatRupiah(statistics.totalReceived) },
    { label: 'Total kembalian', value: formatRupiah(statistics.totalChange) },
  ] : []

  function reset() {
    const defaults = getDefaultStatisticsFilters(new Date(day.start))
    setDraft(defaults)
    setApplied(defaults)
  }

  return (
    <section aria-labelledby="statistics-title">
      <h1 id="statistics-title" className="text-2xl font-bold tracking-tight text-slate-900">
        Statistik
      </h1>
      <p className="mt-2 text-sm leading-6 text-slate-500">Rekap singkat transaksi selama magang.</p>
      <p className="mt-2 text-xs leading-5 text-slate-500">Masa magang: {INTERNSHIP_LABEL}</p>
      <p className="mt-1 text-xs text-slate-500">Zona waktu perangkat: {day.timeZone}</p>

      <form
        aria-label="Filter statistik"
        className="mt-6 rounded-3xl border border-slate-200 bg-white p-4"
        onSubmit={(event) => {
          event.preventDefault()
          setApplied({ ...draft })
        }}
      >
        <label htmlFor="statistics-period" className="text-sm font-semibold text-slate-700">
          Periode statistik
        </label>
        <select
          id="statistics-period"
          value={draft.period}
          className={fieldClass}
          onChange={(event) => {
            const option = STATISTICS_PERIODS.find((item) => item.value === event.currentTarget.value)
            if (option) setDraft({ period: option.value })
          }}
        >
          {STATISTICS_PERIODS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <p className="mt-3 text-xs leading-5 text-slate-500">
          Grafik hanya mencakup tanggal yang sudah berlangsung dalam masa magang.
          Perubahan berlaku setelah menekan Terapkan.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button type="button" onClick={reset}
            className="min-h-11 rounded-xl bg-slate-100 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-green-700">
            Reset
          </button>
          <button type="submit"
            className="min-h-11 rounded-xl bg-green-700 px-4 text-sm font-semibold text-white hover:bg-green-800 focus-visible:outline-2 focus-visible:outline-green-700">
            Terapkan
          </button>
        </div>
      </form>

      {range.valid && (
        <div className="mt-5 text-xs leading-5 text-slate-500">
          <p>Periode laporan: {dateFormatter.format(range.reportStart)} - {dateFormatter.format(range.reportEnd - 1)}</p>
          {range.hasStarted && <p>Ditampilkan sampai {dateFormatter.format(range.end - 1)}.</p>}
        </div>
      )}
      {result === undefined && <p role="status" className="mt-5 text-sm text-slate-500">Memuat statistik...</p>}
      {result?.status === 'not-started' && (
        <p role="status" className="mt-5 rounded-2xl bg-white p-4 text-sm text-slate-600">
          Periode belum dimulai.
        </p>
      )}
      {result?.status === 'error' && (
        <div className="mt-5 rounded-2xl border border-red-200 bg-white p-4">
          <p role="alert" className="text-sm text-red-700">{result.message}</p>
          <button type="button" onClick={retry}
            className="mt-3 min-h-11 rounded-xl bg-slate-100 px-4 text-sm font-semibold text-slate-700 focus-visible:outline-2 focus-visible:outline-green-700">
            Coba lagi
          </button>
        </div>
      )}
      {statistics && (
        <>
          <dl aria-label="Indikator statistik" className="mt-3 grid grid-cols-2 gap-3">
            {metrics.map((metric) => (
              <div key={metric.label} className={metric.primary
                ? 'min-w-0 rounded-2xl border border-green-200 bg-green-50 p-4'
                : 'min-w-0 rounded-2xl border border-slate-200 bg-white p-4'}>
                <dt className="text-xs font-semibold leading-5 text-slate-500">{metric.label}</dt>
                <dd className={`mt-2 break-words font-bold tabular-nums [overflow-wrap:anywhere] ${metric.primary ? 'text-2xl text-green-900' : 'text-lg text-slate-900'}`}>
                  {metric.value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs leading-5 text-slate-500">
            Hanya transaksi selesai. Penjualan tercatat bukan keuntungan atau saldo kas fisik.
          </p>
          <SalesChart statistics={statistics} />
        </>
      )}
    </section>
  )
}