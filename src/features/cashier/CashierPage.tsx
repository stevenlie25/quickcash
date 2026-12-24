import { useState } from 'react'
import MoneyInput from '../../components/common/MoneyInput'
import QuickAmountButton from './components/QuickAmountButton'
import {
  CHANGE_INCREMENTS,
  PAYMENT_INCREMENT,
  PAYMENT_PRESETS,
} from './constants'
import HandoverPersonSelector from './components/HandoverPersonSelector'
import type { CashHandoverPerson } from './constants'

export default function CashierPage() {
  const [amountReceived, setAmountReceived] = useState<number | null>(null)
  const [changeGiven, setChangeGiven] = useState<number | null>(null)
  const [paymentError, setPaymentError] = useState<string>()
  const [changeError, setChangeError] = useState<string>()
  const [handedBy, setHandedBy] = useState<CashHandoverPerson | null>(null)

  function updatePayment(value: number | null) {
    setPaymentError(undefined)
    setAmountReceived(value)
  }

  function updateChange(value: number | null) {
    setChangeError(undefined)
    setChangeGiven(value)
  }

  function increasePayment() {
    const nextValue = (amountReceived ?? 0) + PAYMENT_INCREMENT

    if (!Number.isSafeInteger(nextValue)) {
      setPaymentError('Penambahan ditolak karena nominal terlalu besar.')
      return
    }

    updatePayment(nextValue)
  }

  function increaseChange(increment: number) {
    const nextValue = (changeGiven ?? 0) + increment

    if (!Number.isSafeInteger(nextValue)) {
      setChangeError('Penambahan ditolak karena nominal terlalu besar.')
      return
    }

    updateChange(nextValue)
  }

  const transactionAmount =
    amountReceived !== null &&
    changeGiven !== null &&
    amountReceived > changeGiven
      ? amountReceived - changeGiven
      : null

  const formattedTransactionAmount =
    transactionAmount === null
      ? '—'
      : new Intl.NumberFormat('id-ID', {
          style: 'currency',
          currency: 'IDR',
          maximumFractionDigits: 0,
        }).format(transactionAmount)

  function resetForm() {
    setAmountReceived(null)
    setChangeGiven(null)
    setHandedBy(null)
    setPaymentError(undefined)
    setChangeError(undefined)
  }

  return (
    <section aria-labelledby="cashier-title">
      <h1
        id="cashier-title"
        className="text-2xl font-bold tracking-tight text-slate-900"
      >
        Kasir
      </h1>

      <p className="mt-2 text-sm leading-6 text-slate-500">
        Catat pembayaran dan kembalian dengan mudah.
      </p>

      <div className="mt-6 space-y-5">
        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <MoneyInput
            id="amount-received"
            label="Uang dibayar"
            value={amountReceived}
            onValueChange={updatePayment}
            error={paymentError}
          />

          <div
            role="group"
            aria-label="Nominal pembayaran cepat"
            className="mt-4 grid grid-cols-3 gap-2 min-[400px]:grid-cols-5"
          >
            {PAYMENT_PRESETS.map(({ label, value }) => (
              <QuickAmountButton
                key={value}
                selected={amountReceived === value}
                onClick={() => updatePayment(value)}
              >
                {label}
              </QuickAmountButton>
            ))}
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2">
            <QuickAmountButton onClick={() => updatePayment(null)}>
              Reset input
            </QuickAmountButton>
            <QuickAmountButton accent onClick={increasePayment}>
              +50 rb
            </QuickAmountButton>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <MoneyInput
            id="change-given"
            label="Uang kembalian"
            value={changeGiven}
            onValueChange={updateChange}
            error={changeError}
          />

          <div
            role="group"
            aria-label="Nominal kembalian cepat"
            className="mt-4 grid grid-cols-3 gap-2 min-[400px]:grid-cols-5"
          >
            <QuickAmountButton
              selected={changeGiven === 0}
              onClick={() => updateChange(0)}
            >
              Pas
            </QuickAmountButton>

            {CHANGE_INCREMENTS.map(({ label, value }) => (
              <QuickAmountButton
                key={value}
                accent
                onClick={() => increaseChange(value)}
              >
                {label}
              </QuickAmountButton>
            ))}
          </div>
        </div>

        <HandoverPersonSelector
          value={handedBy}
          onValueChange={setHandedBy}
        />

        <section
          aria-labelledby="transaction-amount-title"
          className="rounded-3xl border border-green-200 bg-green-50 p-5"
        >
          <h2
            id="transaction-amount-title"
            className="text-sm font-semibold text-green-800"
          >
            Harga asli
          </h2>

          <p
            aria-live="polite"
            aria-atomic="true"
            className="mt-2 break-words text-3xl font-bold tracking-tight text-green-900 tabular-nums"
          >
            {formattedTransactionAmount}
          </p>

          <p className="mt-2 text-xs leading-5 text-green-800">
            Uang dibayar dikurangi uang kembalian.
          </p>
        </section>

        <div>
          <div className="grid grid-cols-[auto_1fr] gap-3">
            <button
              type="button"
              onClick={resetForm}
              className="min-h-12 rounded-2xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700"
            >
              Reset
            </button>

            <button
              type="button"
              disabled
              aria-describedby="save-availability"
              className="min-h-12 rounded-2xl bg-green-700 px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              Simpan transaksi
            </button>
          </div>

          <p
            id="save-availability"
            className="mt-3 text-center text-xs leading-5 text-slate-500"
          >
            Penyimpanan transaksi belum tersedia.
          </p>
        </div>
      </div>
    </section>
  )
}
