# QuickCash

Aplikasi pencatatan transaksi tunai sederhana untuk kasir toko tradisional.
Target utama adalah iPhone, dengan pendekatan mobile-first dan offline-first.

## Status pengembangan

- Tahap 1: inisialisasi proyek selesai.
- Tahap 2: fondasi antarmuka selesai.
- Tahap 3: antarmuka kasir selesai.
- Tahap 4: business logic dan validasi transaksi selesai.
- Tahap 5: penyimpanan transaksi lokal selesai.
- Tahap berikutnya: riwayat transaksi, pencarian, edit, dan pembatalan.

## Sudah tersedia

- Layout mobile dengan warna utama hijau.
- Header QuickCash dan akses Pengaturan.
- Navigasi bawah: Kasir, Riwayat, dan Statistik.
- Routing menggunakan HashRouter.
- Input manual pembayaran dan kembalian dengan format rupiah.
- Tombol pembayaran cepat 100 rb–1 juta dan tambahan +50 rb.
- Tombol kembalian Pas, +5 rb, +10 rb, +20 rb, dan +50 rb.
- Pilihan delapan nama orang yang menyerahkan uang.
- Perhitungan harga asli secara otomatis.
- Reset input pembayaran dan reset seluruh formulir.
- Validasi nominal, pilihan nama, dan batas integer aman.
- Pesan wajib isi muncul setelah menekan Simpan.
- Penyimpanan transaksi lokal menggunakan Dexie dan IndexedDB.
- ID unik serta timestamp pencatatan otomatis.
- Penguncian formulir selama penyimpanan untuk mencegah submit ganda.
- Input dikosongkan setelah penyimpanan berhasil.
- Input dipertahankan jika penyimpanan gagal dan dapat dicoba kembali.

Halaman Riwayat, Statistik, dan Pengaturan masih berupa placeholder.

Pencarian riwayat, statistik, backup/restore, dan dukungan
PWA/offline belum diimplementasikan.

## Teknologi

React, TypeScript, Vite, Tailwind CSS, React Router,
Lucide React, Dexie, dan IndexedDB.

Pengujian menggunakan Vitest, fake-indexeddb,
React Testing Library, dan jsdom.

## Menjalankan proyek

Gunakan Node.js yang kompatibel dengan Vite. Pengembangan awal
menggunakan Node.js v24.16.0 dan npm 11.13.0.

```powershell
npm ci
npm run dev
```

Buka alamat lokal yang ditampilkan terminal.

## Pemeriksaan

```powershell
npm test
npm run lint
npm run build
```

Untuk melihat hasil production build secara lokal:

```powershell
npm run preview
```

## Pengujian Tahap 2

- ESLint, TypeScript, dan production build berhasil.
- Navigasi seluruh halaman berhasil.
- Refresh pada halaman Riwayat berhasil.
- Tombol Back browser berhasil.
- Tampilan diperiksa pada simulasi viewport 428 × 926 di Chrome.


## Pemeriksaan Tahap 3

- ESLint berhasil.
- TypeScript dan production build berhasil.
- Input nominal dan penolakan format tidak valid telah dicoba.
- Tampilan formulir kosong dan terisi telah diperiksa di Chrome.
- Contoh pembayaran Rp400.000 dan kembalian Rp20.000
  menampilkan harga asli Rp380.000.
- Nama yang dipilih ditampilkan dengan penanda aktif.
- Tombol Simpan transaksi masih nonaktif.


## Pemeriksaan Tahap 4

- 70 unit test kalkulasi, penambahan nominal, dan validasi berhasil.
- ESLint, TypeScript, dan production build berhasil.
- Logika formulir dipisahkan melalui useCashierForm.
- Pesan wajib isi baru muncul setelah menekan Simpan.
- Koreksi input menghapus pesan terkait tanpa memunculkan
  pesan wajib isi berikutnya secara otomatis.
- Reset mengosongkan formulir dan pesan kesalahan.
- Input tidak valid dan penambahan yang melewati batas aman ditolak.
- Tombol Simpan belum melakukan penyimpanan database.


## Pemeriksaan Tahap 5

- Total 89 test berhasil:
  - 70 test logika transaksi.
  - 12 test repository database.
  - 7 test alur formulir.
- ESLint, TypeScript, dan production build berhasil.
- Repository memvalidasi ulang data sebelum menyimpan.
- ID unik, nama, nominal, status, dan timestamp tersimpan.
- Input dikosongkan hanya setelah penyimpanan berhasil.
- Gagal simpan mempertahankan input dan mengizinkan percobaan ulang.
- Permintaan simpan berulang selama proses berlangsung diabaikan.
- Persistensi diperiksa melalui production preview localhost:4173.
- Record tetap tersedia setelah tab ditutup dan dibuka kembali.
- Tampilan diperiksa pada simulasi viewport 428 × 926 di Chrome.

Pengujian langsung di Safari iPhone belum dilakukan.