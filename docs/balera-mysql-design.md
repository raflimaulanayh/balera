# Rancangan Class Diagram dan Relasi MySQL Balera

**Status:** rancangan backend untuk tahap berikutnya. Asumsi awalnya MySQL 8.4 dengan InnoDB dan satu backend modular. [Diagram prototipe dan endpoint yang sudah tersedia](balera-class-diagram.md).

## 1. Class diagram target

- `Auction` menyimpan data yang dipakai semua format. Aturan pemenang, harga, dan penutupan dipisah ke strategi berdasarkan `format_code` dan `rules_version`.
- `AuctionService` mengoordinasikan transaksi. Strategi menerima data lelang, tawaran, dan waktu server untuk menghasilkan keputusan.
- Dompet dan pembayaran punya modul sendiri. `PaymentGateway` memberi kontrak yang sama untuk penyedia pembayaran yang berbeda.

```mermaid
classDiagram
direction TB

class Auction {
  +id
  +sellerId
  +categoryId
  +formatCode
  +rulesVersion
  +status
  +startsAt
  +endsAt
  +publish()
  +rescheduleEnd(endsAt)
  +close()
  +cancel(reason)
}
class AuctionService {
  +publishAuction(input)
  +updateListing(id, input)
  +placeBid(id, amount, requestKey)
  +setAutoBidLimit(id, max, requestKey)
  +buyNow(id, requestKey)
  +closeAuction(id)
  +cancelAuction(id, reason)
}
class AuctionStrategy {
  <<interface>>
  +quote(context) Quote
  +evaluate(action, context) Decision
  +resolve(context) Outcome
}
class EnglishStrategy
class DutchStrategy
class SealedVickreyStrategy
class AuctionRepository {
  <<interface>>
  +getForUpdate(id) Auction
  +save(auction)
  +recordOutcome(outcome)
}
class WalletService {
  +getAvailable(walletId)
  +reserve(walletId, auctionId, amount)
  +release(walletId, auctionId)
  +capture(walletId, auctionId, amount, operationKey)
  +creditTopup(topupId, operationKey)
}
class CheckoutService {
  +createOrder(auctionId, userId)
  +startPayment(orderId, method, requestKey)
  +applyPaymentEvent(event)
}
class PaymentGateway {
  <<interface>>
  +createPayment(request)
  +verifyEvent(headers, body)
}
class AssistantService {
  +answerCatalogQuestion(question)
  +explainAutoBidLimit(position)
}
class PublicCatalogQuery {
  +search(filters, cursor)
  +getLot(auctionId)
}

AuctionStrategy <|.. EnglishStrategy
AuctionStrategy <|.. DutchStrategy
AuctionStrategy <|.. SealedVickreyStrategy
AuctionService --> AuctionRepository
AuctionService ..> AuctionStrategy
AuctionService ..> Auction
AuctionService ..> WalletService
CheckoutService ..> WalletService
CheckoutService --> PaymentGateway
AssistantService --> PublicCatalogQuery
```

Penambahan format baru memakai implementasi strategi dan konfigurasi yang sesuai. Lelang yang sudah menerima tawaran tetap memakai versi aturan yang ditetapkan saat terbit. `AssistantService` membaca katalog publik dan menjelaskan posisi batas auto-bid. Otorisasi, penahanan dana, dan eksekusi tawaran berada di layanan transaksi.

## 2. Relasi data MySQL

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : has
    ROLES ||--o{ USER_ROLES : grants
    USERS ||--o{ AUCTIONS : sells
    CATEGORIES ||--o{ AUCTIONS : categorizes
    AUCTION_FORMATS ||--o{ AUCTIONS : defines
    AUCTIONS ||--o| DUTCH_RULES : configures
    AUCTIONS ||--o{ AUCTION_IMAGES : displays
    USERS ||--o{ WATCHLIST_ITEMS : watches
    AUCTIONS ||--o{ WATCHLIST_ITEMS : bookmarked
    USERS ||--o{ BIDS : places
    AUCTIONS ||--o{ BIDS : receives
    AUCTIONS ||--o{ SEALED_SUBMISSIONS : accepts
    BIDS ||--o| SEALED_SUBMISSIONS : records
    USERS ||--o{ AUTO_BID_LIMITS : sets
    AUCTIONS ||--o{ AUTO_BID_LIMITS : accepts
    AUCTIONS ||--o| AUCTION_RESULTS : closes_with
    USERS o|--o{ AUCTION_RESULTS : wins
    BIDS o|--o| AUCTION_RESULTS : winning_bid
    AUCTION_RESULTS ||--o| CHECKOUT_ORDERS : becomes
    USERS ||--o{ WALLETS : owns
    WALLETS ||--o{ WALLET_HOLDS : reserves
    AUCTIONS ||--o{ WALLET_HOLDS : relates_to
    WALLETS ||--o{ WALLET_ENTRIES : records
    WALLETS ||--o{ WALLET_TOPUPS : funds
    CHECKOUT_ORDERS o|--o{ PAYMENT_ATTEMPTS : makes
    WALLET_TOPUPS o|--o{ PAYMENT_ATTEMPTS : tries
    PAYMENT_ATTEMPTS ||--o{ PAYMENT_EVENTS : receives
    CHECKOUT_ORDERS ||--o| PAYMENT_RECEIPTS : issues
    PAYMENT_ATTEMPTS ||--o| PAYMENT_RECEIPTS : settles
```

### Kunci dan aturan integritas

| Tabel                                       | Kunci dan constraint yang perlu dibuat                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users`, `roles`, `user_roles`              | `users.id` sebagai PK dan email yang dinormalisasi sebagai UNIQUE. `roles.code` sebagai PK. `user_roles(user_id, role_code)` sebagai PK gabungan dan dua FK. Satu akun dapat punya lebih dari satu peran.                                                                                                                                                                                                                                                                                                            |
| `categories`, `auction_formats`, `auctions` | `categories.id` dan `auction_formats.code` sebagai PK. `auctions.id` sebagai PK, dengan FK ke penjual, kategori, dan format. Harga awal, harga cadangan, dan harga beli langsung memakai kolom terpisah. Simpan `rules_version`, mata uang, dan jadwal dengan `CHECK(ends_at > starts_at)`.                                                                                                                                                                                                                          |
| `dutch_rules`, `auction_images`             | `dutch_rules.auction_id` sebagai PK sekaligus FK. Wajib tepat satu baris untuk format Dutch ketika diterbitkan. Penurunan dan interval harus positif. Harga dasar harus nonnegatif dan tidak melebihi harga awal. Foto punya FK `auction_id` dan `UNIQUE(auction_id, sort_order)`. Urutan pertama menjadi cover.                                                                                                                                                                                                     |
| `bids`                                      | `id` sebagai PK, FK ke lelang dan penawar. Simpan nominal positif, waktu server, dan sumber tawaran. Tambahkan `UNIQUE(auction_id, id, bidder_user_id)` sebagai target FK gabungan. Untuk request yang dapat diulang, gunakan `UNIQUE(auction_id, bidder_user_id, request_key)` dan kembalikan hasil sebelumnya jika payload sama.                                                                                                                                                                                   |
| `sealed_submissions`                        | PK gabungan `(auction_id, bidder_user_id)` membatasi satu pengajuan per peserta. `bid_id` unik. FK `(auction_id, bid_id, bidder_user_id)` ke `bids(auction_id, id, bidder_user_id)` memastikan tawaran berasal dari lelang dan penawar yang sama. Buat tawaran dan pengajuan dalam satu transaksi.                                                                                                                                                                                                                   |
| `auto_bid_limits`, `watchlist_items`        | PK gabungan `(auction_id, bidder_user_id)` untuk satu batas auto-bid per peserta per lelang. PK gabungan `(user_id, auction_id)` untuk daftar pantauan tanpa duplikasi. Keduanya punya FK ke pengguna dan lelang.                                                                                                                                                                                                                                                                                                    |
| `auction_results`                           | `auction_id` sebagai PK sekaligus FK, sehingga satu lelang punya paling banyak satu hasil. Baris hasil menyimpan status akhir, waktu finalisasi, `winner_user_id` dan harga akhir jika ada pemenang. FK gabungan `(auction_id, winning_bid_id, winner_user_id)` mengikat tawaran ke lelang dan pemenang yang sama. `winning_bid_id` boleh kosong untuk pembelian langsung; hasil tanpa pemenang memiliki pemenang dan harga akhir kosong. Tambahkan `UNIQUE(auction_id, winner_user_id)` sebagai target FK checkout. |
| `checkout_orders`                           | `id` sebagai PK dan `auction_id` UNIQUE. FK `(auction_id, buyer_user_id)` ke `auction_results(auction_id, winner_user_id)`. Simpan harga, mata uang, dan snapshot alamat saat checkout. Salin harga dari hasil final di dalam transaksi.                                                                                                                                                                                                                                                                             |
| `wallets`, `wallet_holds`, `wallet_entries` | `wallets` memakai `UNIQUE(user_id, currency)` serta `CHECK(balance_amount >= held_amount AND held_amount >= 0)`. Hold punya FK ke dompet dan lelang dengan `UNIQUE(wallet_id, auction_id)`. Ledger memakai FK ke dompet dan `UNIQUE(wallet_id, operation_key)`. Entri ledger bersifat append-only. Saldo tercatat dan total hold aktif diperbarui dalam transaksi yang sama dengan ledger atau hold terkait.                                                                                                         |
| `wallet_topups`, `payment_attempts`         | Top-up punya FK ke dompet. Tiap attempt memiliki salah satu antara `order_id` dan `topup_id` melalui dua FK nullable dan `CHECK((order_id IS NULL) <> (topup_id IS NULL))`. Simpan nominal, mata uang, provider, status, idempotency key, serta referensi eksternal. Gunakan `UNIQUE(provider, idempotency_key)` dan `UNIQUE(provider, provider_ref)`. Tambahkan `UNIQUE(order_id, id)` sebagai target FK struk.                                                                                                     |
| `payment_events`, `payment_receipts`        | Event yang diterima punya FK ke attempt dan `UNIQUE(provider, provider_event_id)`. Struk memakai `order_id` sebagai PK sekaligus FK, `payment_attempt_id` UNIQUE, dan FK `(order_id, payment_attempt_id)` ke `payment_attempts(order_id, id)`. Dengan begitu, struk checkout hanya menunjuk attempt untuk order yang sama. Nomor invoice juga UNIQUE.                                                                                                                                                                |

- **Konvensi data.** Gunakan `BIGINT UNSIGNED` untuk ID numerik dan tipe yang identik pada PK/FK. Gunakan `DECIMAL(19,0)` untuk nominal IDR dalam rupiah utuh dan mata uang `CHAR(3)`. Kirim ID dan nominal besar sebagai string pada API JavaScript. Simpan waktu dalam UTC dengan `DATETIME(6)`.
- **Aturan yang melibatkan beberapa tabel** ditegakkan layanan dalam transaksi. Contohnya format yang mengizinkan auto-bid, tepat satu konfigurasi Dutch saat terbit, harga dasar dibanding harga awal, kecocokan mata uang, dan penjual yang tidak boleh menawar lelangnya sendiri. FK dan UNIQUE menjaga identitas serta kardinalitas. CHECK menjaga nilai dalam baris yang sama. [MySQL 8.4 — Foreign keys](https://dev.mysql.com/doc/refman/8.4/en/create-table-foreign-keys.html) · [MySQL 8.4 — CHECK constraints](https://dev.mysql.com/doc/refman/8.4/en/create-table-check-constraints.html)
- **Riwayat.** Gunakan perilaku FK default InnoDB yang menolak penghapusan parent selama ada data transaksi terkait. Biarkan klausa aksi FK implisit, terutama untuk kolom FK yang juga dipakai oleh CHECK. Setelah ada tawaran atau pembayaran, batalkan atau arsipkan dengan alasan dan jejak audit sesuai status. Kunci harga dan durasi setelah ada tawaran. [MySQL 8.4 — Foreign keys](https://dev.mysql.com/doc/refman/8.4/en/create-table-foreign-keys.html) · [MySQL 8.4 — CHECK constraints](https://dev.mysql.com/doc/refman/8.4/en/create-table-check-constraints.html)
- **Lelang tertutup.** Proyeksi publik mengecualikan nominal tawaran tertutup selama lelang berlangsung. Urutan seri memakai waktu server lalu ID tawaran. Saat migrasi, tetapkan dengan jelas bagaimana harga cadangan memengaruhi harga dibayar. Prototipe memeriksa reserve pada tawaran teratas, lalu mengambil tawaran kedua atau harga awal jika hanya ada satu tawaran.

## 3. Transaksi yang perlu dijaga saat penggunaan naik

1. **Tawaran dan auto-bid.** Mulai transaksi, kunci baris lelang dengan `SELECT ... FOR UPDATE`, lalu baca status, jam server, dan minimum terbaru. Kunci dompet terkait dengan urutan ID yang konsisten. Validasi saldo tersedia, simpan tawaran dan perubahan hold, perbarui harga serta anti-sniping, lalu commit. Gunakan urutan lock yang sama di semua jalur yang menangani lelang dan dompet. Ulangi transaksi secara terbatas jika InnoDB memilihnya sebagai korban deadlock. [MySQL 8.4 — Locking reads](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-reads.html) · [MySQL 8.4 — Deadlock handling](https://dev.mysql.com/doc/refman/8.4/en/innodb-deadlocks-handling.html)
2. **Beli langsung dan penutupan.** Consumer penutupan dan permintaan beli mengunci baris lelang yang sama. Periksa lagi kondisi terakhir sebelum menyimpan `auction_results`. PK hasil menjaga satu keputusan akhir per lelang. Pada pembelian Dutch, harga dihitung ulang dengan waktu server selama transaksi. Kirim perubahan real-time setelah commit. Tambahkan transactional outbox ketika pengiriman event harus tetap berjalan setelah proses terhenti.
3. **Saldo dan checkout.** Simpan saldo tercatat dan total hold aktif di dompet. Cek `available = balance - held` di bawah lock. Capture checkout dengan saldo mencatat satu debit dan menutup hold secara atomik. Jika checkout dibayar penyedia eksternal, selesaikan order dan lepaskan hold tanpa mendebit dompet.
4. **Pembayaran eksternal.** Buat attempt dengan idempotency key, lalu panggil provider di luar lock MySQL. Verifikasi tanda tangan, nominal, mata uang, dan referensi pembayaran sebelum memproses callback. Gunakan transaksi dengan kunci pada order atau top-up untuk membuat struk atau kredit ledger sekali. Jika dua attempt ternyata berhasil di provider, bedakan pembayaran yang diterima dari kelebihan pembayaran dan jalankan rekonsiliasi atau refund.
5. **Indeks awal.** Indeks `auctions(status, ends_at, id)` untuk daftar berakhir dan penutupan, `auctions(seller_user_id, created_at, id)` untuk dasbor, `bids(auction_id, placed_at, id)` untuk riwayat, `bids(bidder_user_id, placed_at, id)` untuk Tawaran Saya, serta `wallet_entries(wallet_id, created_at, id)` untuk mutasi. Gunakan cursor bersama pengurutan yang stabil untuk daftar besar. Tambahkan indeks filter kategori atau format setelah mengecek query nyata dengan `EXPLAIN`.

## 4. Urutan implementasi dan skenario verifikasi

- **Tahap 1** — migrasi pengguna, peran, kategori, katalog, status lelang, strategi, dan tawaran. Pertahankan antarmuka UI melalui adaptor data. Pindahkan validasi transaksi dari browser ke server.
- **Tahap 2** — hasil final, dompet, ledger, hold, checkout, webhook, dan real-time setelah commit. Sambungkan AI ke proyeksi katalog publik di server. Riwayat chat dapat tetap tersimpan di browser pada tahap awal.
- **Uji sebelum dipakai** — dua pembeli menerima harga Dutch pada saat yang sama; dua tawaran memakai saldo dompet yang sama; satu tawaran masuk saat worker menutup lelang; dua pengajuan sealed dari pengguna yang sama; callback identik dikirim ulang; attempt dari order lain dipakai untuk membuat struk. Harapkan satu hasil, satu debit atau kredit yang sah, dan saldo konsisten.
- Dokumen ini menetapkan rancangan relasi dan constraint. Migrasi SQL dan pengujian paralel terhadap instance MySQL dilakukan saat implementasi backend.
