# Revisi alur Kasir — 27 Desember 2026

Catatan historis untuk revisi harga-asli-dahulu. Revisi lokal terbaru menambahkan dua mode
input dan konfirmasi nama; lihat [dual-cashier-modes.md](dual-cashier-modes.md).

Perubahan ini mengikuti instruksi revisi pengguna setelah dua hari kerja.
Alur sebelumnya memakai input pembayaran dan kembalian untuk mencari harga asli.
Alur sekarang menginput harga asli dan uang yang dibayarkan untuk menghitung kembalian.
Bagian pemeriksaan tahap awal di README adalah riwayat pengembangan, bukan spesifikasi form terbaru.

## Alur sekarang

1. Pilih Yang menyerahkan uang: Papa, Mama, Isma, Aulia, Abdul, Siwa, Risna, Stev.
2. Isi Uang pembayaran (harga asli). Tombol `000` menambahkan tiga nol di akhir nilai,
   misalnya 274 menjadi 274000; tersedia juga pada harga asli di form edit Riwayat.
3. Isi Uang yang dibayarkan. Tombol 100 rb sampai 1 juta mengganti nilai;
   +50 rb menambah berulang, termasuk dari kosong.
4. Uang pas menyalin harga asli saat ditekan. Perubahan harga setelahnya tidak mengubah
   pembayaran diam-diam; kembalian dihitung ulang dari kedua nilai aktual.
5. Periksa Kembalian, atau Uang masih kurang. Input belum lengkap menghasilkan placeholder.
6. Isi Catatan (opsional), lalu Simpan transaksi. Log tetap di Riwayat.

Tidak ada input kembalian manual, numpad custom, tab Catatan, atau perubahan lebar navigasi.
Pesan wajib isi tetap muncul saat Simpan. Seluruh draft, termasuk catatan, dipertahankan
saat simpan gagal dan dikunci selama penyimpanan. Setelah berhasil, seluruh draft kosong.

## Data dan kompatibilitas

- Field dan schema IndexedDB tetap: transactionAmount = harga asli,
  amountReceived = pembayaran sebelum kembalian, changeGiven = kembalian.
- Tidak ada migrasi, reset database, pertukaran nominal lama, atau perubahan versi backup.
- Repository tetap memvalidasi record; UI memakai validator input harga/pembayaran terpisah.
- ID, waktu awal, status, nama, dan catatan lama dipertahankan. Edit tetap mempertahankan createdAt.
- Pencarian, filter nominal, ringkasan, statistik, dan backup/restore memakai makna field yang sama.
- Ekspor CSV/Excel belum tersedia pada proyek ini dan tidak ditambahkan dalam revisi.
- Catatan ditampilkan sebagai teks React, bukan HTML. Spasi kosong dinormalisasi repository menjadi null.
- Draft yang hanya berisi catatan juga mengunci pembaruan PWA; tidak ada reload mendadak.

## Review lokal di Windows

Hasil pengujian revisi: 485 test lulus pada 20 file (37 kasus baru), lint dan
build Pages/verifikasi artifact berhasil. Browser Chrome production pada viewport
428 × 926 berhasil menjalankan alur 274 → 000 → 300 rb, transaksi offline,
edit/pembatalan, backup/restore JSON, dan pembaruan dua versi dengan database tetap sama.
Pengujian memakai record sintetis dan profil terisolasi, bukan data kerja pengguna.
Pengujian keyboard revisi pada iPhone fisik masih memerlukan review pengguna.

```powershell
npm run build:pages
npm run preview:pages
```

Buka alamat terminal dengan path `/quickcash/`, biasanya http://localhost:4173/quickcash/.
Jika preview masih menampilkan versi lama dari cache, sambungkan internet,
kosongkan draft, lalu pilih Perbarui sekarang pada pemberitahuan versi baru atau Pengaturan.
Jangan menghapus data website untuk memperbarui aplikasi.

| Percobaan | Hasil yang diharapkan |
| --- | --- |
| Pilih Isma; harga 274 lalu 000; pembayaran 300 rb | Harga 274.000, pembayaran 300.000, kembalian 26.000 |
| Harga 235.000; pembayaran 200 rb lalu +50 rb | Kembalian 15.000 |
| Tekan Uang pas | Pembayaran sama dengan harga, kembalian nol |
| Ubah harga setelah Uang pas | Pembayaran tetap, hasil kembalian/kekurangan mengikuti |
| Harga 274.000; pembayaran 250.000 | Kekurangan 24.000; Simpan ditolak |
| 000 dari kosong atau nol | Tetap kosong atau nol |
| 000 berulang sampai melewati batas | Nilai terakhir tetap, pesan muncul |
| Simpan dengan/tanpa catatan | Record tersimpan, seluruh draft kosong |
| Buka detail di Riwayat, cari catatan, edit harga/pembayaran | Catatan ditemukan dan kembalian edit dihitung ulang |
| Batalkan record uji | Record tetap tersimpan, tidak masuk total penjualan selesai |
| Offline lalu reload dan simpan | Halaman dan penyimpanan tetap berfungsi |

## Sebelum mengulas revisi di iPhone

Revisi ini belum dipush, dimerge, atau dipublikasikan. Website/iPhone tetap memakai versi
yang sudah dipublikasikan sampai proses tersebut dilakukan dengan persetujuan pengguna.
Buat backup JSON catatan nyata ke Files sebelum memasang pembaruan.
Setelah publikasi, pilih pembaruan PWA dan ulangi contoh 274 → 000 → 300 rb.
Periksa secara fisik bahwa keyboard numerik tetap nyaman, fokus/kursor berada di akhir
setelah 000, tidak ada scroll horizontal, dan navigasi bawah aman dari home indicator.
Pengujian iPhone versi sebelumnya tidak membuktikan perilaku keyboard versi revisi ini.

Usulan commit: `feat: simplify cashier input and add triple-zero shortcuts`.
