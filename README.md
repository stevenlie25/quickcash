# QuickCash

Aplikasi pencatatan transaksi tunai sederhana untuk kasir toko tradisional.
Target utama adalah iPhone, dengan pendekatan mobile-first dan offline-first.

## Status pengembangan

- Tahap 1: inisialisasi proyek selesai.
- Tahap 2: fondasi antarmuka selesai.
- Tahap 3: antarmuka kasir selesai.
- Tahap 4: business logic dan validasi transaksi selesai.
- Tahap berikutnya: database lokal menggunakan Dexie dan IndexedDB.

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
- Tombol Simpan saat ini memeriksa isian tanpa menyimpan transaksi.

Halaman Riwayat, Statistik, dan Pengaturan masih berupa placeholder.

Database lokal, pencarian riwayat, statistik, backup/restore,
dan dukungan PWA/offline belum diimplementasikan.
Data input belum disimpan ke database.

## Teknologi

React, TypeScript, Vite, Tailwind CSS, React Router, dan Lucide React.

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

Pengujian langsung di Safari iPhone belum dilakukan.