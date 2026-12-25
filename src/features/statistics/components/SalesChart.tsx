import { useId, useState } from 'react'
import { formatRupiah } from '../../../utils/currency'
import type { TransactionStatistics } from '../utils/statistics'

interface SalesChartProps {
  statistics: TransactionStatistics
}

const compactNumber = new Intl.NumberFormat('id-ID', {
  notation: 'compact',
  maximumFractionDigits: 1,
})

export default function SalesChart({ statistics }: SalesChartProps) {
  const id = useId()
  const [selectedStart, setSelectedStart] = useState<number | null>(null)
  const { series } = statistics
  const selected = series.find((item) => item.start === selectedStart) ??
    series.findLast((item) => item.transactionCount > 0) ?? series.at(-1)
  const width = 360
  const height = 240
  const left = 57
  const top = 16
  const plotWidth = width - left - 10
  const plotHeight = height - top - 40
  const maximum = Math.max(1, ...series.map((item) => item.totalSales))
  const slotWidth = plotWidth / Math.max(1, series.length)
  const labelStep = Math.max(1, Math.ceil((series.length - 1) / 4))

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="mt-5 rounded-3xl border border-slate-200 bg-white p-4"
    >
      <h2 id={`${id}-title`} className="text-base font-semibold text-slate-900">
        Grafik penjualan
      </h2>
      <p className="mt-1 text-xs leading-5 text-slate-500">
        Rekap harian. Nol berarti tidak ada transaksi selesai yang dicatat.
      </p>

      {statistics.transactionCount === 0 ? (
        <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">
          Belum ada transaksi selesai pada periode ini.
        </p>
      ) : (
        <>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-labelledby={`${id}-chart-title ${id}-chart-description`}
            className="mt-4 block h-auto w-full"
          >
            <title id={`${id}-chart-title`}>Grafik batang penjualan tercatat</title>
            <desc id={`${id}-chart-description`}>
              Nilai dalam rupiah. Pilih periode grafik di bawah untuk membaca nilai tepatnya.
            </desc>
            {[0, 0.5, 1].map((fraction) => {
              const y = top + plotHeight * (1 - fraction)
              return (
                <g key={fraction}>
                  <line x1={left} x2={width - 10} y1={y} y2={y} stroke="#e2e8f0" />
                  <text x={left - 6} y={y + 4} textAnchor="end" fontSize={10} fill="#64748b">
                    {compactNumber.format(maximum * fraction)}
                  </text>
                </g>
              )
            })}
            {series.map((item, index) => {
              const barHeight = item.totalSales / maximum * plotHeight
              const x = left + slotWidth * index + slotWidth * 0.15
              const showLabel = index % labelStep === 0 || index === series.length - 1
              return (
                <g key={item.start}>
                  <rect
                    x={x}
                    y={top + plotHeight - barHeight}
                    width={Math.max(1, slotWidth * 0.7)}
                    height={barHeight}
                    rx={2}
                    fill={selected?.start === item.start ? '#166534' : '#16a34a'}
                    onClick={() => setSelectedStart(item.start)}
                    className="cursor-pointer"
                  >
                    <title>{item.fullLabel}: {formatRupiah(item.totalSales)}</title>
                  </rect>
                  {showLabel && (
                    <text
                      x={left + slotWidth * (index + 0.5)}
                      y={top + plotHeight + 19}
                      textAnchor={index === 0 ? 'start' : index === series.length - 1 ? 'end' : 'middle'}
                      fontSize={10}
                      fill="#64748b"
                    >
                      {item.label}
                    </text>
                  )}
                </g>
              )
            })}
          </svg>

          {selected && (
            <div className="rounded-2xl bg-green-50 p-3">
              <label htmlFor={`${id}-selection`} className="text-xs font-semibold text-green-800">
                Periode grafik
              </label>
              <select
                id={`${id}-selection`}
                value={selected.start}
                onChange={(event) => setSelectedStart(Number(event.currentTarget.value))}
                className="mt-2 min-h-11 w-full min-w-0 rounded-xl border border-green-200 bg-white px-3 text-base text-slate-900 focus-visible:outline-2 focus-visible:outline-green-700"
              >
                {series.map((item) => (
                  <option key={item.start} value={item.start}>{item.fullLabel}</option>
                ))}
              </select>
              <p role="status" className="mt-2 break-words text-sm font-semibold text-green-900">
                {formatRupiah(selected.totalSales)} · {selected.transactionCount} transaksi
              </p>
            </div>
          )}
        </>
      )}

      <details className="mt-4 border-t border-slate-100 pt-2">
        <summary className="flex min-h-11 cursor-pointer items-center rounded-lg text-sm font-semibold text-green-800 focus-visible:outline-2 focus-visible:outline-green-700">
          Lihat data grafik
        </summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left text-xs leading-5">
            <caption className="sr-only">Data penjualan per periode grafik</caption>
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th scope="col" className="py-2 pr-2">Periode</th>
                <th scope="col" className="py-2 pr-2 text-right">Transaksi</th>
                <th scope="col" className="py-2 text-right">Penjualan</th>
              </tr>
            </thead>
            <tbody>
              {series.map((item) => (
                <tr key={item.start} className="border-b border-slate-100">
                  <th scope="row" className="py-2 pr-2 font-normal">{item.fullLabel}</th>
                  <td className="py-2 pr-2 text-right tabular-nums">{item.transactionCount}</td>
                  <td className="py-2 text-right tabular-nums">{formatRupiah(item.totalSales)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  )
}
