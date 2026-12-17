# LingoBuddy — Belajar Percakapan Bahasa Inggris Dasar

Aplikasi web belajar bahasa Inggris percakapan dasar bergaya **Duolingo**, dilengkapi fitur **Listening + Reading Coach** (penilaian pelafalan warna Hijau / Kuning / Merah), **Tes & Evaluasi**, **Database SQLite**, dan **Register/Login menggunakan ID Pengguna** (misal `Fareldewa34`, `farel1510`).

## Fitur Utama
- **Register & Login (ID Pengguna)** tersimpan di SQLite (`node:sqlite`, `data/lingobuddy.db`), lengkap dengan tombol lihat/sembunyikan password.
- **Peta Belajar (5 Unit, 15 Pelajaran)** dengan panduan materi, pola kalimat, XP, streak, dan nyawa.
- **Studio Listening & Baca**: audio normal & lambat (Web Speech Synthesis), sorotan kata per kata, dan penilaian membaca otomatis:
  - 🟢 **Hijau**: Benar & jelas
  - 🟡 **Kuning**: Hampir benar
  - 🔴 **Merah**: Salah / terlewat
- **Tes & Evaluasi** dengan rapor nilai A/B/C dan riwayat tes tersimpan di database.
- **Responsif & PWA** untuk HP, tablet, laptop, dan komputer.

## Menjalankan Secara Lokal
Membutuhkan **Node.js v24+** (untuk dukungan bawaan `node:sqlite`).

```bash
npm start
```
Lalu buka `http://localhost:3000`.

## Menjalankan Tes Otomatis
```bash
npm test
```

## Deploy Online (Render / Railway)
Karena menggunakan server Node.js + SQLite (`node:sqlite`), deploy ke platform yang mendukung Node.js v24+ (seperti **Render** atau **Railway**):
- **Build Command:** *(kosongkan / tidak perlu build)*
- **Start Command:** `node server.js`
- **Node Version:** `24`
- **Environment Variable (opsional):** `DB_PATH=/var/data/lingobuddy.db` (arahkan ke persistent disk/volume agar data akun tidak terhapus saat restart).
