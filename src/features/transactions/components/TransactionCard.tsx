import { ChevronDown } from 'lucide-react'
import type { Transaction } from '../../../types/transaction'
import { formatRupiah } from '../../../utils/currency'
import { formatDateTime } from '../../../utils/date'
import TransactionActions from './TransactionActions'

interface TransactionCardProps {
  transaction: Transaction
  timeZone: string
  onActionStart: () => void
  onActionSuccess: (message: string) => void
}

export default function TransactionCard({
  transaction,
  timeZone,
  onActionStart,
  onActionSuccess,
}: TransactionCardProps) {
  const isCancelled = transaction.status === 'cancelled'

  const details = [
    {
      label: 'ID transaksi',
      value: transaction.id,
    },
    {
      label: 'Terakhir diubah',
      value: formatDateTime(transaction.updatedAt, timeZone),
    },
    {
      label: 'Dibatalkan pada',
      value:
        transaction.cancelledAt === null
          ? '—'
          : formatDateTime(transaction.cancelledAt, timeZone),
    },
    {
      label: 'Zona waktu',
      value: timeZone,
    },
    {
      label: 'Catatan',
      value: transaction.notes || '—',
    },
  ]

  return (
    <article className="rounded-3xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 text-xs leading-5 text-slate-500">
          {formatDateTime(transaction.createdAt, timeZone)}
        </p>

        <span
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
            isCancelled
              ? 'bg-red-50 text-red-700'
              : 'bg-green-50 text-green-800'
          }`}
        >
          {isCancelled ? 'Dibatalkan' : 'Selesai'}
        </span>
      </div>

      <p className="mt-4 text-xs text-slate-500">
        Harga asli
      </p>

      <h2 className="mt-1 break-words text-2xl font-bold text-slate-900 tabular-nums">
        {formatRupiah(transaction.transactionAmount)}
      </h2>

      <dl className="mt-4 grid grid-cols-2 gap-4">
        <div>
          <dt className="text-xs text-slate-500">Uang yang dibayarkan</dt>
          <dd className="mt-1 break-words text-sm font-semibold text-slate-700 tabular-nums">
            {formatRupiah(transaction.amountReceived)}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-slate-500">Uang kembalian</dt>
          <dd className="mt-1 break-words text-sm font-semibold text-slate-700 tabular-nums">
            {formatRupiah(transaction.changeGiven)}
          </dd>
        </div>
      </dl>

      <p className="mt-4 text-sm leading-6 text-slate-600">
        Yang menyerahkan uang:{' '}
        <span className="font-semibold text-slate-900">
          {transaction.handedBy ?? 'Belum dicatat'}
        </span>
      </p>

      <details className="group mt-4 border-t border-slate-100 pt-2">
        <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg text-sm font-semibold text-green-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700">
          Detail transaksi
          <ChevronDown
            size={18}
            aria-hidden="true"
            className="group-open:rotate-180"
          />
        </summary>

        <dl className="mt-2 space-y-3 text-xs leading-5">
          {details.map(({ label, value }) => (
            <div key={label}>
              <dt className="font-semibold text-slate-500">
                {label}
              </dt>
              <dd className="mt-1 whitespace-pre-wrap text-slate-700 [overflow-wrap:anywhere]">
                {value}
              </dd>
            </div>
          ))}
        </dl>
        <TransactionActions
          transaction={transaction}
          onStart={onActionStart}
          onSuccess={onActionSuccess}
        />
      </details>
    </article>
  )
}
