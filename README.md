# QuickCash

Aplikasi pencatatan transaksi tunai sederhana untuk kasir toko tradisional.
Target utama adalah iPhone, dengan pendekatan mobile-first dan offline-first.

## Status pengembangan

- Tahap 1: inisialisasi proyek selesai.
- Tahap 2: fondasi antarmuka selesai.
- Tahap 3: antarmuka kasir selesai.
- Tahap 4: business logic dan validasi transaksi selesai.
- Tahap 5: penyimpanan transaksi lokal selesai.
- Tahap 6: riwayat, pencarian, filter, edit, dan pembatalan transaksi selesai.
- Tahap 7: ringkasan harian selesai.
- Tahap berikutnya: statistik dan grafik.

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
- Riwayat transaksi yang diperbarui otomatis saat data berubah.
- Urutan transaksi terbaru berdasarkan waktu pencatatan awal.
- Kartu transaksi dengan nominal, nama, status, dan detail pencatatan.
- Tampilan tanggal dan jam mengikuti zona waktu perangkat.
- Pencarian nama, ID transaksi, dan catatan berdasarkan potongan teks.
- Pencarian nominal pembayaran, kembalian, dan harga asli secara tepat.
- Filter periode, tanggal, jam, nama, dan status transaksi.
- Filter diterapkan setelah menekan Terapkan.
- Edit nominal, nama, dan catatan dengan perhitungan ulang harga asli.
- Edit mempertahankan ID dan waktu pencatatan awal.
- Pembatalan dengan konfirmasi tanpa menghapus record.
- Transaksi yang dibatalkan tetap tersedia dan tidak dapat diedit.
- Penguncian kontrol selama edit dan pembatalan diproses.
- Kegagalan edit mempertahankan draft dan mengizinkan percobaan ulang.
- Ringkasan hari ini di halaman Kasir: penjualan tercatat, jumlah transaksi,
  total pembayaran, dan total kembalian.
- Ringkasan hanya menghitung transaksi selesai pada tanggal lokal perangkat.
- Total diperbarui otomatis setelah simpan, edit, dan pembatalan transaksi.
- Tanggal ringkasan berganti otomatis saat tengah malam atau aplikasi kembali aktif.
- Loading dan kegagalan baca dibedakan dari total nol; tersedia tombol coba lagi.
- Total di luar batas integer aman ditolak agar nominal tidak dibulatkan diam-diam.

Halaman Statistik dan Pengaturan masih berupa placeholder.

Statistik, backup/restore, instalasi PWA, dan cache aplikasi untuk
penggunaan offline belum diimplementasikan. Penyimpanan transaksi
lokal menggunakan IndexedDB sudah tersedia.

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


## Pemeriksaan Tahap 6

- Total 183 test berhasil pada 6 file pengujian:
  - 70 test logika transaksi.
  - 33 test pencarian transaksi.
  - 32 test filter transaksi.
  - 31 test repository database.
  - 7 test alur formulir kasir.
  - 10 test integrasi antarmuka edit dan pembatalan.
- ESLint, TypeScript, dan production build berhasil.
- Pencarian mencakup nama, ID, catatan, dan nominal transaksi.
- Pencarian nominal menerima format seperti 300000 atau Rp300.000.
- Pencarian digabungkan dengan filter menggunakan kondisi AND.
- Filter tanggal mencakup seluruh tanggal akhir yang dipilih.
- Jam awal termasuk dalam hasil, sedangkan jam akhir tidak termasuk.
- Batas tanggal, jam, pergantian tahun, tahun kabisat, dan DST diuji.
- Hasil edit tersimpan dan harga asli dihitung kembali.
- ID serta waktu pencatatan awal tetap setelah edit.
- Pembatalan mempertahankan record dan mencatat waktu pembatalan.
- Pembatalan berulang mempertahankan waktu pembatalan pertama.
- Edit pada transaksi yang dibatalkan ditolak.
- Kegagalan penulisan dan rollback database diuji.
- Edit dan pembatalan bersamaan tidak mengaktifkan kembali transaksi.
- Pesan wajib isi pada form edit muncul setelah menekan Simpan perubahan.
- Draft tetap tersedia ketika penyimpanan edit gagal.
- Kontrol terkunci selama proses dan permintaan berulang diabaikan.
- Riwayat mengikuti perubahan data dan filter yang sedang aktif.

## Pemeriksaan Tahap 7

- Total 246 test berhasil pada 9 file pengujian.
- 39 test baru untuk kalkulasi ringkasan dan batas tanggal lokal.
- 6 test baru untuk pergantian hari, perubahan zona waktu, dan pembersihan timer.
- 10 test integrasi baru untuk ringkasan, formulir Kasir, dan live query database.
- 8 test query rentang tanggal ditambahkan; total test repository menjadi 39.
- ESLint, TypeScript, dan production build berhasil.
- Ringkasan menggunakan createdAt, bukan waktu edit terakhir.
- Transaksi batal dan transaksi dari hari lain tidak ikut dihitung.
- Batas awal hari inklusif dan awal hari berikutnya eksklusif.
- Hari DST dengan panjang 23 atau 25 jam tetap menggunakan batas kalender lokal.
- Pembaruan otomatis mengikuti simpan, edit, dan pembatalan tanpa reload.
- Tengah malam, kembali dari background, dan perubahan jam/zona waktu diuji.
- Total hari sebelumnya tidak ditampilkan saat menunggu query hari baru.
- Kegagalan baca dan total di luar batas aman tidak ditampilkan sebagai nol.
- Query menggunakan index createdAt tanpa perubahan schema database.
- Pengujian otomatis memakai database percobaan, bukan data browser pengguna.

Pengujian langsung di Safari iPhone belum dilakukan.
