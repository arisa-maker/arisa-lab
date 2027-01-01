# Panduan Pengembangan

Panduan ini untuk siapa pun yang mengubah virtual lab: menambah mata kuliah (divisi), mengubah materi, atau menambah ruang 3D baru.

## Prinsip

- **Situs statis tanpa build.** Semua kode adalah HTML, CSS, dan JavaScript modul biasa. Three.js sudah disertakan di `vendor/`, jadi tidak perlu `npm install`.
- **Satu mata kuliah = satu divisi.** Gedung lab dimodelkan seperti kantor perusahaan IT: lobi dengan resepsionis, lalu lorong dengan pintu kaca ke tiap divisi. Cloud Computing adalah divisi data center, mata kuliah pemrograman menjadi area programmer, dan seterusnya.
- **Data terpisah dari tampilan.** Isi materi, kuis, dan praktikum hanya ada di `js/courses.js`. Ruang 3D hanya menggambar; ruang mana yang dipakai ditentukan kolom `room` pada data mata kuliah.

## Peta kode

| Berkas | Isi |
|---|---|
| `index.html` | Kerangka halaman, dialog identitas, panel materi |
| `css/style.css` | Gaya tampilan |
| `js/config.js` | Pengaturan: Google Client ID, kapan identitas diminta, ID aplikasi P2P |
| `js/courses.js` | **Data mata kuliah**: materi, kuis, praktikum, penjelasan rak |
| `js/app.js` | Alur aplikasi: navigasi `#beranda` / `#kelas-…` / `#praktikum-…`, materi bertahap, identitas |
| `js/building.js` | Gedung 3D: lorong dan pintu ke tiap divisi |
| `js/scene.js` | Ruang kelas 3D biasa (`room: "classroom"`) |
| `js/datacenter.js` | Ruang data center 3D (`room: "datacenter"`) |
| `js/walker.js` | Gerak avatar sendiri di dalam kelas / data center (panah atau klik lantai) |
| `js/gestures.js` | Gerakan mouse & touchpad (zoom, putar) untuk semua ruang 3D |
| `js/netlab3d.js` | Perlengkapan 3D lab jaringan (rak router/switch, meja PC) untuk `room: "netlab"` |
| `js/nethw.js` | Katalog perangkat & kabel jaringan bermerek nyata beserta gambar fisiknya (SVG) |
| `js/netsim.js` | Simulator jaringan Jaringan Komputer (kabel, IP, routing, VLAN) |
| `js/ios.js` | CLI ala Cisco IOS dan Command Prompt PC |
| `js/iosgrammar.js` | Tata bahasa perintah IOS untuk Tab (melengkapi perintah) dan ? (bantuan sesuai konteks) |
| `js/netconsole.js` | Tampilan simulator jaringan di laptop lab |
| `js/ailab3d.js` | Perlengkapan 3D lab AI (rak klaster GPU, robot inspeksi, meja praktik) untuk `room: "ailab"` |
| `js/aisim.js` | Mesin simulasi praktikum Kecerdasan Buatan (pencarian, CSP, ML, RL) |
| `js/aiconsole.js` | Tampilan AI Workbench di laptop lab AI |
| `js/dsalab3d.js` | Perlengkapan 3D lab Struktur Data (patung pohon biner, menara stack) untuk `room: "dsalab"` |
| `js/dsasim.js` | Mesin struktur data & algoritma dengan jejak langkah untuk visualisasi |
| `js/dsaconsole.js` | Tampilan DSA Workbench di laptop lab (8 alat visual + kode C) |
| `js/exitdoor.js` | Pintu keluar 3D di dalam ruangan, kembali ke lorong |
| `js/characters.js` | Karakter 3D guru dan mahasiswa (dibentuk lewat kode, tanpa file model): `HAIR_STYLES`, `OUTFITS`, `PANTS`, kacamata, ransel, animasi jalan dan kedip |
| `js/board.js` | Papan tulis di dalam ruang 3D |
| `js/hardware.js` | Perangkat rak, port, dan analisis kabel |
| `js/rackview.js` | Dialog tampilan depan rak (port bisa dicabut/pasang) |
| `js/game.js` | Mode game: HUD (kredit, jam shift, XP/level, reputasi), kartu tiket, dialog klien (NPC), laporan bintang |
| `js/gamedata.js` | Data cerita game: klien per praktikum, jenjang level, label reputasi |
| `js/diag.js` | Tiket servis harian: mini-game diagnosa dengan alat ukur (fiber, suhu, listrik) |
| `js/cloudsim.js` | Logika konsol cloud simulasi untuk praktikum |
| `js/console.js` | Tampilan konsol cloud simulasi di laptop |
| `js/presence.js` | Fitur kenalan antar pengunjung (P2P lewat Trystero, tanpa server) |
| `js/videos.js` | Video YouTube dosen: kartu video di panel materi dan dialog pemutar |
| `js/voice.js` | Suara guru (TTS Bahasa Indonesia di perangkat pengunjung) |
| `vendor/` | Pustaka pihak ketiga (Three.js, Trystero) |
| `materi/` | Salinan materi untuk dibaca di GitHub, **dibuat otomatis** |
| `tools/build-materi.mjs` | Skrip pembuat folder `materi/` |
| `.github/workflows/pages.yml` | Terbitkan situs ke GitHub Pages setiap push ke `main` |

## Menambah atau membuka mata kuliah (divisi)

1. Buka `js/courses.js`.
2. Untuk mata kuliah yang masih "segera dibuka" (Struktur Data, Basis Data, dll.), keluarkan dari daftar `comingSoon` di bagian bawah, lalu tulis objek lengkapnya. Untuk mata kuliah baru, salin objek **Dasar Pemrograman** sebagai contoh.
3. Isi kolomnya:

   | Kolom | Wajib | Keterangan |
   |---|:-:|---|
   | `id` | ✔ | Huruf kecil dan tanda hubung, dipakai di alamat `#kelas-<id>` |
   | `title`, `code` | ✔ | Nama dan kode mata kuliah |
   | `teacher`, `color`, `description` | ✔ | Pengajar, warna pintu, deskripsi singkat |
   | `room` |  | Ruang 3D: `"classroom"` (bawaan), `"datacenter"`, `"netlab"`, `"ailab"`, `"dsalab"`, atau ruang baru |
   | `modules` | ✔ | Daftar materi: `title`, `say` (diucapkan guru), `body` (HTML), `quiz` (`q`, `options`, `answer`), dan opsional `videos` (`id`, `title`, `len`) |
   | `practicums` |  | Daftar praktikum: `title`, `after` (nomor materi syarat, hanya berlaku bila `practiceNeedsMateri: true` di `js/config.js`), `intro`, `steps` |

4. Jalankan `node tools/build-materi.mjs` agar folder `materi/` ikut diperbarui.
5. Coba di lokal (lihat README), lalu commit dan push.

## Menambah video YouTube

Isi kolom `videos` pada materi yang cocok di `js/courses.js`, lalu jalankan `node tools/build-materi.mjs`:

```js
videos: [
  { id: "oKtOTCnjZNs", title: "KNN: Cara Kerja K-Nearest Neighbors dan Memilih Nilai K", len: "1:34" },
],
```

`id` adalah bagian setelah `watch?v=` pada alamat video. Nama dan alamat channel ada di `CONFIG.youtube` (`js/config.js`). Jangan menambahkan autoplay: tontonan harus dimulai oleh penonton.

## Menambah ruang 3D baru

Ruang 3D adalah modul yang mengekspor fungsi pembuat, seperti `createClassroom` di `js/scene.js` dan `createDataCenter` di `js/datacenter.js`. Untuk divisi dengan ruangan khusus (misalnya area programmer):

1. Buat berkas baru, misalnya `js/programmer.js`, dengan bentuk yang sama: menerima elemen kontainer dan mengembalikan objek API ruang (`kind`, `pause`, `resume`, `talk`, `say`, `setPeople`, dan seterusnya, ikuti `scene.js`).
2. Daftarkan di fungsi `getRoom` di `js/app.js`.
3. Isi `room: "programmer"` pada data mata kuliahnya.

## Materi bertahap dan identitas

- Materi ke-n terbuka setelah kuis materi ke-(n-1) dijawab benar.
- Identitas (nama + email atau Google) diminta setelah materi ke-`askIdentityAfter` di `js/config.js`. Nilai `1` berarti materi pertama bebas tanpa identitas.
- Tombol Google muncul bila `googleClientId` diisi. Buat Client ID tipe *Web application* di Google Cloud Console dan tambahkan `https://arisa-maker.github.io` ke *Authorized JavaScript origins*.
- Progres dan identitas hanya disimpan di browser pengunjung (localStorage). Belum ada server yang mencatat pengunjung.

## Alur kerja Git

- `main` selalu siap terbit: setiap push ke `main` langsung menerbitkan situs.
- Kerjakan perubahan besar di branch sendiri, lalu gabungkan lewat pull request.
- Jangan edit `materi/*/README.md` dengan tangan; ubah `js/courses.js` lalu jalankan skrip pembuatnya.

## Mode game

Lihat [mode-game.md](mode-game.md) untuk aturan hadiah, bintang, dan cara menambah klien atau kasus diagnosa.
