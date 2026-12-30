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
Backup/restore dan PWA offline sudah tersedia. Aplikasi telah dipublikasikan melalui
HTTPS di GitHub Pages. Pada 25 Desember 2026, pengguna mengonfirmasi penggunaan
pada iPhone fisik berjalan sesuai, termasuk tanpa koneksi internet.

## Revisi alur Kasir (27 Desember 2026)

Alur terbaru memasukkan harga asli dan uang yang dibayarkan untuk menghitung kembalian.
Tersedia tombol 000 khusus harga asli, Uang pas, dan catatan transaksi opsional.
Panduan review dan perlindungan data: [docs/cashier-revision.md](docs/cashier-revision.md).
Revisi harga-asli-dahulu ini telah dipublikasikan melalui PR #12.

## Revisi Tahap 1 — dua mode Kasir (30 Desember 2026)

Implementasi lokal tersedia pada branch `feature/dual-cashier-modes`, menunggu review
pengguna sebelum commit/push dan publikasi. Panduan: [docs/dual-cashier-modes.md](docs/dual-cashier-modes.md).

- Input pembayaran: nama → harga asli → uang yang dibayarkan → kembalian otomatis.
- Input kembalian: nama → kembalian → uang yang dibayarkan → harga asli otomatis.
- Switch tepat di atas pilihan nama; draft valid dikonversi tanpa menukar makna nominal.
- Nama aktif: Isma, Papa, Mama, Stev / Siwa, Risna, Sidul, Aulia.
- Jika nominal valid tetapi nama kosong, Simpan membuka kartu pilihan nama.
  Pilih nama lalu konfirmasi; pemilihan nama saja tidak menyimpan transaksi.
- Abdul tetap didukung pada data arsip, editor, filter, pencarian, serta backup/restore.
- Pengujian lokal: 517 test pada 22 file lulus; lint, build Pages dan browser offline berhasil.
- Sesi kerja, analisis jam kerja, pembaruan warna/kontras, dan indikator penyimpanan belum ditambahkan.

## Status pengembangan

- Tahap 1: inisialisasi proyek selesai.
- Tahap 2: fondasi antarmuka selesai.
- Tahap 3: antarmuka kasir selesai.
- Tahap 4: business logic dan validasi transaksi selesai.
- Tahap 5: penyimpanan transaksi lokal selesai.
- Tahap 6: riwayat, pencarian, filter, edit, dan pembatalan transaksi selesai.
- Tahap 7: ringkasan harian selesai.
- Tahap 8: statistik dan grafik harian khusus masa magang selesai.
- Tahap 9: backup dan restore JSON sederhana selesai.
- Tahap 10: manifest, ikon, cache offline, dan pembaruan PWA selesai.
- Tahap 11: deployment HTTPS GitHub Pages dan pengujian pada iPhone fisik selesai.
- Penggunaan offline pada iPhone fisik berhasil, dikonfirmasi pengguna pada 25 Desember 2026.

## Sudah tersedia

- Layout mobile dengan warna utama hijau.
- Header QuickCash dan akses Pengaturan.
- Navigasi bawah: Kasir, Riwayat, dan Statistik.
- Routing menggunakan HashRouter.
- Dua mode Kasir: nama, harga asli/kembalian, uang yang dibayarkan, hasil otomatis, dan Catatan (opsional).
- Input numerik dengan format rupiah; kedua mode menghasilkan record transaksi yang sama.
- Tombol pembayaran cepat 100 rb–1 juta dan tambahan +50 rb.
- Tombol `000` di harga asli atau kembalian sesuai mode, bukan di uang yang dibayarkan.
- Mode pembayaran: Uang pas menyalin harga asli ketika ditekan. Mode kembalian: Pas mengisi nol, dengan +5/+10/+20/+50 rb.
- Delapan nama aktif dalam dua baris; nama Abdul dari transaksi lama tetap dipertahankan.
- Kartu pilihan nama saat lupa memilih, dengan Batal dan konfirmasi Simpan terpisah.
- Kembalian/harga asli dihitung sesuai mode; kekurangan pembayaran atau harga asli tidak positif ditolak untuk simpan.
- Catatan opsional tersimpan bersama transaksi, dapat dicari/diedit di Riwayat.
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
- Edit harga asli, uang yang dibayarkan, nama, dan catatan dengan perhitungan ulang kembalian.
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

- Pengaturan berisi unduhan backup JSON dan restore melalui file.
- Backup mencakup seluruh transaksi, semua status, dan semua tanggal.
- Restore menampilkan pratinjau dan memerlukan konfirmasi sebelum menulis data.
- ID baru ditambahkan; duplikat serta konflik ID dilewati dengan mempertahankan data lokal.
- Restore berjalan atomik dan meminta konfirmasi ulang bila ringkasan data berubah.
- Backup versi 1 dapat dimigrasikan tanpa menebak nama yang belum dicatat.

- Manifest standalone, favicon, ikon 192/512, maskable, dan Apple touch icon.
- Cache seluruh halaman dan aset lokal, termasuk halaman yang dimuat terpisah.
- Status siap offline serta petunjuk pemasangan Safari melalui Pengaturan.
- Pembaruan versi atas pilihan pengguna, tanpa reload otomatis pada tab lain.
- Tombol pembaruan dikunci saat input, edit, pembatalan, atau pratinjau restore belum selesai.
- Cache aplikasi dipisahkan dari IndexedDB; pembaruan tidak menghapus transaksi.

Ekspor laporan CSV/Excel belum diimplementasikan. Aplikasi sudah dipublikasikan
melalui HTTPS dan berhasil digunakan sebagai PWA pada iPhone fisik, termasuk offline.

## Teknologi

React, TypeScript, Vite, Tailwind CSS, React Router,
Lucide React, Dexie, dan IndexedDB.

PWA menggunakan API service worker dan CacheStorage bawaan browser, tanpa
dependensi tambahan. Plugin build lokal di `build/pwa.ts` menghasilkan manifest,
daftar cache lengkap, dan versi yang sama untuk aplikasi serta service worker.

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

## Deployment GitHub Pages

Alamat aplikasi: **https://stevenlie25.github.io/quickcash/**.
Publikasi berhasil melalui workflow GitHub Actions setelah merge PR #10.

```powershell
npm run build:pages
npm run preview:pages
```

Buka path `/quickcash/` pada alamat preview, biasanya
`http://localhost:4173/quickcash/`. Mode `pages` mengatur base `/quickcash/`;
`npm run dev` serta build biasa tetap menggunakan `/`.
Build Pages memeriksa semua tautan HTML, scope/start URL manifest, ikon,
dan daftar precache, serta menolak file publikasi di luar jenis aset aplikasi.

Workflow `.github/workflows/deploy.yml` menjalankan `npm ci`, seluruh test,
lint, serta build/verifikasi Pages pada PR ke main dan push main.
PR hanya menjalankan validasi. Publikasi hanya dari main setelah build berhasil,
menggunakan artifact `dist`, environment `github-pages`, dan token bawaan GitHub.
Pengujian browser `npm run test:pwa` tersedia secara lokal dan tidak dijalankan oleh workflow ini.

Panduan aktivasi, publikasi pertama, troubleshooting, dan pengujian iPhone:
[docs/deployment.md](docs/deployment.md).
Data fiktif di localhost tidak ikut dipublikasikan. iPhone dapat mulai dari
database kosong tanpa restore; backup/restore tetap tersedia untuk catatan nyata.

## PWA dan penggunaan offline

Service worker hanya aktif pada production build. `npm run dev` menampilkan mode
pengembangan dan tidak memasang cache PWA agar perubahan source tidak tertahan cache.

1. Jalankan `npm run build`, lalu `npm run preview`.
2. Buka alamat localhost yang ditampilkan terminal saat internet tersedia.
3. Tunggu pemberitahuan **QuickCash siap digunakan offline**, atau periksa status di Pengaturan.
4. Matikan jaringan melalui DevTools, muat ulang, lalu coba Kasir, Riwayat, Statistik, dan Pengaturan.
5. Simpan transaksi percobaan dan buka ulang untuk memeriksa persistensi.

Cache mencakup shell HTML, JavaScript, CSS, ikon, manifest, dan seluruh chunk halaman.
Tidak ada aset wajib dari CDN. Setelah persiapan selesai, simpan/edit/pembatalan,
pencarian, filter, statistik, serta backup/restore berjalan lokal tanpa internet.
Pembukaan pertama tetap membutuhkan jaringan. Cache yang terhapus sebagian akan
dicoba dipulihkan saat aplikasi kembali aktif/online, tanpa memuat ulang formulir.

Saat versi baru tersedia, pilih **Perbarui sekarang** atau **Nanti**. Pilihan Nanti
dapat dilanjutkan lewat Pengaturan. Pembaruan ditunda selama ada input Kasir,
formulir edit/pembatalan terbuka, proses penyimpanan, atau pratinjau restore.
Selesaikan atau reset input terlebih dahulu. Tab lain tetap berjalan dan tidak
dipaksa reload; cache versi lama dipertahankan untuk chunk yang masih dibutuhkan.
Pembersihan cache hanya menyentuh cache milik QuickCash, tidak menghapus IndexedDB.

### Pengujian browser otomatis

```powershell
npm run test:pwa
```

Memerlukan Chrome atau Edge lokal. Jika lokasi browser berbeda, isi
`QUICKCASH_BROWSER` dengan path executable. Skrip tidak mengunduh browser,
tidak menggunakan profil pribadi, dan hanya menyimpan data sintetis dalam profil
percobaan di `node_modules/.tmp/quickcash-pwa-check-*` (diabaikan Git).
Skrip membangun dua versi production memakai mode `pages` dengan base `/quickcash/`, lalu memeriksa
offline, unduhan/restore JSON, pembaruan, dan persistensi database lewat browser headless.

### Persiapan iPhone dan hosting

- Hosting harus HTTPS. Localhost di komputer dapat digunakan untuk pengujian;
  alamat HTTP jaringan lokal komputer belum memenuhi syarat service worker pada iPhone.
- Untuk GitHub Pages repository ini, gunakan `npm run build:pages` dan `npm run preview:pages`.
  Scope, start URL, ikon, dan cache mengikuti base `/quickcash/`.
- Pada hosting yang menyediakan konfigurasi header, gunakan revalidasi untuk `sw.js`,
  `index.html`, dan manifest; aset bernama hash dapat memakai cache immutable.
  GitHub Pages mengelola header hostingnya sendiri. Tidak ada file `_headers` khusus platform lain.
- Di Safari iPhone, buka alamat HTTPS, pilih **Bagikan → Tambahkan ke Layar Utama**.
  Buka aplikasi dari ikon dan pastikan status siap offline, kemudian uji mode pesawat.
- Gunakan backup/restore untuk memindahkan catatan dari localhost ke alamat hosting.
  Alamat, port, browser, atau konteks pemasangan yang berbeda dapat memiliki penyimpanan terpisah.
- Simpan backup JSON di Files secara berkala. Cache offline tidak menggantikan backup transaksi.

Ikon PNG dapat dibuat ulang secara lokal melalui `npm run icons`.

## Backup dan restore sederhana

Buka ikon Pengaturan pada header aplikasi.

### Membuat backup

1. Tekan **Unduh backup JSON**.
2. Simpan file bernama `QuickCash_Backup_YYYY-MM-DD.json` melalui browser.
3. Pastikan file benar-benar tersedia di Unduhan atau Files sebelum menghapus data website.

Backup mencakup semua transaksi yang tersimpan, termasuk pembatalan, nama legacy,
catatan, timestamp asli, dan transaksi di luar periode magang. Filter Riwayat dan
Statistik tidak membatasi isi backup. Unduhan tidak mengubah database.

### Memulihkan backup

1. Pilih file JSON melalui **Pilih file backup JSON**, maksimal 10 MB.
2. Periksa tanggal backup, jumlah data baru, duplikat, konflik, dan catatan di luar masa magang.
3. Tekan **Konfirmasi restore** untuk menambahkan transaksi baru, atau **Batal** untuk keluar.
4. Periksa hasilnya di Riwayat dan Statistik pada periode yang sesuai.

Memilih file hanya membaca dan memvalidasi isinya. Seluruh record harus valid
sebelum ada penulisan. ID, nominal, nama, catatan, status, dan timestamp dipertahankan.
Catatan di luar masa magang tetap dipulihkan meskipun tidak masuk laporan magang.

Kebijakan restore adalah **merge tanpa menimpa**:

- ID belum tersedia: ditambahkan.
- ID dan seluruh field identik: duplikat dilewati.
- ID sama tetapi isi berbeda: konflik dilewati; data perangkat dipertahankan.
- Tidak ada ID baru: tombol konfirmasi tidak aktif.
- Jika data terkait berubah setelah pratinjau, ringkasan diperbarui dan pengguna harus mengonfirmasi ulang.
- Jika penulisan gagal, seluruh penambahan dalam transaksi dibatalkan dan data lama tetap utuh.

Restore ini tidak mengembalikan isi versi lama untuk ID yang sudah ada dan tidak
menyediakan mode replace atau penghapusan database. Backup dibuat dalam format
versi 2; versi 1 yang belum memiliki nama dimigrasikan ke null (Belum dicatat).
Nama null pada data legacy tetap dipertahankan ketika diekspor kembali.
Pengaturan dan audit log belum menjadi tabel database; format menyediakan array kosong
untuk keduanya dan menolak file dengan data bagian tersebut yang belum didukung.

Data pada browser, profil, atau alamat aplikasi yang berbeda tidak tersinkron otomatis.
Gunakan backup/restore untuk memindahkan catatan, termasuk antara development dan preview.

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

## Pemeriksaan Tahap 9

- Total 410 test berhasil pada 16 file pengujian.
- 55 test validasi dan round-trip format backup.
- 16 test repository untuk ekspor lengkap, merge, konflik, rollback, dan restore bersamaan.
- 6 test pembacaan file serta pembuatan/pembersihan unduhan JSON.
- 14 test integrasi Pengaturan, pratinjau, konfirmasi, retry, dan pembaruan ringkasan.
- ESLint, TypeScript, dan production build berhasil.
- Format, appName, versi, ukuran, ID duplikat, dan setiap field transaksi divalidasi.
- Nominal serta harga asli harus konsisten; status dan timestamp juga diperiksa.
- Backup mencakup transaksi selesai, dibatalkan, dan di luar periode magang.
- Ekspor serta pratinjau tidak mengubah data lokal.
- ID lokal tidak ditimpa, termasuk transaksi yang sudah dibatalkan.
- Restore ulang file yang sama tidak menggandakan transaksi.
- Gagal tulis atau transaksi yang dibatalkan melakukan rollback seluruh penambahan.
- Perubahan data setelah pratinjau membutuhkan konfirmasi ulang sebelum penambahan berikutnya.
- Kontrol dikunci selama proses; file rusak menggugurkan pratinjau sebelumnya.
- ID, nominal, nama, catatan, status, dan waktu asli dipertahankan pada pemulihan.
- Seluruh test menggunakan data sintetis dan database percobaan; tidak memakai catatan browser pengguna.
- Tidak ada dependensi baru atau perubahan schema database.

Pengujian unduhan otomatis menggunakan Blob dan link browser yang disimulasikan.
Pada akhir Tahap 9, pengujian langsung penyimpanan file dan restore di Safari iPhone
belum dilakukan. Konfirmasi penggunaan iPhone pada Tahap 11 mencakup penggunaan
aplikasi dan offline secara umum; rincian pengujian backup/restore fisik tidak dicatat terpisah.

## Pemeriksaan Tahap 10

- Total 448 test berhasil pada 18 file pengujian (38 test baru).
- ESLint, TypeScript, production build, dan pemeriksaan whitespace Git berhasil.
- Manifest root/subpath, dimensi PNG, instalasi cache, rollback instalasi gagal,
  navigasi offline, status kesiapan, dan pemulihan cache yang hilang diuji.
- Aktivasi menunggu pengguna; timeout atau pembaruan tab lain tidak memaksa reload.
- Penguncian input Kasir, edit/pembatalan, pratinjau restore, StrictMode,
  tombol pembaruan, dan pilihan Nanti diperiksa.
- Pengujian Chrome production dengan profil terisolasi dan viewport 428 x 926 berhasil:
  pembukaan ulang offline, semua route termasuk chunk yang belum pernah dibuka,
  simpan/edit/pembatalan, unduhan JSON nyata, dan merge restore saat offline.
- Dua versi build diuji: input mengunci pembaruan, isi IndexedDB sama sebelum/sesudah
  pembaruan, tab lama mempertahankan input dan akses lazy route, versi baru dapat dimuat ulang offline.
- Tidak ada perubahan schema database, penghapusan transaksi, atau dependensi npm tambahan.
- Pada akhir Tahap 10, deployment HTTPS dan pengujian iPhone fisik belum dilakukan;
  keduanya diselesaikan pada Tahap 11.

## Pemeriksaan Tahap 11

- Branch `feature/github-pages-deployment` disiapkan dari main yang bersih.
- 448 test pada 18 file tetap lulus, lint dan TypeScript berhasil.
- Build lokal biasa tetap menggunakan root; mode Pages menggunakan `/quickcash/`.
- Build Pages dan verifikasi artifact berhasil: tautan, ikon, manifest, seluruh chunk,
  dan 12 aset precache tersedia pada path yang benar.
- Browser production mode Pages berhasil membuka ulang offline, menyimpan, mengedit,
  membatalkan, mengunduh JSON, melakukan restore, dan memperbarui dua versi tanpa mengubah data.
- Workflow menggunakan Node.js 24 serta Actions yang dipin ke commit dari contoh resmi Vite.
- PR mendapat validasi tanpa publikasi; job deployment bergantung pada build main yang berhasil.
- Hanya `dist` yang dipublikasikan. Tidak ada dependensi tambahan atau perubahan database.
- PR #10 sudah di-merge; workflow pada main berhasil menjalankan job
  Test, lint and build serta Publish GitHub Pages, dengan 448 test lulus pada 18 file.
- Aplikasi tersedia melalui HTTPS di https://stevenlie25.github.io/quickcash/.
- Pengguna mengonfirmasi penggunaan pada iPhone fisik berjalan sesuai,
  termasuk tanpa internet, pada 25 Desember 2026.
- Main sudah tersinkron dengan origin/main dan working tree bersih setelah merge Tahap 11.
