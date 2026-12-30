import BottomSheet from '../../components/common/BottomSheet'
import MoneyInput from '../../components/common/MoneyInput'
import DailySummaryCard from './components/DailySummaryCard'
import HandoverPersonSelector from './components/HandoverPersonSelector'
import QuickAmountButton from './components/QuickAmountButton'
import { PAYMENT_PRESETS } from './constants'
import { useCashierForm } from './hooks/useCashierForm'
import { formatRupiah } from '../../utils/currency'

export default function CashierPage() {
  const form = useCashierForm()
  const change = form.result
  const paymentMode = form.mode === 'payment'
  const blocked = form.isSaving || form.nameDialog || form.pendingMode !== null
  return (
    <section aria-labelledby="cashier-title">
      <h1 id="cashier-title" className="text-2xl font-bold tracking-tight text-slate-900">Kasir</h1>
      <p className="mt-2 text-sm text-slate-500">{paymentMode ? 'Isi harga asli dan uang yang dibayarkan untuk menghitung kembalian.' : 'Isi uang kembalian dan uang yang dibayarkan untuk menghitung harga asli.'}</p>
      <DailySummaryCard />
      <fieldset disabled={blocked} aria-busy={form.isSaving} aria-label="Formulir transaksi" className="mt-6 min-w-0 space-y-5 disabled:opacity-60">
        <div role="group" aria-label="Mode input Kasir" className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1">
          {([['payment', 'Input pembayaran'], ['change', 'Input kembalian']] as const).map(([mode, label]) => (
            <button key={mode} type="button" aria-pressed={form.mode === mode} onClick={(event) => { event.currentTarget.focus({ preventScroll: true }); form.requestMode(mode) }}
              className={`min-h-12 rounded-xl px-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-green-700 ${form.mode === mode ? 'bg-green-700 text-white' : 'text-slate-700'}`}>{label}</button>
          ))}
        </div>
        <HandoverPersonSelector value={form.handedBy} onValueChange={form.updateHandedBy} error={form.errors.handedBy} />
        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <MoneyInput key={form.mode} id={paymentMode ? 'transaction-amount' : 'change-given'} label={paymentMode ? 'Uang pembayaran (harga asli)' : 'Uang kembalian'} value={form.modeAmount}
            onValueChange={form.updateModeAmount} error={paymentMode ? form.errors.transactionAmount : form.errors.changeGiven} onAppendZeros={form.appendZeros} />
          {!paymentMode && <div role="group" aria-label="Nominal kembalian cepat" className="mt-3 grid grid-cols-5 gap-2">
            <QuickAmountButton onClick={() => form.updateChange(0)}>Pas</QuickAmountButton>
            {[[5000, '+5 rb'], [10000, '+10 rb'], [20000, '+20 rb'], [50000, '+50 rb']].map(([value, label]) => <QuickAmountButton key={value} accent onClick={() => form.increaseChange(Number(value))}>{label}</QuickAmountButton>)}
          </div>}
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
          {paymentMode && <button type="button" onClick={form.payExact} disabled={!Number.isSafeInteger(form.transactionAmount) || (form.transactionAmount ?? 0) <= 0}
            className="mt-2 min-h-11 w-full rounded-xl bg-green-50 px-4 font-semibold text-green-800 disabled:opacity-50">Uang pas</button>}
        </div>
        <section aria-labelledby="change-title" className={`rounded-3xl border p-5 ${change !== null && (paymentMode ? change < 0 : change <= 0) ? 'border-amber-200 bg-amber-50' : 'border-green-200 bg-green-50'}`}>
          <h2 id="change-title" className="text-sm font-semibold">{paymentMode ? change !== null && change < 0 ? 'Uang masih kurang' : 'Kembalian' : 'Harga asli otomatis'}</h2>
          <p aria-live="polite" aria-atomic="true" className="mt-2 break-words text-3xl font-bold tabular-nums">{change === null || (!paymentMode && change <= 0) ? '—' : formatRupiah(Math.abs(change))}</p>
          <p className="mt-2 text-xs leading-5">{paymentMode ? 'Uang yang dibayarkan dikurangi harga asli.' : change !== null && change <= 0 ? 'Kembalian harus lebih kecil dari uang yang dibayarkan.' : 'Uang yang dibayarkan dikurangi kembalian.'}</p>
        </section>
        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <label htmlFor="cashier-notes" className="mb-2 block text-sm font-semibold">Catatan (opsional)</label>
          <textarea id="cashier-notes" rows={2} value={form.notes} onChange={(event) => form.updateNotes(event.currentTarget.value)}
            className="w-full min-w-0 rounded-xl border border-slate-200 bg-white p-3 text-base outline-none focus:border-green-700 focus:ring-2 focus:ring-green-100" />
        </div>
        <div>
          <div className="grid grid-cols-[auto_1fr] gap-3">
            <button type="button" onClick={form.resetForm} className="min-h-12 rounded-2xl border border-slate-300 bg-white px-5 text-sm font-semibold">Reset</button>
            <button type="button" onClick={(event) => { event.currentTarget.focus({ preventScroll: true }); void form.saveTransaction() }} disabled={form.isSaving}
              className="min-h-12 rounded-2xl bg-green-700 px-5 text-sm font-semibold text-white disabled:opacity-60">{form.isSaving ? 'Menyimpan...' : 'Simpan transaksi'}</button>
          </div>
          {form.saveFeedback && !form.nameDialog && <p role={form.saveFeedback.type === 'error' ? 'alert' : 'status'} className={`mt-3 rounded-xl p-3 text-sm ${form.saveFeedback.type === 'error' ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-800'}`}>{form.saveFeedback.message}</p>}
          <p className="mt-3 text-center text-xs text-slate-500">Transaksi disimpan di browser pada perangkat ini.</p>
        </div>
      </fieldset>
      {form.nameDialog && <BottomSheet title="Siapa yang menyerahkan uang?" busy={form.isSaving} onCancel={form.closeNameDialog}>
        <fieldset disabled={form.isSaving} className="min-w-0">
          <HandoverPersonSelector value={form.candidatePerson} onValueChange={form.chooseCandidate} error={form.errors.handedBy} errorId="sheet-person-error" />
        </fieldset>
        {form.saveFeedback?.type === 'error' && <p role="alert" className="mt-3 text-sm text-red-700">{form.saveFeedback.message}</p>}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button type="button" disabled={form.isSaving} onClick={form.closeNameDialog} className="min-h-12 rounded-xl border border-slate-300 px-4 font-semibold disabled:opacity-50">Batal</button>
          <button type="button" disabled={form.isSaving || form.candidatePerson === null} onClick={() => { void form.confirmName() }} className="min-h-12 rounded-xl bg-green-700 px-4 font-semibold text-white disabled:opacity-50">{form.isSaving ? 'Menyimpan...' : 'Simpan transaksi'}</button>
        </div>
      </BottomSheet>}
      {form.pendingMode && <BottomSheet title="Ganti mode input?" busy={form.isSaving} onCancel={form.cancelMode}>
        <p className="text-sm leading-6 text-slate-600">{paymentMode ? 'Harga asli' : 'Uang kembalian'} {form.modeAmount === null ? '' : formatRupiah(form.modeAmount)} belum dapat dikonversi. Nominal ini akan dikosongkan. Uang yang dibayarkan, nama, dan catatan tetap dipertahankan.</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button type="button" onClick={form.cancelMode} className="min-h-12 rounded-xl border border-slate-300 px-4 font-semibold">Batal</button>
          <button type="button" onClick={form.confirmMode} className="min-h-12 rounded-xl bg-green-700 px-4 font-semibold text-white">Ganti mode</button>
        </div>
      </BottomSheet>}
    </section>
  )
}
