import { pwaClient } from './pwaClient'
import { usePwaState } from './usePwaState'
import { useUpdateBlocked } from './updateBlockers'

const descriptions = {
  development: 'Mode pengembangan. Cache offline diuji melalui production build dan preview.',
  unsupported: 'Offline aplikasi membutuhkan HTTPS dan browser yang mendukung service worker. Localhost juga dapat digunakan untuk pengujian.',
  installing: 'Menyiapkan halaman untuk offline. Tetap terhubung internet sampai proses selesai.',
  ready: 'Halaman aplikasi siap digunakan offline pada browser dan alamat ini.',
  error: 'Halaman offline belum siap. Sambungkan internet lalu coba lagi.',
}

export function PwaSettings() {
  const state = usePwaState()
  const blocked = useUpdateBlocked()
  return (
    <section aria-labelledby="pwa-title" className="mt-6 rounded-3xl border border-slate-200 bg-white p-5">
      <h2 id="pwa-title" className="text-lg font-semibold text-slate-900">Aplikasi dan offline</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">{descriptions[state.status]}</p>
      {state.status === 'error' && <button type="button" onClick={() => { pwaClient.dispose(); void pwaClient.start() }}
        className="mt-3 min-h-11 rounded-xl bg-green-700 px-4 font-semibold text-white">Coba siapkan offline</button>}
      {state.updateAvailable && <>
        <p className="mt-3 text-sm leading-6 text-green-800">Versi baru tersedia.{blocked ? ' Selesaikan input atau proses yang sedang berjalan terlebih dahulu.' : ''}</p>
        <button type="button" disabled={blocked || state.updating} onClick={pwaClient.update}
          className="mt-3 min-h-11 rounded-xl bg-green-700 px-4 font-semibold text-white disabled:opacity-50">
          {state.updating ? 'Memperbarui...' : 'Perbarui aplikasi'}
        </button>
        {state.updateError && <p role="alert" className="mt-3 text-sm text-red-700">Pembaruan belum selesai. Silakan coba lagi.</p>}
      </>}
      <p className="mt-4 text-sm leading-6 text-slate-600">
        Untuk memasang di iPhone, buka alamat HTTPS QuickCash di Safari, pilih Bagikan,
        lalu Tambahkan ke Layar Utama. Tunggu status siap offline sebelum memakainya tanpa internet.
      </p>
      <p className="mt-3 text-xs leading-5 text-slate-500">
        Data disimpan di perangkat ini. Pembaruan aplikasi tidak menghapus database.
        Menghapus data website atau aplikasi dapat menghilangkan catatan; simpan backup JSON di Files.
      </p>
    </section>
  )
}
