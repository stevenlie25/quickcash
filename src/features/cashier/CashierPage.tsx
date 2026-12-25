import MoneyInput from '../../components/common/MoneyInput'
import DailySummaryCard from './components/DailySummaryCard'
import HandoverPersonSelector from './components/HandoverPersonSelector'
import QuickAmountButton from './components/QuickAmountButton'
import {
  CHANGE_INCREMENTS,
  PAYMENT_PRESETS,
} from './constants'
import { useCashierForm } from './hooks/useCashierForm'

export default function CashierPage() {
  const {
    amountReceived,
    changeGiven,
    handedBy,
    transactionAmount,
    errors,
    updatePayment,
    updateChange,
    updateHandedBy,
    increasePayment,
    increaseChange,
    saveTransaction,
    isSaving,
    saveFeedback,
    resetForm,
  } = useCashierForm()

  const formattedTransactionAmount =
    transactionAmount === null
      ? '—'
      : new Intl.NumberFormat('id-ID', {
          style: 'currency',
          currency: 'IDR',
          maximumFractionDigits: 0,
        }).format(transactionAmount)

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

      <DailySummaryCard />

      <fieldset
        disabled={isSaving}
        aria-busy={isSaving}
        aria-label="Formulir transaksi"
        className="mt-6 min-w-0 space-y-5 disabled:opacity-60"
      >
        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <MoneyInput
            id="amount-received"
            label="Uang dibayar"
            value={amountReceived}
            onValueChange={updatePayment}
            error={errors.amountReceived}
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
            error={errors.changeGiven}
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
          onValueChange={updateHandedBy}
          error={errors.handedBy}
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
              onClick={saveTransaction}
              disabled={isSaving}
              aria-describedby="save-availability"
              className="min-h-12 rounded-2xl bg-green-700 px-5 text-sm font-semibold text-white hover:bg-green-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? 'Menyimpan…' : 'Simpan transaksi'}
            </button>
          </div>

          {saveFeedback && (
            <p
              role={saveFeedback.type === 'error' ? 'alert' : 'status'}
              className={`mt-3 rounded-xl p-3 text-sm ${
                saveFeedback.type === 'error'
                  ? 'bg-red-50 text-red-700'
                  : 'bg-green-50 text-green-800'
              }`}
            >
              {saveFeedback.message}
            </p>
          )}
          <p
            id="save-availability"
            className="mt-3 text-center text-xs leading-5 text-slate-500"
          >
            Transaksi disimpan di browser pada perangkat ini.
          </p>
        </div>
      </fieldset>
    </section>
  )
}
