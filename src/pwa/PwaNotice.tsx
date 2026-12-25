import { useState } from 'react'
import { pwaClient } from './pwaClient'
import { useUpdateBlocked } from './updateBlockers'
import { usePwaState } from './usePwaState'

export function PwaNotice() {
  const state = usePwaState()
  const blocked = useUpdateBlocked()
  const [dismissed, setDismissed] = useState(false)
  if (state.updateAvailable && !dismissed) return (
    <aside aria-label="Pembaruan aplikasi" className="mb-6 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm text-green-950">
      <p className="font-semibold">Versi baru QuickCash tersedia</p>
      <p className="mt-2 leading-6">Pembaruan memuat ulang aplikasi. Transaksi yang sudah tersimpan tetap tersedia.</p>
      {blocked && <p className="mt-2 leading-6">Selesaikan atau reset input, lalu tutup pratinjau restore sebelum memperbarui.</p>}
      {state.updateError && <p className="mt-2" role="alert">Pembaruan belum selesai. Silakan coba lagi saat terhubung internet.</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={blocked || state.updating} onClick={pwaClient.update}
          className="min-h-11 rounded-xl bg-green-700 px-4 py-2 font-semibold text-white disabled:opacity-50">
          {state.updating ? 'Memperbarui...' : 'Perbarui sekarang'}
        </button>
        <button type="button" disabled={state.updating} onClick={() => setDismissed(true)} className="min-h-11 rounded-xl px-4 py-2 font-semibold">Nanti</button>
      </div>
    </aside>
  )
  if (state.notice && !state.updateAvailable) return (
    <aside aria-label="Aplikasi offline" className="mb-6 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm text-green-950">
      <p className="font-semibold">QuickCash siap digunakan offline</p>
      <p className="mt-2 leading-6">Halaman aplikasi sudah tersimpan di perangkat ini. Tetap buat backup transaksi secara berkala.</p>
      <button type="button" onClick={pwaClient.dismiss} className="mt-2 min-h-11 rounded-xl px-3 font-semibold">Mengerti</button>
    </aside>
  )
  return null
}
