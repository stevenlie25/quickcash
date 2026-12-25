import { ChevronDown, SlidersHorizontal } from 'lucide-react'
import { CASH_HANDOVER_PEOPLE } from '../../../types/transaction'
import { INTERNSHIP_END, INTERNSHIP_LABEL, INTERNSHIP_START } from '../../../constants/internship'
import {
  AMOUNT_RANGE_OPTIONS,
  PERIOD_OPTIONS,
  type TransactionFilters,
} from '../constants'

interface TransactionFiltersPanelProps {
  value: TransactionFilters
  onValueChange: (value: TransactionFilters) => void
  onApply: () => void
  onReset: () => void
  error: string | null
  isActive: boolean
}

const PERSON_OPTIONS: Array<{
  value: TransactionFilters['handedBy']
  label: string
}> = [
  { value: 'all', label: 'Semua nama' },
  ...CASH_HANDOVER_PEOPLE.map((person) => ({
    value: person,
    label: person,
  })),
  { value: 'unrecorded', label: 'Belum dicatat' },
]

const STATUS_OPTIONS = [
  { value: 'all', label: 'Semua status' },
  { value: 'completed', label: 'Selesai' },
  { value: 'cancelled', label: 'Dibatalkan' },
] as const

const fieldClassName =
  'mt-2 block min-h-11 w-full min-w-0 max-w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base text-slate-900 outline-none focus:border-green-700 focus:ring-2 focus:ring-green-100'

export default function TransactionFiltersPanel({
  value,
  onValueChange,
  onApply,
  onReset,
  error,
  isActive,
}: TransactionFiltersPanelProps) {
  function update<K extends keyof TransactionFilters>(
    field: K,
    nextValue: TransactionFilters[K],
  ) {
    onValueChange({ ...value, [field]: nextValue })
  }

  return (
    <details className="group mt-3 rounded-2xl border border-slate-200 bg-white p-4">
      <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700">
        <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <SlidersHorizontal size={18} aria-hidden="true" />
          Filter transaksi

          {isActive && (
            <span className="rounded-full bg-green-50 px-2 py-1 text-xs text-green-800">
              Aktif
            </span>
          )}
        </span>

        <ChevronDown
          size={18}
          aria-hidden="true"
          className="text-slate-500 group-open:rotate-180"
        />
      </summary>

      <div className="mt-4 space-y-4">
        <div>
          <label
            htmlFor="history-period"
            className="block text-sm font-semibold text-slate-700"
          >
            Periode
          </label>

          <select
            id="history-period"
            value={value.period}
            onChange={(event) => {
              const option = PERIOD_OPTIONS.find(
                (item) => item.value === event.currentTarget.value,
              )
              if (option) update('period', option.value)
            }}
            className={fieldClassName}
          >
            {PERIOD_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {value.period === 'date' && (
          <div className="min-w-0">
            <label htmlFor="history-date" className="block text-sm font-semibold text-slate-700">
              Tanggal transaksi
            </label>
            <input
              id="history-date"
              type="date"
              min={INTERNSHIP_START}
              max={INTERNSHIP_END}
              value={value.date}
              onChange={(event) => update('date', event.currentTarget.value)}
              className={fieldClassName}
            />
            <p className="mt-2 text-xs leading-5 text-slate-500">{INTERNSHIP_LABEL}</p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2">
          <div className="min-w-0">
            <label
              htmlFor="history-start-time"
              className="block text-sm font-semibold text-slate-700"
            >
              Jam awal
            </label>
            <input
              id="history-start-time"
              type="time"
              step={60}
              value={value.startTime}
              onChange={(event) =>
                update('startTime', event.currentTarget.value)
              }
              className={fieldClassName}
            />
          </div>

          <div className="min-w-0">
            <label
              htmlFor="history-end-time"
              className="block text-sm font-semibold text-slate-700"
            >
              Jam akhir
            </label>
            <input
              id="history-end-time"
              type="time"
              step={60}
              value={value.endTime}
              onChange={(event) =>
                update('endTime', event.currentTarget.value)
              }
              className={fieldClassName}
            />
          </div>
        </div>

        <p className="text-xs leading-5 text-slate-500">
          Jam awal termasuk; jam akhir tidak termasuk.
          Kosongkan keduanya untuk seluruh jam.
        </p>

        <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2">
          <div className="min-w-0">
            <label
              htmlFor="history-person"
              className="block text-sm font-semibold text-slate-700"
            >
              Yang menyerahkan uang
            </label>
            <select
              id="history-person"
              value={value.handedBy}
              onChange={(event) => {
                const option = PERSON_OPTIONS.find(
                  (item) => item.value === event.currentTarget.value,
                )
                if (option) update('handedBy', option.value)
              }}
              className={fieldClassName}
            >
              {PERSON_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label
              htmlFor="history-status"
              className="block text-sm font-semibold text-slate-700"
            >
              Status
            </label>
            <select
              id="history-status"
              value={value.status}
              onChange={(event) => {
                const option = STATUS_OPTIONS.find(
                  (item) => item.value === event.currentTarget.value,
                )
                if (option) update('status', option.value)
              }}
              className={fieldClassName}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="history-amount-range" className="block text-sm font-semibold text-slate-700">
            Nominal transaksi
          </label>
          <select
            id="history-amount-range"
            value={value.amountRange}
            onChange={(event) => {
              const option = AMOUNT_RANGE_OPTIONS.find(
                (item) => item.value === event.currentTarget.value,
              )
              if (option) update('amountRange', option.value)
            }}
            className={fieldClassName}
          >
            {AMOUNT_RANGE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <p className="mt-2 text-xs leading-5 text-slate-500">
            Berdasarkan harga asli (uang dibayar − kembalian). Batas atas tidak termasuk;
            tepat Rp1 juta masuk Rp1 juta ke atas.
          </p>
        </div>

        <p className="text-xs leading-5 text-slate-500">
          Perubahan filter berlaku setelah menekan Terapkan.
        </p>

        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onReset}
            className="min-h-11 rounded-xl bg-slate-100 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700"
          >
            Reset filter
          </button>

          <button
            type="button"
            onClick={onApply}
            className="min-h-11 rounded-xl bg-green-700 px-3 text-sm font-semibold text-white hover:bg-green-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700"
          >
            Terapkan
          </button>
        </div>
      </div>
    </details>
  )
}
