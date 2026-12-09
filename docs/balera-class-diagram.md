# Class Diagram Balera

- Diagram ini mengikuti model TypeScript dan relasi pada revisi Balera `2f7548b`. Angka pada garis relasi menunjukkan jumlah objek yang bisa terkait.
- **Lelang Naik, Lelang Turun, dan Lelang Tertutup** memakai tipe `Auction` yang sama. Field `type` menentukan aturan sehingga ketiganya tidak dimodelkan sebagai subclass.
- **Budi dan Sari** memakai tipe `User` yang sama dengan peran `buyer` atau `seller`.
- [Lihat class diagram target, relasi dan constraint MySQL, serta alur transaksi backend](balera-mysql-design.md).
- [Buka diagram kelas domain sebagai SVG](balera-class-diagram.svg) · [Method utama](#2-dependensi-aplikasi-dan-ai) · [Endpoint dan route](#3-endpoint-dan-route) · [Kembali ke notes presentasi](presentation-notes.md)

## 1. Model domain dan relasi

```mermaid
classDiagram
direction TB
class User {
  +string id
  +string name
  +string email
  +Role role
}
class Auction {
  +string id
  +string sellerId
  +string title
  +string description
  +Category category
  +AuctionType type
  +number startsAt
  +number endsAt
  +number startingPrice
  +number currentPrice
  +string[] images
  +number reservePrice
  +number buyNowPrice
  +number floorPrice
  +number decrement
  +number intervalSec
  +number extendedCount
  +string winnerId
}
class Bid {
  +string id
  +string auctionId
  +string userId
  +number amount
  +number at
  +boolean isProxy
}
class ProxyBid {
  +string auctionId
  +string userId
  +number max
}
class SealedResult {
  +string winnerId
  +number pricePaid
  +Bid[] ranking
}
class WalletStore {
  +Map balances
  +Map payments
  +WalletTx[] transactions
  +topUp()
  +payAuction()
}
class WalletSummary {
  +number total
  +number held
  +number available
}
class WalletTx {
  +string id
  +string userId
  +string type
  +number amount
  +string label
  +number at
}
class PaymentReceipt {
  +string auctionId
  +string userId
  +number amount
  +PaymentMethod method
  +string shippingAddress
  +number paidAt
  +string ref
}

User "1" --> "0..*" Auction : menjual
User "1" --> "0..*" Bid : mengirim
Auction "1" --> "0..*" Bid : menerima
User "1" --> "0..*" ProxyBid : menetapkan
Auction "1" --> "0..*" ProxyBid : aturan auto-bid
User "0..*" --> "0..*" Auction : memantau
Auction "1" ..> "0..1" SealedResult : hasil Vickrey
SealedResult ..> Bid : menyusun peringkat
User "1" --> "0..*" WalletTx : memiliki
User "1" --> "0..*" PaymentReceipt : membayar
Auction "1" --> "0..1" PaymentReceipt : checkout
WalletStore --> WalletTx : mencatat
WalletStore --> PaymentReceipt : menyimpan
WalletStore ..> WalletSummary : menghitung
WalletSummary ..> Bid : menghitung dana ditahan
```

### Relasi yang perlu dijelaskan

- **Penjual → Lelang → Tawaran.** Satu penjual bisa punya banyak lelang. Setiap tawaran terkait ke satu lelang dan satu penawar.
- **Auto-bid.** Satu pengguna hanya punya satu batas aktif per lelang. Menetapkan batas baru mengganti batas sebelumnya. `ProxyBid.max` adalah batas pribadi, sedangkan `Bid.amount` adalah nominal tawaran yang benar-benar tercatat.
- **Pantauan.** Satu pengguna bisa memantau banyak lelang, dan satu lelang bisa dipantau banyak pengguna. Implementasinya berupa pemetaan ID pengguna ke daftar ID lelang.
- **Hasil Vickrey.** Peringkat dan harga dibayar dihitung dari tawaran ketika lelang tertutup selesai. `SealedResult` adalah hasil perhitungan yang bisa tidak memiliki pemenang jika syarat lelang tidak terpenuhi.
- **Dompet dan escrow.** Ringkasan dana ditahan dihitung dari lelang, tawaran, dan status pembayaran. `WalletSummary` berisi hasil perhitungan dan `WalletTx` mencatat deposit serta pembayaran.
- **Pembayaran.** Satu lelang dapat memiliki satu struk checkout. Struk menghubungkan pemenang dengan lelang, nominal, metode, alamat pengiriman, waktu bayar, dan nomor invoice. Metode yang tersedia adalah saldo, VA, dan QRIS simulasi.
- **Foto dan status.** Foto tersimpan sebagai daftar gambar pada `Auction`. Waktu mulai, waktu selesai, dan kondisi terjual menentukan status yang ditampilkan.

## 2. Dependensi aplikasi dan AI

- Kelompok berikut menggambarkan modul dan representasi data. Nama method mengikuti fungsi atau handler di kode. Argument opsional, tipe kembalian, dan parameter teknis dipersingkat untuk presentasi. Tanda `+` berarti operasi yang tersedia dari modul atau store, dan `-` berarti handler internal komponen.
- Nama kelas domain merujuk ke struktur data aktual. `Turn` menyimpan pertanyaan dan balasan asisten di browser.

```mermaid
classDiagram
direction LR
class AppShell {
  navigasi dan layout
}
class AuctionSearch {
  -select(auctionId)
}
class AuctionChat {
  -send(text)
}
class AutoBidCheck {
  -explain()
}
class EnglishPanel
class SellerDashboard
class WalletModal {
  -confirmDeposit()
}
class CheckoutPage
class Turn {
  +string question
  +ChatReply reply
}
class ChatReply {
  +string answer
  +string[] auctionIds
}
class AuctionChatHandler {
  +handleAuctionChat(req, res, env)
}
class GeminiAPI
class AuthService {
  +login(email)
  +logout()
}
class SessionStore {
  +User user
  +setUser(user)
}
class AuctionService {
  +listAuctions(filters)
  +getAuction(id, userId)
  +listRecentActivity(limit)
  +placeBid(auctionId, user, amount)
  +setProxyBid(auctionId, user, max)
  +buyNow(auctionId, user)
  +submitSealedBid(auctionId, user, amount)
  +toggleWatch(auctionId, user)
  +listWatchlist(userId)
  +listMyBids(userId)
  +listSellerAuctions(userId)
  +createAuction(input, user)
  +updateAuction(id, input, user)
  +deleteAuction(id, user)
}
class AuctionRules {
  +auctionStatus(auction, now)
  +bidIncrement(price)
  +minNextBid(auction, bidCount)
  +resolveProxies(auction, leader, proxies, now)
  +dutchPrice(auction, now)
  +dutchNextDropIn(auction, now)
  +resolveSealed(auction, bids)
  +applyAntiSniping(auction, now)
  +reserveMet(auction, bidCount)
  +winnerOf(auction, bids, now)
}
class DemoDb {
  +Auction[] auctions
  +Bid[] bids
  +ProxyBid[] proxies
  +Map watchlist
  +reset()
}
class WalletStore {
  +topUp(userId, amount, source)
  +payAuction(input, title)
  +reset()
}
class WalletService {
  +getAuctionHold(userId, auctionId, now)
  +getWalletSummary(userId, now)
  +useWalletSummary(userId)
}
class Realtime {
  +emit(event)
  +subscribe(listener)
}
class Simulator {
  +startSimulator()
}

AppShell --> AuctionSearch
AppShell --> AuctionChat
AppShell ..> AuthService
AuthService ..> SessionStore
AuctionSearch ..> AuctionService
AuctionChat ..> AuctionService : katalog
AuctionChat --> Turn : riwayat
Turn --> ChatReply
AuctionChat ..> AuctionChatHandler : pertanyaan dan katalog publik
EnglishPanel --> AutoBidCheck : minimum dan batas
EnglishPanel ..> AuctionRules : minimum berikutnya
EnglishPanel ..> AuctionService : tawaran dan auto-bid
AutoBidCheck ..> AuctionChatHandler : status relatif dan bahasa
AuctionChatHandler ..> GeminiAPI : permintaan server
SellerDashboard ..> AuctionService : kelola lelang
WalletModal ..> WalletStore : deposit dan riwayat
WalletModal ..> WalletService : ringkasan saldo
CheckoutPage ..> WalletStore : bayar dan simpan struk
CheckoutPage ..> AuctionService : detail lelang yang dimenangkan
AuctionService ..> DemoDb : baca dan perbarui
AuctionService ..> AuctionRules : aturan
AuctionService ..> WalletService : cek saldo melalui ringkasan
AuctionService ..> Realtime : menerbitkan event
WalletService ..> WalletStore : baca saldo dan struk
WalletService ..> DemoDb : hitung saldo ditahan
Simulator ..> AuctionService : simulasi penawar
AppShell ..> Realtime : pembaruan dan notifikasi
```

### Cara menjelaskan aliran sistem

1. **Browser** — React menampilkan halaman pembeli dan penjual. Query membaca modul layanan, dan penyimpanan lokal memuat sesi demo, data lelang, dompet, serta riwayat AI. Tema, bahasa, galeri, halaman 404, dan halaman error berada di lapisan UI.
2. **Aturan lelang** — `auctionService` memakai `auction-rules` untuk memilih perilaku berdasarkan format. Perubahan tawaran, perpanjangan waktu, status tersalip, dan penjualan bisa memicu event lokal; simulator mengisi aktivitas bot di browser yang sama.
3. **Dompet dan checkout** — layanan menghitung saldo tersedia setelah dana ditahan. Checkout mengambil lelang yang dimenangkan dan menyimpan `PaymentReceipt` di browser. VA, QRIS, saldo, dan alamat dalam alur ini adalah data demo.
4. **AI** — `POST /api/auction-chat` melayani chat katalog dan cek batas auto-bid. Chat mengirim snapshot lelang aktif yang publik. Cek auto-bid mengirim bahasa dan posisi batas terhadap minimum. Nominal batas, saldo, dan identitas tetap di browser.
5. **Batas sistem saat ini** — Gemini adalah integrasi eksternal yang sudah dipanggil endpoint server. Model ini belum menggambarkan tabel Laravel, WebSocket lintas pengguna, autentikasi produksi, maupun payment gateway aktif.

## 3. Endpoint dan route

### Endpoint HTTP yang tersedia

| Arah                   | Method dan path                                                                        | Fungsi                                                                                                                                                     |
| ---------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Browser → Balera       | `POST /api/auction-chat`                                                               | Chat katalog. Menerima `language`, `history`, `question`, dan snapshot `auctions` aktif. Mengembalikan `answer` dan `auctionIds` untuk kartu rekomendasi.  |
| Browser → Balera       | `POST /api/auction-chat` dengan `kind: "auto-bid-check"`                               | Cek batas auto-bid. Menerima `language` dan `position` dengan nilai `below`, `equal`, atau `above`. Mengembalikan `answer` dan daftar `auctionIds` kosong. |
| Server Balera → Gemini | `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` | Menghasilkan jawaban. Model dan kunci API dikonfigurasi di server Balera.                                                                                  |

- Kedua mode AI menggunakan **satu endpoint Balera**. Login, pemuatan katalog, tawaran, CRUD penjual, dan checkout demo dijalankan melalui fungsi TypeScript di browser.

### Route halaman

| Route                   | Tampilan utama                                                 |
| ----------------------- | -------------------------------------------------------------- |
| `/`                     | Beranda dan aktivitas terbaru                                  |
| `/auctions`             | Katalog, pencarian, filter, dan pengurutan                     |
| `/auctions/:auctionId`  | Detail barang, riwayat tawaran, dan panel sesuai format lelang |
| `/login`                | Login dan pemilihan akun demo                                  |
| `/me/bids`              | Tawaran Saya                                                   |
| `/me/watchlist`         | Daftar lelang yang dipantau                                    |
| `/payment/:auctionId`   | Checkout untuk pemenang dan struk pembayaran                   |
| `/sell`                 | Dasbor penjual                                                 |
| `/sell/new`             | Wizard pembuatan lelang                                        |
| `/sell/:auctionId/edit` | Form edit lelang milik penjual                                 |

## Rujukan kode

- Model domain: `src/types.ts`, `src/mocks/seed.ts`, `src/lib/auction-rules.ts`.
- Sesi, layanan lelang, dompet: `src/services/authService.ts`, `src/services/auctionService.ts`, `src/services/walletService.ts`.
- Data dan event demo: `src/mocks/db.ts`, `src/mocks/simulator.ts`, `src/lib/realtime.ts`.
- Asisten dan cek batas: `src/components/AuctionChat.tsx`, `src/features/auctions/AutoBidCheck.tsx`, `src/lib/auction-chat.ts`, `api/auction-chat.ts`.
