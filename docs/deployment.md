# Publikasi QuickCash dan pemasangan iPhone

Alamat aplikasi: https://stevenlie25.github.io/quickcash/.

## Status terverifikasi — 25 Desember 2026

- PR #10 telah di-merge ke main dan GitHub Pages telah diaktifkan melalui GitHub Actions.
- Job **Test, lint and build** dan **Publish GitHub Pages** berhasil.
- Hasil CI: 448 test lulus pada 18 file pengujian.
- Pengguna mengonfirmasi aplikasi berjalan sesuai pada iPhone fisik, termasuk tanpa internet.
- Proyek lokal telah disinkronkan ke main setelah merge dengan working tree bersih.

Langkah di bawah tetap menjadi panduan deployment berikutnya dan pemeriksaan ulang.
Konfirmasi iPhone berasal dari pengujian manual pengguna; rincian hasil setiap
butir checklist tidak dicatat terpisah.

## 1. Pemeriksaan lokal

```powershell
npm test
npm run lint
npm run build:pages
npm run preview:pages
```

Buka `http://localhost:4173/quickcash/`, atau port yang ditampilkan terminal.
Gunakan path `/quickcash/`. Tunggu status siap offline, lalu periksa seluruh halaman.
Untuk pengujian browser otomatis dengan profil terpisah dan data sintetis:

```powershell
npm run test:pwa
```

Build biasa (`npm run build`) dan development tetap di root `/`.
Mode deployment di `vite.config.ts` dan base yang diperiksa skrip artifact
ditetapkan khusus repository `quickcash`. Jika nama repository/alamat hosting berubah,
sesuaikan base, skrip pemeriksaan, skrip browser, serta dokumentasi sebelum build.

## 2. Commit, push, dan PR

Periksa file yang akan dikirim dan commit pada `feature/github-pages-deployment`,
lalu push branch tersebut dan buat PR menuju `main`.
Pada PR, tunggu job **Test, lint and build** berhasil. PR tidak memublikasikan situs.

## 3. Aktifkan Pages di GitHub

Sebaiknya lakukan sebelum merge pertama yang membawa workflow ini:

1. Buka https://github.com/stevenlie25/quickcash/settings/pages.
2. Di **Build and deployment**, pilih **Source: GitHub Actions**.
3. Gunakan workflow yang sudah disertakan dalam PR; tidak perlu membuat workflow kedua.
4. Jika pengaturan Pages tidak tersedia, periksa izin administrator serta ketersediaan
   GitHub Pages untuk visibilitas repository dan paket akun yang digunakan.

Workflow memakai token bawaan `GITHUB_TOKEN`; tidak membutuhkan PAT atau secret hosting tambahan.
Izin `pages: write` dan `id-token: write` hanya berada pada job deployment main.
Build/validasi menggunakan izin baca repository.

## 4. Merge dan publikasi

1. Merge PR setelah pemeriksaan berhasil.
2. Buka https://github.com/stevenlie25/quickcash/actions.
3. Tunggu workflow **Validate and deploy QuickCash** selesai:
   **Test, lint and build**, lalu **Publish GitHub Pages**.
4. Buka URL pada hasil deployment/environment `github-pages`.
5. Jika menggunakan **Run workflow**, pilih branch **main**.
   Pemanggilan dari branch lain hanya melakukan validasi, bukan publikasi.

Workflow memakai Node.js 24, `npm ci`, `npm test`, `npm run lint`, dan `npm run build:pages`.
Hanya isi `dist` yang diunggah. Pengujian browser otomatis tetap merupakan pemeriksaan lokal;
runner CI tidak mengunduh atau memasang browser tambahan.
Transaksi fiktif dalam IndexedDB komputer tidak menjadi bagian artifact atau repository.

## 5. Periksa alamat HTTPS

- Kasir, Riwayat, Statistik, dan Pengaturan terbuka tanpa halaman kosong.
- Ikon/favicon tampil dan status siap offline tercapai.
- Refresh di `#/riwayat` dan `#/statistik` tetap berfungsi; aplikasi memakai HashRouter.
- Tidak ada error JavaScript atau 404 pada aset di Network/Console.
- Jangan menulis URL server seperti `/quickcash/riwayat`; route aplikasi menggunakan hash.

## 6. Pasang dan periksa pada iPhone

1. Buka https://stevenlie25.github.io/quickcash/ menggunakan Safari.
2. Pilih **Bagikan**, lalu **Tambahkan ke Layar Utama** dan konfirmasi pemasangan.
3. Buka melalui ikon QuickCash dan tunggu status **siap digunakan offline**.
4. Mulai dari database kosong. Tidak perlu restore transaksi fiktif komputer.
5. Coba satu transaksi uji, periksa nominal/kembalian/nama serta Riwayat.
6. Tutup dan buka kembali aplikasi; transaksi harus tetap tersedia.
7. Aktifkan mode pesawat dan pastikan Wi-Fi juga tidak tersambung.
8. Buka ulang, pindah halaman, simpan/edit/batalkan transaksi uji, dan periksa total.
9. Buat backup JSON ke Files dan pastikan file tersimpan. Coba pratinjau restore
   dan restore file yang sama; transaksi tidak boleh mengganda.
10. Kembalikan koneksi. Pada pembaruan berikutnya, uji pilihan **Nanti** dan
    **Perbarui sekarang**; input yang belum selesai harus mengunci pembaruan.

Transaksi uji dapat dibatalkan sehingga tidak masuk total penjualan selesai.
Simpan backup catatan nyata secara berkala. Data tetap lokal pada browser/perangkat;
GitHub Pages hanya menyajikan aplikasi, bukan sinkronisasi atau penyimpanan transaksi.

## Troubleshooting

| Gejala | Pemeriksaan |
| --- | --- |
| Job configure/deploy gagal | Periksa Source Pages sudah GitHub Actions; setelah diperbaiki, jalankan ulang workflow pada main. |
| Situs 404 setelah merge | Pastikan job Publish berhasil, URL memakai `/quickcash/`, dan tunggu publikasi selesai. |
| Halaman kosong/aset 404 | Pastikan workflow menjalankan build:pages dan mengunggah dist dari build tersebut. |
| Preview lokal tidak cocok | Pasangkan build:pages dengan preview:pages; periksa port yang digunakan. |
| Versi lama masih terbuka | Sambungkan internet, kembali ke aplikasi, lalu gunakan pemberitahuan pembaruan atau Pengaturan. |
| Tombol pembaruan nonaktif | Selesaikan/reset input, tutup edit/pembatalan dan pratinjau restore, serta tunggu proses simpan. |
| Data komputer tidak muncul di iPhone | Normal: data lokal terpisah. Untuk penggunaan ini, iPhone memang dimulai kosong. |

GitHub Pages mengatur cache/header servernya sendiri. File `_headers` milik platform
lain tidak dipakai. Service worker memakai `updateViaCache: none` ketika memeriksa versi;
publikasi tidak memaksa tab pengguna memuat ulang dan tidak menghapus IndexedDB.

## Rujukan konfigurasi

- [Vite: GitHub Pages](https://vite.dev/guide/static-deploy#github-pages)
- [GitHub: publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

Publikasi HTTPS, workflow GitHub, serta penggunaan iPhone fisik secara offline telah
berhasil dikonfirmasi. Setelah perubahan aplikasi berikutnya, ulangi pemeriksaan
yang relevan dan tetap simpan backup transaksi nyata secara berkala.
