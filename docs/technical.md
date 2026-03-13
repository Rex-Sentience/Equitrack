# Dokumentasi Teknis EquiTrack (Frontend-Only Demo)

## Arsitektur
- Frontend statis berbasis HTML/CSS/JS dengan progressive enhancement.
- Modul `script.js` mengelola autentikasi, RBAC, CRUD admin, katalog, keranjang, checkout, rating/ulasan, dan profil.
- Responsif mobile-first menggunakan media queries dan optimasi motion.

## Autentikasi & Session Management
- Demo akun: `admin/Admin@123` (role `admin`), `user/User@123` (role `customer`).
- Session disimpan di `sessionStorage` dengan atribut: `username`, `role`, `token`, `csrfToken`, `loginAt`.
- Guard RBAC: halaman admin memeriksa peran dan redirect ke `login.html` bila tidak memenuhi.
- CSRF token ditanam sebagai cookie `equitrack_csrf` (`SameSite=Lax`).
- Catatan: Untuk produksi, gunakan backend untuk menyimpan sesi (httpOnly cookie) dan validasi server-side.

## Fitur Admin
- CRUD baris tabel di `admin-inventory.html`, `admin-data.html`, `admin-schedule.html` melalui tombol Edit/Hapus.
- Tambah baris baru melalui tombol `Tambah ...` di setiap halaman.
- Analitik laporan di `admin-reports.html` menggunakan canvas chart.

## Fitur Customer
- Halaman `shop.html`: katalog, pencarian, keranjang, checkout.
- Checkout menyimpan order ke `localStorage: equitrack_orders` dan diarahkan ke `profile.html`.
- Rating & ulasan disimpan di `localStorage: equitrack_reviews`.
- `profile.html` menampilkan info akun dan riwayat transaksi.

## Data Penyimpanan Lokal
- `equitrack_cart_<username>`: isi keranjang per pengguna.
- `equitrack_orders`: array order.
- `equitrack_reviews`: map produk -> array ulasan.

## Progressive Enhancement
- Tanpa JS: konten dasar tetap terlihat dari HTML statis.
- Dengan JS: fitur interaktif diaktifkan (login, RBAC, CRUD, cart, rating, profil).

## Aksesibilitas
- Kontras warna mengikuti palet hijau EquiTrack, tombol memiliki fokus jelas.
- `prefers-reduced-motion` didukung untuk mengurangi animasi.
- Struktur semantik: header, section, tabel, tombol dengan teks yang jelas.

## Cross-browser
- Menggunakan API DOM standar; kompatibilitas modern (Chrome, Edge, Firefox, Safari). Untuk IE tidak didukung.

## Kinerja Mobile
- Gambar disetel `loading="lazy"` bila relevan dan skala responsif.
- Minim DOM reflow, rendering list berbasis string sederhana.

