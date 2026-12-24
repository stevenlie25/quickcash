import { useEffect, useId, useRef } from 'react'
import MoneyInput from '../../../components/common/MoneyInput'
import type { Transaction } from '../../../types/transaction'
import { formatRupiah } from '../../../utils/currency'
import HandoverPersonSelector from '../../cashier/components/HandoverPersonSelector'
import { useTransactionActions } from '../hooks/useTransactionActions'

interface TransactionActionsProps {
  transaction: Transaction
  onStart: () => void
  onSuccess: (message: string) => void
}

const secondaryButton =
  'min-h-11 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700 disabled:cursor-not-allowed disabled:opacity-60'

export default function TransactionActions({
  transaction,
  onStart,
  onSuccess,
}: TransactionActionsProps) {
  const actions = useTransactionActions(transaction, onSuccess)
  const id = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const editButtonRef = useRef<HTMLButtonElement>(null)
  const cancelButtonRef = useRef<HTMLButtonElement>(null)
  const backButtonRef = useRef<HTMLButtonElement>(null)
  const previousMode = useRef(actions.mode)
  const isCompleted = transaction.status === 'completed'

  useEffect(() => {
    if (actions.mode === 'edit') {
      formRef.current?.querySelector('input')?.focus()
    } else if (actions.mode === 'cancel') {
      backButtonRef.current?.focus()
    } else if (previousMode.current === 'edit') {
      editButtonRef.current?.focus()
    } else if (previousMode.current === 'cancel') {
      cancelButtonRef.current?.focus()
    }

    previousMode.current = actions.mode
  }, [actions.mode])

  return (
    <div className="mt-4">
      {isCompleted && actions.mode === null && (
        <div className="grid grid-cols-2 gap-2">
          <button
            ref={editButtonRef}
            type="button"
            onClick={() => {
              onStart()
              actions.startEdit()
            }}
            className={secondaryButton}
          >
            Edit
          </button>
          <button
            ref={cancelButtonRef}
            type="button"
            onClick={() => {
              onStart()
              actions.startCancel()
            }}
            className="min-h-11 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
          >
            Batalkan
          </button>
        </div>
      )}

      {isCompleted && actions.mode === 'edit' && (
        <form
          ref={formRef}
          aria-labelledby={`${id}-edit-title`}
          aria-busy={actions.isSaving}
          onSubmit={(event) => {
            event.preventDefault()
            void actions.saveEdit()
          }}
          className="rounded-2xl border border-green-200 bg-slate-50 p-4"
        >
          <h3
            id={`${id}-edit-title`}
            className="font-semibold text-slate-900"
          >
            Edit transaksi
          </h3>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            Waktu pencatatan awal tetap dipertahankan.
          </p>

          <fieldset
            disabled={actions.isSaving}
            className="mt-4 min-w-0 space-y-4 disabled:opacity-60"
          >
            <MoneyInput
              id={`${id}-payment`}
              label="Uang dibayar"
              value={actions.draft.amountReceived}
              onValueChange={(value) =>
                actions.updateDraft('amountReceived', value)
              }
              error={actions.errors.amountReceived}
            />

            <div>
              <MoneyInput
                id={`${id}-change`}
                label="Uang kembalian"
                value={actions.draft.changeGiven}
                onValueChange={(value) =>
                  actions.updateDraft('changeGiven', value)
                }
                error={actions.errors.changeGiven}
              />
              <button
                type="button"
                onClick={() => actions.updateDraft('changeGiven', 0)}
                className={`${secondaryButton} mt-2`}
              >
                Pas
              </button>
            </div>

            <HandoverPersonSelector
              value={actions.draft.handedBy}
              onValueChange={(value) => actions.updateDraft('handedBy', value)}
              error={actions.errors.handedBy}
              errorId={`${id}-person-error`}
            />

            <div>
              <label
                htmlFor={`${id}-notes`}
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Catatan (opsional)
              </label>
              <textarea
                id={`${id}-notes`}
                rows={3}
                value={actions.draft.notes}
                onChange={(event) =>
                  actions.updateDraft('notes', event.currentTarget.value)
                }
                className="w-full min-w-0 resize-y rounded-xl border border-slate-200 bg-white p-3 text-base text-slate-900 outline-none focus:border-green-700 focus:ring-2 focus:ring-green-100"
              />
            </div>

            <div className="rounded-xl bg-green-50 p-3">
              <p className="text-xs font-semibold text-green-800">Harga asli</p>
              <p
                aria-live="polite"
                aria-atomic="true"
                className="mt-1 break-words text-xl font-bold text-green-900 tabular-nums"
              >
                {actions.transactionAmount === null
                  ? '-'
                  : formatRupiah(actions.transactionAmount)}
              </p>
            </div>

            <div className="grid gap-2">
              <button
                type="submit"
                className="min-h-11 rounded-xl bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700"
              >
                {actions.isSaving ? 'Menyimpan...' : 'Simpan perubahan'}
              </button>
              <button
                type="button"
                onClick={actions.close}
                className={secondaryButton}
              >
                Batal edit
              </button>
            </div>
          </fieldset>
        </form>
      )}

      {isCompleted && actions.mode === 'cancel' && (
        <div
          role="group"
          aria-labelledby={`${id}-cancel-title`}
          aria-busy={actions.isSaving}
          className="rounded-2xl border border-red-200 bg-red-50 p-4"
        >
          <h3 id={`${id}-cancel-title`} className="font-semibold text-red-800">
            Batalkan transaksi?
          </h3>
          <p className="mt-2 break-words text-sm leading-6 text-red-800">
            Transaksi {formatRupiah(transaction.transactionAmount)} akan ditandai
            dibatalkan. Record tetap tersimpan di Riwayat dan tidak dapat diedit.
          </p>
          <div className="mt-4 grid gap-2">
            <button
              ref={backButtonRef}
              type="button"
              disabled={actions.isSaving}
              onClick={actions.close}
              className={secondaryButton}
            >
              Kembali
            </button>
            <button
              type="button"
              disabled={actions.isSaving}
              onClick={() => {
                void actions.confirmCancel()
              }}
              className="min-h-11 rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {actions.isSaving ? 'Membatalkan...' : 'Ya, batalkan'}
            </button>
          </div>
        </div>
      )}

      {actions.errorMessage && (
        <p
          role="alert"
          className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700"
        >
          {actions.errorMessage}
        </p>
      )}
    </div>
  )
}
