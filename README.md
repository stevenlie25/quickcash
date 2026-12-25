# QuickCash

Aplikasi pencatatan transaksi tunai sederhana untuk kasir toko tradisional.
Target utama adalah iPhone, dengan pendekatan mobile-first dan offline-first.

## Cakupan penggunaan

QuickCash diprioritaskan untuk membantu mengingat dan memeriksa transaksi harian
selama magang **25 Desember 2026 sampai 5 Februari 2027**, sebanyak 43 tanggal kalender.

- Desember 2026: 25-31 Desember.
- Januari 2027: 1-31 Januari.
- Februari 2027: 1-5 Februari.
- Selama magang: seluruh periode tersebut.

Batas ini mengatur Riwayat dan Statistik, bukan retensi atau penghapusan data.
Catatan di luar periode tetap tersimpan; Kasir tetap dapat dipakai setelah magang.
Tidak ada penghapusan otomatis setelah 30 hari atau saat berganti bulan.
Prioritas berikutnya adalah backup/restore sederhana, PWA offline, dan pemasangan iPhone.

## Status pengembangan

- Tahap 1: inisialisasi proyek selesai.
- Tahap 2: fondasi antarmuka selesai.
- Tahap 3: antarmuka kasir selesai.
- Tahap 4: business logic dan validasi transaksi selesai.
- Tahap 5: penyimpanan transaksi lokal selesai.
- Tahap 6: riwayat, pencarian, filter, edit, dan pembatalan transaksi selesai.
- Tahap 7: ringkasan harian selesai.
- Tahap 8: statistik dan grafik harian khusus masa magang selesai.
- Tahap berikutnya: ekspor laporan, backup, dan restore.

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
- Riwayat secara bawaan menampilkan hari ini; pilihan lainnya Kemarin,
  Pilih tanggal dalam masa magang, dan Selama magang.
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
- Halaman Statistik dengan empat indikator: penjualan tercatat, jumlah transaksi,
  total pembayaran, dan total kembalian.
- Pilihan Desember 2026, Januari 2027, Februari 2027, dan Selama magang.
- Pilihan awal mengikuti bulan magang saat ini; setelah magang memakai Selama magang.
- Grafik batang SVG interaktif dengan pemilihan periode dan tabel nilai tepat.
- Grafik selalu harian, maksimal 43 tanggal; tidak ada pengelompokan lintas tahun.
- Grafik berhenti pada hari ini atau akhir periode magang, mana yang lebih awal.
- Bulan mendatang menampilkan Periode belum dimulai tanpa indikator nol palsu.
- Tanggal yang sudah berlangsung tanpa catatan transaksi selesai ditampilkan nol.
- Statistik dan grafik diperbarui otomatis setelah simpan, edit, dan pembatalan.
- Hasil periode lama disembunyikan selama menunggu data periode baru.

Halaman Pengaturan masih berupa placeholder.

Ekspor laporan, backup/restore, instalasi PWA, dan cache aplikasi untuk
penggunaan offline belum diimplementasikan. Penyimpanan transaksi
lokal menggunakan IndexedDB sudah tersedia.

## Teknologi

React, TypeScript, Vite, Tailwind CSS, React Router,
Lucide React, Dexie, dan IndexedDB.

Grafik menggunakan SVG tanpa dependensi grafik tambahan. Halaman Statistik
dimuat terpisah saat dibuka agar kode grafik tidak membebani halaman awal.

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

## Pemeriksaan Tahap 8

- Total 319 test berhasil pada 12 file pengujian.
- 40 test unit Statistik untuk periode magang, empat indikator, dan grafik harian.
- 41 test filter Riwayat mencakup tanggal magang, pilihan tanggal tunggal, jam, dan rentang nominal.
- 15 test integrasi Statistik, ditambah 9 test integrasi khusus Riwayat masa magang dan nominal.
- 10 test edit/pembatalan tetap lulus dengan fixture tanggal selama magang.
- ESLint, TypeScript, dan production build berhasil.
- Semua perhitungan hanya memasukkan transaksi completed berdasarkan createdAt.
- Batas mulai 25 Desember 2026 inklusif, batas akhir 6 Februari 2027 eksklusif.
- Desember memuat 7 tanggal, Januari 31, Februari 5, dan seluruh magang 43.
- Empat zona waktu diperiksa; seluruh batas menggunakan kalender lokal perangkat.
- Tanggal mendatang tidak dibuat sebagai batang nol dan tidak ikut dihitung.
- Bulan yang belum dimulai tidak menjalankan query transaksi atau menampilkan indikator nol.
- Grafik dan tabel memakai data agregasi yang sama, hanya untuk tanggal yang sudah berlangsung.
- Rekap akhir tetap dapat dibaca setelah 5 Februari dan grafik tidak bertambah lagi.
- Riwayat menampilkan hari ini secara bawaan, serta mendukung Kemarin dan tanggal pilihan.
- Input tanggal dibatasi 25 Desember-5 Februari melalui UI dan validasi business logic.
- Draft filter baru diterapkan setelah Terapkan; input tidak valid mempertahankan hasil aktif.
- Hapus pencarian dan filter membuka seluruh masa magang; Reset mengembalikan Hari ini.
- Filter Nominal transaksi memakai harga asli (pembayaran dikurangi kembalian), dengan bawaan Semua nominal.
- Rentang nominal: di bawah Rp100 ribu, Rp100–<250 ribu, Rp250–<500 ribu, Rp500 ribu–<1 juta, dan Rp1 juta ke atas.
- Tepat Rp100 ribu, Rp250 ribu, Rp500 ribu, dan Rp1 juta masuk rentang yang dimulai pada nilai tersebut.
- Nominal digabungkan dengan tanggal, jam, nama, status, dan pencarian menggunakan kondisi AND setelah Terapkan.
- Reset serta Hapus pencarian dan filter mengembalikan nominal ke Semua nominal.
- Batas nominal, pembaruan hasil setelah edit/pembatalan, dan kontrol Terapkan/Reset diuji.
- Catatan di luar periode tetap tersimpan dan Kasir tidak dikunci setelah masa magang.
- Tidak ada perubahan schema atau penghapusan database.
- Indikator kosong menghasilkan nol; kegagalan baca dan overflow menghasilkan pesan jelas.
- Query periode baru tidak menampilkan hasil lama selama loading.
- Simpan, edit, pembatalan, percobaan ulang, dan pergantian hari diperiksa melalui database percobaan.
- Route Statistik aplikasi dan kontrol pemilihan nilai grafik diuji.
- Periode magang ditetapkan di src/constants/internship.ts untuk dipakai bersama.

Pengujian langsung di Safari iPhone belum dilakukan.
