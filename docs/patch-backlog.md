# Ide untuk patch berikutnya

Dicatat pada 27 Desember 2026 dari usulan pengguna.
Status: disimpan untuk pembahasan/implementasi berikutnya. Belum diterapkan.
Catatan ini tidak berarti tema gelap sudah tersedia atau diputuskan untuk dibuat.

## 1. Penyimpanan lokal di Pengaturan

Tambahkan kartu **Penyimpanan lokal** menggunakan `navigator.storage.estimate()`:

- Perkiraan ruang terpakai, misalnya **2,4 MB**.
- Perkiraan kuota yang tersedia untuk aplikasi, mengikuti informasi browser.
- Tombol **Cek ulang**.
- Keterangan: **Termasuk database dan cache aplikasi. Angka merupakan estimasi browser.**
- Jika informasi tidak didukung: **Informasi penyimpanan belum tersedia**.
- Hindari persentase dan progress bar: kuota browser jauh lebih besar daripada data QuickCash.
- Bedakan kuota yang dilaporkan browser dari ruang kosong fisik perangkat;
  angka tersebut bukan jaminan kapasitas atau keawetan data.

## 2. Kontras kartu bagian atas Kasir

Saran utama: latar **abu kebiruan muda**, garis tepi tipis, dan angka gelap
untuk pemisahan visual yang tetap ringan.

Alternatif lebih tegas: kartu ringkasan utama **abu gelap**, teks putih,
dan nominal memakai warna aksen aplikasi dengan kontras yang memadai.

Rekomendasi pengguna untuk titik awal: **ringkasan abu gelap sebagai satu titik fokus**.
Pertahankan alternatif abu kebiruan muda untuk evaluasi visual saat pengerjaan patch.

## 3. Kontras kartu Riwayat

- Tanggal/jam memakai latar **abu muda**, seperti pita kecil pada bagian atas kartu.
- Isi transaksi tetap memakai latar utama.
- Label Harga asli, Dibayar, dan Kembalian menggunakan abu yang cukup gelap agar terbaca.
- Nominal utama dibuat lebih tebal.
- Pemisah antarbagian menggunakan garis tipis.
- Rekomendasi awal: pemisah tanggal abu muda dipadukan dengan ringkasan Kasir abu gelap.
- Jika tema gelap diterapkan, permukaan kartu sedikit lebih terang daripada latar halaman.

## Batas perubahan saat ini

Hanya menyimpan ide. Jangan menganggap fitur penyimpanan, perubahan warna,
atau tema gelap sudah diimplementasikan. Tidak ada perubahan source, database,
commit, push, atau deployment sebagai bagian pencatatan ide ini.
