import { formatDateTime } from '../../utils/date'
import { useBackupRestore } from './hooks/useBackupRestore'
import { PwaSettings } from '../../pwa/PwaSettings'

const buttonClass = 'min-h-11 rounded-xl px-4 py-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700 disabled:cursor-not-allowed disabled:opacity-60'

export default function SettingsPage() {
  const actions = useBackupRestore()
  const busy = actions.operation !== null
  const preview = actions.preview

  return (
    <section aria-labelledby="settings-title">
      <h1 id="settings-title" className="text-2xl font-bold tracking-tight text-slate-900">
        Pengaturan
      </h1>
      <p className="mt-2 text-sm leading-6 text-slate-500">
        Simpan cadangan catatan dan pulihkan dari file QuickCash.
      </p>
      <PwaSettings />

      <section aria-labelledby="backup-title" className="mt-6 rounded-3xl border border-slate-200 bg-white p-5">
        <h2 id="backup-title" className="text-lg font-semibold text-slate-900">Backup JSON</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Mencakup seluruh transaksi, termasuk yang dibatalkan dan di luar masa magang.
          Filter Riwayat tidak membatasi isi backup.
        </p>
        <button type="button" disabled={busy} onClick={() => { void actions.exportBackup() }}
          className={`${buttonClass} mt-4 w-full bg-green-700 text-white hover:bg-green-800`}>
          {actions.operation === 'backup' ? 'Menyiapkan backup...' : 'Unduh backup JSON'}
        </button>
        <p className="mt-3 text-xs leading-5 text-slate-500">
          Simpan salinan file di tempat yang mudah ditemukan. Data website dapat hilang
          saat penyimpanan browser dibersihkan.
        </p>
      </section>

      <section aria-labelledby="restore-title" aria-busy={busy}
        className="mt-5 rounded-3xl border border-slate-200 bg-white p-5">
        <h2 id="restore-title" className="text-lg font-semibold text-slate-900">Restore backup</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Tambahkan transaksi yang belum ada. ID yang sudah ada tetap memakai data perangkat;
          duplikat dan konflik tidak ditimpa.
        </p>
        <label htmlFor="restore-file" className="mt-4 block text-sm font-semibold text-slate-700">
          Pilih file backup JSON
        </label>
        <input id="restore-file" type="file" accept=".json,application/json" disabled={busy}
          aria-describedby="restore-file-hint"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            if (file) void actions.selectFile(file)
          }}
          className="mt-2 block min-h-11 w-full min-w-0 max-w-full rounded-xl border border-slate-200 p-2 text-base text-slate-700 file:mr-3 file:min-h-11 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:text-sm file:font-semibold disabled:opacity-60" />
        <p id="restore-file-hint" className="mt-2 text-xs leading-5 text-slate-500">
          Maksimal 10 MB. Memilih file hanya memeriksa isinya; data ditambahkan setelah konfirmasi.
        </p>

        {actions.operation === 'read' && <p role="status" className="mt-4 text-sm text-slate-500">Memeriksa file backup...</p>}

        {preview && (
          <section aria-labelledby="restore-preview-title" className="mt-5 rounded-2xl border border-green-200 bg-green-50 p-4">
            <h3 id="restore-preview-title" className="font-semibold text-green-900">Pratinjau restore</h3>
            <p className="mt-2 break-words text-sm text-slate-700 [overflow-wrap:anywhere]">{preview.filename}</p>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              Dibuat: {formatDateTime(Date.parse(preview.parsed.data.exportedAt))}
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              {[
                ['Total dalam file', preview.summary.totalCount],
                ['Akan ditambahkan', preview.summary.newCount],
                ['Duplikat dilewati', preview.summary.duplicateCount],
                ['Konflik dilewati', preview.summary.conflictCount],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs leading-5 text-slate-600">{label}</dt>
                  <dd className="mt-1 font-bold text-slate-900 tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs leading-5 text-slate-600">
              {preview.summary.completedCount} selesai dan {preview.summary.cancelledCount} dibatalkan.
              {' '}{preview.summary.outsidePeriodCount} catatan di luar masa magang tetap disimpan,
              tetapi tidak masuk laporan magang.
            </p>
            {preview.parsed.sourceVersion === 1 && (
              <p className="mt-2 text-xs leading-5 text-slate-600">
                Backup versi 1: nama yang belum tersedia dipertahankan sebagai Belum dicatat.
              </p>
            )}
            <p className="mt-3 text-sm leading-6 text-green-900">
              Konfirmasikan penambahan {preview.summary.newCount} transaksi. Catatan perangkat tetap dipertahankan.
            </p>
            <div className="mt-4 grid gap-2">
              <button type="button" disabled={busy || preview.summary.newCount === 0}
                onClick={() => { void actions.confirmRestore() }}
                className={`${buttonClass} bg-green-700 text-white hover:bg-green-800`}>
                {actions.operation === 'restore' ? 'Memulihkan...' : 'Konfirmasi restore'}
              </button>
              <button type="button" disabled={busy} onClick={actions.cancelPreview}
                className={`${buttonClass} border border-slate-300 bg-white text-slate-700 hover:bg-slate-100`}>
                Batal
              </button>
            </div>
            {preview.summary.newCount === 0 && (
              <p className="mt-3 text-sm text-slate-600">Tidak ada transaksi baru untuk ditambahkan.</p>
            )}
          </section>
        )}
      </section>

      {actions.feedback && (
        <p role={actions.feedback.type === 'error' ? 'alert' : 'status'}
          className={`mt-4 rounded-xl p-4 text-sm leading-6 ${actions.feedback.type === 'error'
            ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-900'}`}>
          {actions.feedback.message}
        </p>
      )}
    </section>
  )
}
