# QuickCash

Aplikasi pencatatan transaksi tunai sederhana untuk kasir toko tradisional.
Target utama adalah iPhone, dengan pendekatan mobile-first dan offline-first.

## Status pengembangan

- Tahap 1: inisialisasi proyek selesai.
- Tahap 2: fondasi antarmuka selesai.
- Tahap 3: antarmuka kasir selesai.
- Tahap berikutnya: business logic dan validasi transaksi.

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
- Tombol Simpan transaksi yang sementara dinonaktifkan.

Halaman Riwayat, Statistik, dan Pengaturan masih berupa placeholder.

Validasi bisnis lengkap, database lokal, pencarian riwayat,
statistik, backup/restore, dan dukungan PWA/offline belum
diimplementasikan. Data input belum disimpan ke database.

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

Pengujian langsung di Safari iPhone belum dilakukan.

## Pemeriksaan Tahap 3

- ESLint berhasil.
- TypeScript dan production build berhasil.
- Input nominal dan penolakan format tidak valid telah dicoba.
- Tampilan formulir kosong dan terisi telah diperiksa di Chrome.
- Contoh pembayaran Rp400.000 dan kembalian Rp20.000
  menampilkan harga asli Rp380.000.
- Nama yang dipilih ditampilkan dengan penanda aktif.
- Tombol Simpan transaksi masih nonaktif.

Pengujian langsung di Safari iPhone belum dilakukan.