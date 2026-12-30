# Revisi Tahap 1 — dua mode input dan konfirmasi nama

Tanggal implementasi lokal: 30 Desember 2026.
Branch: `feature/dual-cashier-modes`.
Status: siap untuk review lokal; belum commit, push, merge, atau deploy.
Acuan: rancangan detail Tahap 1 yang diberikan pengguna, bukan implementasi sesi kerja.

## Perubahan

| Bagian | Perilaku |
| --- | --- |
| Switch | Input pembayaran / Input kembalian, sebelum pilihan nama |
| Input pembayaran | Nama → harga asli + 000 → dibayarkan → kembalian otomatis |
| Input kembalian | Nama → kembalian + 000 dan shortcut → dibayarkan → harga asli otomatis |
| Baris nama 1 | Isma, Papa, Mama, Stev |
| Baris nama 2 | Siwa, Risna, Sidul, Aulia |
| Pembayaran cepat | Tetap 100 rb–1 juta; +50 rb menambah berulang |
| Pas | Pada mode kembalian, mengisi kembalian 0 |
| Uang pas | Pada mode pembayaran, menyalin harga asli saat ditekan |
| Shortcut kembalian | +5 rb, +10 rb, +20 rb, +50 rb; kosong dianggap nol untuk penambahan |
| Pergantian mode | Konversi valid menjaga transaksi yang sama; jika tidak bisa, konfirmasi sebelum mengosongkan hanya nominal pasangan |
| Reset/simpan sukses | Mengosongkan draft, mempertahankan mode; refresh kembali ke mode pembayaran |

## Jika nama terlupa

Simpan memeriksa nominal dahulu. Jika nominal valid tetapi nama belum dipilih,
muncul kartu bawah **Siapa yang menyerahkan uang?**. Belum ada record ditulis.
Memilih nama hanya memilih kandidat; pengguna harus menekan **Simpan transaksi** di kartu.
Batal/Escape/backdrop sebelum simpan mempertahankan draft utama.

Kartu menutup keyboard, memakai dialog native, membatasi fokus, menonaktifkan
interaksi di belakangnya, dan memperhatikan safe-area. Fokus kembali ke tombol
pemicu tanpa scroll paksa. Saat simpan, seluruh kontrol termasuk penutupan kartu terkunci.

Gagal simpan mempertahankan mode, nominal, catatan, dan nama terkonfirmasi;
kartu tetap terbuka dengan pesan gagal dan boleh dicoba lagi. Menutup kartu setelah
kegagalan tetap mempertahankan nama yang sudah dikonfirmasi di draft utama.
Draft, kartu nama, konfirmasi pergantian mode, dan proses simpan mengunci pembaruan PWA.

## Perlindungan data

- Schema IndexedDB dan format backup JSON tidak berubah; tidak ada reset/migrasi database.
- Field tetap: transactionAmount = harga asli, amountReceived = dibayarkan, changeGiven = kembalian.
- Tidak ada field mode baru pada record. Dua mode hanya berbeda cara mengisi.
- Sidul adalah nama aktif baru. Abdul adalah nama arsip, tidak diganti/dianggap identik dengan Sidul.
- Abdul tetap dapat dibaca, dicari, difilter, dibackup, direstore, dan dipertahankan saat edit.
- Selector edit menampilkan keterangan nama lama jika record masih memakai Abdul.
- Transaksi baru memakai delapan nama aktif; repository menolak Abdul untuk pembuatan baru.
- Aplikasi baru membaca backup lama; aplikasi versi lama belum tentu mengenal Sidul pada backup baru.
- Tidak ada perubahan formula statistik, timestamp, ID, pembatalan, atau kebijakan merge restore.
- Tidak ada data browser pengguna yang dipakai atau diubah dalam pengujian otomatis.

## Hasil pengujian lokal

- 517 test pada 22 file berhasil (32 kasus tambahan dari baseline 485).
- TypeScript, ESLint, build Pages, verifikasi 12 aset cache, serta pemeriksaan diff berhasil.
- Unit test: normalisasi kedua mode, input tidak valid, batas integer, konversi dan nama arsip.
- Integrasi: urutan input/nama, modal nama, konfirmasi, cancel/Escape, fokus dan Tab,
  pencegahan duplikat, retry, pemeliharaan draft, serta pengunci PWA.
- Record Abdul dan Sidul diuji ekspor/restore seluruh field serta pencarian/filter.
- Editor mempertahankan Abdul dan createdAt saat nominal/catatan diperbarui.
- Chrome production viewport 428 × 926: konversi kedua mode, konfirmasi nama tanpa
  penulisan prematur, transaksi offline, edit/pembatalan, unduhan JSON nyata, restore,
  pembaruan dua versi, dan keutuhan IndexedDB berhasil.
- Kartu yang terbuka juga diuji mengunci tombol pembaruan versi pada browser production.
- Uji iPhone fisik revisi ini masih memerlukan review pengguna setelah publikasi.

## Review lokal Windows

```powershell
npm run dev
```

Untuk memeriksa production dan offline:

```powershell
npm run build:pages
npm run preview:pages
```

Buka alamat terminal dengan path `/quickcash/`, biasanya http://localhost:4173/quickcash/.
Jika cache preview masih lama, gunakan pembaruan PWA dari Pengaturan/pemberitahuan,
bukan menghapus data website. Jangan menjalankan test dengan menghapus database kerja.

| Review | Hasil yang diharapkan |
| --- | --- |
| Input pembayaran: harga 274 → 000; dibayarkan 300 rb | Kembalian 26.000 |
| Ganti ke Input kembalian dengan kedua nominal valid | Input kembalian 26.000, dibayarkan tetap 300.000, harga otomatis 274.000 |
| Input kembalian dari kosong: 26 → 000; dibayarkan 300 rb | Harga otomatis 274.000 |
| Kembalian sama/melebihi dibayarkan | Hasil placeholder, error saat Simpan; tidak ada record tersimpan |
| Isi harga saja, ganti mode, Batal | Mode dan draft semula tetap |
| Konfirmasi Ganti mode ketika nominal tidak bisa dikonversi | Hanya nominal pasangan kosong; nama/pembayaran/catatan tetap |
| Isi nominal valid tanpa nama; Simpan | Kartu nama muncul tanpa scroll ke atas |
| Pilih Sidul pada kartu tanpa konfirmasi | Belum ada record tersimpan |
| Konfirmasi Simpan | Satu record tersimpan; draft kosong dan mode tetap |
| Batal kartu nama | Draft tetap dan posisi/fokus kembali tanpa scroll paksa |
| Buka data lama Abdul, edit catatan/nominal saja | Nama Abdul dan waktu awal tetap |
| Backup/restore Sidul dan Abdul | Seluruh field tetap sesuai; duplikat tidak digandakan |

## Sebelum publikasi

Review ini belum mengubah versi iPhone/GitHub Pages. Setelah review disetujui,
lanjutkan commit/push, PR, pemeriksaan CI, lalu merge/deploy sesuai arahan pengguna.
Buat backup data kerja ke Files sebelum memasang versi baru pada iPhone.
Periksa keyboard saat kartu nama dibuka, fokus setelah batal, tombol 000, safe-area,
serta simpan/cari setelah aplikasi ditutup dan dibuka kembali tanpa internet.

Tidak termasuk: sesi kerja, penghitungan jam, analisis per jam, kartu ringkasan warna baru,
pita tanggal Riwayat, indikator penyimpanan, tab Catatan, dan multi-draft transaksi.

Usulan commit: `feat: add dual cashier modes and missing-person confirmation`.
