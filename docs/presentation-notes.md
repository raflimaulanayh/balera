# Notes Presentasi dan Live Demo Balera

- **Target 7–10 menit.** Alur utama dari sisi pembeli, lalu tutup dengan sisi penjual.
- **Urutan layar** — Beranda → Katalog dan Tanya AI → Budi dan auto-bid → Menang dan checkout → Lelang Tertutup → Sari dan dasbor penjual.
- **Kalau waktu mepet** — peragakan Tanya AI, cek batas auto-bid, checkout, dan terbitkan lelang. Jelaskan escrow, anti-sniping, dan Vickrey sambil menunjuk layar yang relevan.
- **Pegangan teknis** — [Class diagram dan relasi sistem](balera-class-diagram.md).

## 0. Persiapan sebelum tampil

- [ ] Pakai `http://localhost:5173/` untuk demo fitur terbaru. Pakai Vercel hanya jika versi dan fitur AI yang akan ditunjukkan sudah diuji di URL itu.
- [ ] Jika perlu mengulang skenario, masuk sebagai Budi → **Menu Akun → Reset demo**. Setelah itu kembali ke Beranda. Reset mengembalikan data lelang dan dompet demo di browser tersebut.
- [ ] Periksa **Nintendo Switch OLED**, **Nike Air Jordan 1**, dan **MacBook Pro** masih berstatus **Berlangsung**. Siapkan **Vespa Sprint** sebagai cadangan Lelang Naik dan **PlayStation 5 Pro** sebagai cadangan Lelang Turun.
- [ ] Coba satu pertanyaan di **Tanya AI**, pastikan ada jawaban, lalu siapkan satu foto JPG/PNG kecil dan satu alamat pengiriman fiktif. Gunakan profil browser demo bila ingin memulai dengan riwayat chat kosong.
- [ ] Siapkan tab **Koin Emas VOC 1790** untuk memperlihatkan hasil lelang tertutup tanpa menunggu waktu habis.

## 1. Pembukaan dan Beranda · 45 detik

- **Jelaskan** — “Balera, dari Balai Lelang Nusantara, adalah prototipe lelang online yang mempertemukan pembeli dan penjual lewat tiga format lelang.”
- **Aksi** — tunjukkan satu slide hero, tiga format, lalu **Aktivitas terbaru**. Cukup satu scroll pendek.
- **Jelaskan** — “Pembeli bisa mencari barang, memahami aturan, ikut lelang, dan lanjut ke pembayaran. Penjual bisa membuat dan mengelola lelangnya.”
- **Opsional** — ganti bahasa atau mode gelap sekali bila perlu menunjukkan dukungan antarmuka. Kembalikan ke bahasa Indonesia sebelum melanjutkan.

## 2. Katalog dan Tanya AI · 1–1½ menit

- **Aksi** — ketik `Nintendo` di pencarian → tunjukkan saran barang yang muncul. Buka **Lelang** untuk memperlihatkan filter format, status, kategori, dan pengurutan secara singkat.
- **Aksi** — klik **Tanya AI** di kanan bawah → kirim “Ada Nintendo Switch yang sedang berlangsung di bawah Rp10 juta?”
- **Tunjukkan** — jawaban muncul bertahap. Kalau ada hasil yang cocok, kartu berisi tautan detail, harga, dan countdown. Klik ikon **Perbesar** jika teks perlu terlihat dari jauh.
- **Jelaskan** — “Gemini membantu membaca katalog demo dan menjelaskan aturan. Balera menampilkan harga dan waktu dari data lelang. Riwayat 20 tanya-jawab terakhir tersimpan di browser ini.”
- **Cadangan** — jika hasil tidak cocok karena harga sudah bergerak, pakai “Ada Nintendo Switch yang sedang berlangsung?” Jika AI sedang gagal, lanjut lewat hasil autocomplete. Tidak perlu menunggu respons kedua.

## 3. Pembeli, Dompet dan Lelang Naik · 2 menit

- **Aksi** — masuk cepat sebagai **Budi Santoso** → buka **Nintendo Switch OLED**. Mulai dari tawaran minimum yang tampil saat itu karena simulasi bisa mengubah harga.
- **Jelaskan** — “Di Lelang Naik, peserta menaikkan penawaran. Tawaran tertinggi menang jika syarat lelang, termasuk harga cadangan bila ada, terpenuhi.”
- **Aksi** — di **Auto-bid (proxy)**, lihat harga minimum → masukkan batas sedikit di atasnya → klik **Cek batas auto-bid**. Tunjukkan selisih rupiah dan penjelasan AI.
- **Jelaskan** — “Selisih dihitung Balera. Gemini hanya menerima status batas, misalnya di atas atau di bawah minimum. Nominal batas, saldo, dan identitas pengguna tidak dikirim. Pengguna sendiri yang menentukan batas dan mengaktifkan auto-bid.”
- **Aksi** — klik **Aktifkan auto-bid** atau **Pasang tawaran**. Tunjukkan perubahan di riwayat tawaran. Jika Budi memimpin, buka **Menu Akun → Dompet & saldo** untuk melihat **Ditahan (escrow)**. Jika tersalip, tunjukkan perubahan posisi dan saldo tersedia.
- **Jelaskan** — “Saat tawaran memimpin, saldo yang dibutuhkan ditahan. Kalau tersalip, penahanan untuk lelang itu dilepas. Tawaran yang masuk sebelum lelang berakhir dalam 60 detik terakhir membuat lelang berakhir 60 detik setelah tawaran tersebut.”
- **Opsional jika diminta** — tunjukkan saldo kurang dengan **Rolex Submariner**. Dari **Isi saldo**, pilih nominal yang cukup, misalnya Rp250 juta, dan **BCA Virtual Account** → **Lanjut bayar** → **Saya sudah bayar** → cek **Riwayat transaksi**. Seluruh proses ini merupakan simulasi.

## 4. Lelang Turun, Menang dan Checkout · 1½–2 menit

- **Aksi** — masih sebagai Budi, buka **Nike Air Jordan 1**. Tunjukkan harga sekarang, jadwal penurunan, dan harga terendah. Pakai **PlayStation 5 Pro** jika Jordan sudah selesai.
- **Jelaskan** — “Di Lelang Turun, harga turun berkala sampai batas bawah. Peserta pertama yang mengonfirmasi pembelian menerima harga yang berlaku dan menang.”
- **Aksi** — klik tombol beli → klik sekali lagi untuk konfirmasi → tunjukkan status menang → **Lihat detail pembayaran**.
- **Aksi** — pilih **Saldo Balera** → isi alamat fiktif → **Bayar sekarang**. Tunjukkan status **Lunas**, nomor invoice, dan waktu bayar.
- **Jelaskan** — “Saldo demo berkurang dan escrow untuk lelang yang sudah dibayar dilepas. Virtual Account dan QRIS juga tersedia sebagai opsi simulasi checkout.”
- **Cadangan** — jika kedua barang sudah selesai, sebagai Budi buka hasil **Keris Pusaka Luk 9** untuk memperlihatkan checkout dari kemenangan bawaan data demo. Bila waktu tersisa, buka **Tawaran Saya** dan tunjukkan tab **Menang**.

## 5. Lelang Tertutup · 45 detik

- **Aksi** — buka **MacBook Pro** yang berlangsung dan tunjukkan kolom tawaran rahasia. Kirim tawaran hanya jika waktu dan saldo demo mencukupi.
- **Aksi** — buka **Koin Emas VOC 1790** yang sudah selesai. Tunjukkan peringkat tawaran dan harga yang dibayar.
- **Jelaskan** — “Tawaran peserta lain disembunyikan selama lelang berlangsung. Balera memakai aturan Vickrey. Penawar tertinggi menang jika memenuhi syarat dan membayar harga tawaran kedua. Jika hanya ada satu tawaran dan syarat lelang terpenuhi, harga awal digunakan.”

## 6. Penjual dan Pengelolaan Lelang · 1½–2 menit

- **Aksi** — keluar dari Budi → masuk cepat sebagai **Sari Collection** → **Dasbor penjual**. Tunjukkan metrik lelang aktif, total tawaran, nilai terjual, dan daftar lelang.
- **Aksi** — **Buat lelang** → pilih **Lelang Naik** → isi nama `Kamera Demo`, deskripsi, kategori, dan unggah satu foto → isi harga awal dan durasi → tinjau → **Terbitkan lelang**.
- **Tunjukkan** — barang langsung muncul sebagai lelang aktif. Buka kembali dari dasbor untuk menunjukkan akses edit.
- **Jelaskan** — “Harga dan durasi bisa diubah selama belum ada tawaran dan barang belum terjual. Setelah terkunci, penjual masih bisa memperbarui foto, nama, deskripsi, dan kategori.”
- **Opsional** — peragakan edit atau hapus pada **Kamera Demo** saja. Jika memperlihatkan bahwa aturan terkunci, buka salah satu lelang Sari yang sudah punya tawaran dan cukup tunjukkan bidang yang terkunci.

## 7. Penutup dan jawaban singkat

- **Kalimat penutup** — “Balera mendemokan satu siklus lelang lengkap, dari mencari barang dan memahami batas tawaran, sampai checkout pembeli dan pengelolaan lelang penjual.”
- **Yang berjalan di mana?** — “Gemini dipanggil lewat endpoint server. Akun demo, katalog, penawaran, dompet, dan transaksi simulasi tersimpan di browser.”
- **Apakah pembayaran sungguhan?** — “Checkout, deposit, dan escrow di demo mensimulasikan aturan serta perubahan saldo. Integrasi autentikasi, penyimpanan, pembayaran, dan real-time produksi merupakan pekerjaan lanjutan.”
- **Kenapa aturan lelang dikunci setelah ada tawaran?** — “Peserta mengambil keputusan berdasarkan aturan yang berlaku saat mereka menawar.”
- **Apa AI bisa menawar untuk saya?** — “Asisten menjelaskan hasil cek. Mesin auto-bid baru bekerja setelah pengguna mengaktifkannya, sesuai batas yang dipilih.”
- **Kalau 404 atau 500 muncul saat demo?** — “Untuk alamat yang tidak ditemukan, kembali lewat **Lihat lelang** atau **Ke beranda**. Jika halaman gagal dimuat, pilih **Coba lagi**. Kalau masih gagal, pindah ke tab cadangan.”
