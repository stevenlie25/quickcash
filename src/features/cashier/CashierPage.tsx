import MoneyInput from '../../components/common/MoneyInput'
import DailySummaryCard from './components/DailySummaryCard'
import HandoverPersonSelector from './components/HandoverPersonSelector'
import QuickAmountButton from './components/QuickAmountButton'
import { PAYMENT_PRESETS } from './constants'
import { useCashierForm } from './hooks/useCashierForm'
import { formatRupiah } from '../../utils/currency'

export default function CashierPage() {
  const form = useCashierForm()
  const change = form.changeGiven
  return (
    <section aria-labelledby="cashier-title">
      <h1 id="cashier-title" className="text-2xl font-bold tracking-tight text-slate-900">Kasir</h1>
      <p className="mt-2 text-sm text-slate-500">Isi harga asli dan uang yang dibayarkan untuk menghitung kembalian.</p>
      <DailySummaryCard />
      <fieldset disabled={form.isSaving} aria-busy={form.isSaving} aria-label="Formulir transaksi" className="mt-6 min-w-0 space-y-5 disabled:opacity-60">
        <HandoverPersonSelector value={form.handedBy} onValueChange={form.updateHandedBy} error={form.errors.handedBy} />
        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <MoneyInput id="transaction-amount" label="Uang pembayaran (harga asli)" value={form.transactionAmount}
            onValueChange={form.updatePrice} error={form.errors.transactionAmount} onAppendZeros={form.appendZeros} />
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <MoneyInput id="amount-received" label="Uang yang dibayarkan" value={form.amountReceived}
            onValueChange={form.updatePayment} error={form.errors.amountReceived} />
          <div role="group" aria-label="Nominal pembayaran cepat" className="mt-4 grid grid-cols-3 gap-2 min-[400px]:grid-cols-5">
            {PAYMENT_PRESETS.map(({ label, value }) => <QuickAmountButton key={value} selected={form.amountReceived === value} onClick={() => form.updatePayment(value)}>{label}</QuickAmountButton>)}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <QuickAmountButton onClick={() => form.updatePayment(null)}>Reset input</QuickAmountButton>
            <QuickAmountButton accent onClick={form.increasePayment}>+50 rb</QuickAmountButton>
          </div>
          <button type="button" onClick={form.payExact} disabled={!Number.isSafeInteger(form.transactionAmount) || (form.transactionAmount ?? 0) <= 0}
            className="mt-2 min-h-11 w-full rounded-xl bg-green-50 px-4 font-semibold text-green-800 disabled:opacity-50">Uang pas</button>
        </div>
        <section aria-labelledby="change-title" className={`rounded-3xl border p-5 ${change !== null && change < 0 ? 'border-amber-200 bg-amber-50' : 'border-green-200 bg-green-50'}`}>
          <h2 id="change-title" className="text-sm font-semibold">{change !== null && change < 0 ? 'Uang masih kurang' : 'Kembalian'}</h2>
          <p aria-live="polite" aria-atomic="true" className="mt-2 break-words text-3xl font-bold tabular-nums">{change === null ? '—' : formatRupiah(Math.abs(change))}</p>
          <p className="mt-2 text-xs leading-5">Uang yang dibayarkan dikurangi harga asli.</p>
        </section>
        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <label htmlFor="cashier-notes" className="mb-2 block text-sm font-semibold">Catatan (opsional)</label>
          <textarea id="cashier-notes" rows={2} value={form.notes} onChange={(event) => form.updateNotes(event.currentTarget.value)}
            className="w-full min-w-0 rounded-xl border border-slate-200 bg-white p-3 text-base outline-none focus:border-green-700 focus:ring-2 focus:ring-green-100" />
        </div>
        <div>
          <div className="grid grid-cols-[auto_1fr] gap-3">
            <button type="button" onClick={form.resetForm} className="min-h-12 rounded-2xl border border-slate-300 bg-white px-5 text-sm font-semibold">Reset</button>
            <button type="button" onClick={() => { void form.saveTransaction() }} disabled={form.isSaving}
              className="min-h-12 rounded-2xl bg-green-700 px-5 text-sm font-semibold text-white disabled:opacity-60">{form.isSaving ? 'Menyimpan...' : 'Simpan transaksi'}</button>
          </div>
          {form.saveFeedback && <p role={form.saveFeedback.type === 'error' ? 'alert' : 'status'} className={`mt-3 rounded-xl p-3 text-sm ${form.saveFeedback.type === 'error' ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-800'}`}>{form.saveFeedback.message}</p>}
          <p className="mt-3 text-center text-xs text-slate-500">Transaksi disimpan di browser pada perangkat ini.</p>
        </div>
      </fieldset>
    </section>
  )
}
