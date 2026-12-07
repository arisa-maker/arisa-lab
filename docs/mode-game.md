# Mode Game

Lapisan permainan di atas virtual lab agar praktikum terasa seperti game simulasi kerja di perusahaan IT. Semua progres game tersimpan di `localStorage` browser mahasiswa (kunci `vl-game`), sama seperti progres materi.

## Yang dilihat mahasiswa

| Elemen | Isi |
|---|---|
| **HUD** (di bawah judul kelas) | Level + jabatan (Magang → Legenda Data Center), bar XP, kredit (Rp), hari kerja + jam shift (1 detik = 1 menit di game, shift 08:00–17:00), bintang reputasi, tombol suara efek |
| **Kartu tiket** (pojok kiri atas layar 3D) | Setiap praktikum = satu tiket, mis. `#CC-002`: klien, objek, keluhan, status, langkah berikutnya, titik progres, timer + bintang. Bisa diciutkan (otomatis ciut di HP) |
| **Dialog klien (NPC)** | Saat membuka tiket baru, klien menyampaikan masalahnya; mahasiswa menekan **Terima tiket** |
| **Laporan tiket** | Saat semua langkah selesai: 1–3 bintang, komentar klien, upah + bonus, XP. Naik level memunculkan dialog sendiri |
| **Bintang di daftar praktikum** | Nilai bintang tiap praktikum ditampilkan di bawah judulnya |
| **Tiket servis harian** (Cloud Computing; setelah Materi 3 hanya bila `practiceNeedsMateri: true`) | Mini-game diagnosa di panel praktikum, bisa diulang tanpa batas |

## Aturan hadiah

| Kejadian | Hadiah |
|---|---|
| Kuis materi benar (pertama kali) | Rp 25.000 + 30 XP (benar di percobaan pertama), 20 XP (1x salah), 10 XP (≥2x salah) |
| Langkah praktikum selesai | +5 XP |
| Praktikum ke-n selesai | Upah Rp 150.000 + 25.000×(n−1), bonus Rp 50.000 per bintang di atas 1, XP 60 + 20×bintang |
| Bintang praktikum | 3 jika waktu ≤ jumlah langkah × 2,5 menit (minimal 4 menit), 2 jika ≤ 2× itu, selain itu 1. Timer hanya berjalan saat tab terbuka dan tiket sedang tampil |
| Tiket servis harian | Rp 100.000 + Rp 40.000 per bintang di atas 1, XP 30 + 10×bintang. Mulai 3 bintang; −1 untuk salah tandai, −1 untuk salah perbaikan, −1 jika lebih dari 3 menit. Perbaikan yang salah tetap memotong kredit |
| Progres lama (sebelum mode game) | Dihitung otomatis sekali: materi selesai Rp 25.000 + 20 XP, praktikum selesai 2 bintang |

Reputasi = rata-rata bintang semua tiket, ditampilkan sebagai 1–5 bintang.

## Mini-game diagnosa (`js/diag.js`)

Alur 4 langkah, seperti teknisi sungguhan:

1. **Ukur**: setel kenop alat ukur (ketuk alatnya), lalu ketuk setiap titik uji `TP` di gambar.
2. **Bandingkan & tandai**: angka masuk ke kartu **Skema** (kolom Normal vs Terukur). Pilih baris yang di luar batas, tekan **Tandai Rusak**.
3. **Perbaiki**: pilih satu dari empat tindakan (dengan biaya).
4. **Ukur ulang** titik itu; bila normal, laporan tiket muncul beserta pelajaran singkatnya.

| Kasus | Alat | Batas normal | Penyebab yang mungkin |
|---|---|---|---|
| `fiber` | Optical Power Meter (850/1310 nm) | 100G-SR4: −7 s/d −1 dBm, 25G-SR: −9 s/d −1 dBm | Konektor kotor (−12 s/d −16 dBm) → bersihkan; LO/tidak ada cahaya → ganti kabel patch |
| `thermal` | Termometer inframerah | Inlet 18–27 °C | Panas hanya atas/tengah → blanking panel; panas semua ketinggian → ubin lantai berlubang |
| `power` | Multimeter V~ / tang ampere A~ | 220–240 V, arus PDU ≤ 12,8 A (80% dari 16 A) | PDU-B 0 V → breaker feed B; PDU-A > 12,8 A → bagi PSU ke PDU-B |

Uji cepat dari konsol browser: `vlGame.diag.open("thermal")` (atau `"fiber"`, `"power"`).

## Menambah atau mengubah

- **Klien/cerita praktikum**: `TICKETS` di `js/gamedata.js` (urutan sama dengan `practicums` di `js/courses.js`). Mata kuliah tanpa entri memakai klien dari `POOL` dengan keluhan dari judul praktikum.
- **Jenjang level**: `LEVELS` di `js/gamedata.js`.
- **Kasus diagnosa baru**: tulis fungsi pembuat kasus di `js/diag.js` (lihat `fiberCase`), gambar adegannya di `sceneSvg`, lalu daftarkan di `MAKERS`.
- **Reset progres game** seorang mahasiswa: hapus kunci `vl-game` di localStorage browsernya.
