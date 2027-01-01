<div align="center">

# 🏢 Arisa Lab · Virtual Lab 3D

**Laboratorium virtual untuk mata kuliah yang diampu Bu Arisa.**
Masuk ke gedung 3D, pilih divisi mata kuliah, lalu belajar bersama guru dan mahasiswa virtual.
Materi terbuka bertahap, dan praktikum dikerjakan langsung di dalam ruangannya.

[![Buka Virtual Lab](https://img.shields.io/badge/▶_Buka-Virtual_Lab-0891b2?style=for-the-badge)](https://arisa-maker.github.io/arisa-lab/)

![Situs statis](https://img.shields.io/badge/situs-statis-2f6fde)
![Three.js](https://img.shields.io/badge/Three.js-0.160-black?logo=three.js)
![Tanpa build](https://img.shields.io/badge/tanpa-build-success)
![Bahasa](https://img.shields.io/badge/bahasa-Indonesia-red)
[![Deploy](https://github.com/arisa-maker/arisa-lab/actions/workflows/pages.yml/badge.svg)](https://github.com/arisa-maker/arisa-lab/actions/workflows/pages.yml)

</div>

---

## 📑 Daftar Isi

1. [Tentang Virtual Lab](#-tentang-virtual-lab)
2. [Fitur Utama](#-fitur-utama)
3. [Cara Menggunakan](#-cara-menggunakan)
4. [Divisi & Mata Kuliah](#-divisi--mata-kuliah)
5. [Materi](#-materi)
6. [Struktur Repositori](#-struktur-repositori)
7. [Menjalankan di Komputer Sendiri](#-menjalankan-di-komputer-sendiri)
8. [Terbit ke GitHub Pages](#-terbit-ke-github-pages)
9. [Mengubah Isi Lab](#-mengubah-isi-lab)
10. [Sumber & Atribusi](#-sumber--atribusi)

---

## 🧭 Tentang Virtual Lab

Arisa Lab adalah **virtual lab berbasis web** yang dibuka langsung di browser, tanpa instalasi. Gedung lab dimodelkan seperti **kantor perusahaan IT**: pengunjung datang ke lobi, lalu berjalan di lorong menuju pintu kaca setiap **divisi**. Satu divisi adalah satu mata kuliah, dengan ruangan yang sesuai bidangnya. Mata kuliah Cloud Computing, misalnya, berada di **ruang data center** lengkap dengan rak server, storage, jaringan, dan pendingin.

Di setiap ruangan ada **guru virtual** yang menjelaskan materi dan **mahasiswa virtual** yang ikut bertanya. Pengunjung belajar materi satu per satu, menjawab kuis, lalu mempraktikkannya sendiri di ruangan yang sama.

## ✨ Fitur Utama

| Fitur | Keterangan |
|---|---|
| 🏢 **Gedung 3D** | Avatar berjalan (klik lantai, tombol panah, atau WASD) menuju pintu divisi mata kuliah |
| 🧑‍🏫 **Karakter guru & mahasiswa** | Guru menjelaskan lewat balon teks dan suara Bahasa Indonesia; mahasiswa virtual memberi kuis |
| 🔓 **Materi bertahap** | Materi berikutnya terbuka setelah kuis materi sebelumnya dijawab benar |
| 🪪 **Identitas minimal** | Materi pertama bebas; selanjutnya cukup **nama + email** atau **masuk dengan Google**, tanpa absensi |
| 🖥️ **Ruang data center** | Rak compute, storage, jaringan inti (spine), controller, dan pendingin CRAC dengan aliran udara |
| 🔌 **Rak & port nyata** | Perangkat bermerek dengan port RJ45/SFP/QSFP; kabel bisa dicabut dan dipasang saat praktikum |
| 💻 **Praktikum di laptop 3D** | Konsol cloud simulasi (IAM, VPC, EC2, S3, Auto Scaling) yang dicek otomatis langkah demi langkah |
| 🎮 **Mode game** | HUD kredit, jam shift, XP & level karier, bintang reputasi; setiap praktikum jadi **tiket kerja** dari klien (NPC) dengan langkah demi langkah dan nilai 1–3 bintang |
| 🧰 **Tiket servis harian** | Mini-game diagnosa data center dengan alat ukur interaktif (power meter fiber, termometer inframerah, multimeter PDU), kasus acak dan bisa diulang |
| 👋 **Kenalan** | Pengunjung di kelas yang sama bisa saling menyapa (P2P, tanpa server; email tidak dibagikan) |

## 🚀 Cara Menggunakan

1. Buka **<https://arisa-maker.github.io/arisa-lab/>** di browser komputer atau ponsel.
2. Di gedung, gerakkan avatar ke pintu divisi mata kuliah, lalu masuk.
3. Dengarkan guru dan baca **materi 1**. Jawab kuis dari teman sekelas untuk membuka materi berikutnya.
4. Sebelum materi ke-2, isi **nama + email** atau **masuk dengan Google** (sekali saja).
5. Untuk mata kuliah yang punya praktikum, pindah ke tab **Praktikum**, lalu buka **laptop** di dalam ruangan.
6. Progres tersimpan otomatis di browser Anda, jadi Anda bisa melanjutkan kapan saja dari perangkat yang sama.

> 💡 Aktifkan suara guru dengan tombol **🔇 Suara guru**. Bila perangkat belum punya suara Bahasa Indonesia, lab menampilkan petunjuk cara memasangnya.

Tautan langsung: [Beranda](https://arisa-maker.github.io/arisa-lab/#beranda) · [Kelas Cloud Computing](https://arisa-maker.github.io/arisa-lab/#kelas-cloud-computing) · [Praktikum Cloud Computing](https://arisa-maker.github.io/arisa-lab/#praktikum-cloud-computing) · [Kelas Dasar Pemrograman](https://arisa-maker.github.io/arisa-lab/#kelas-dasar-pemrograman) · [Kelas Struktur Data & Algoritma](https://arisa-maker.github.io/arisa-lab/#kelas-struktur-data) · [Kelas Jaringan Komputer](https://arisa-maker.github.io/arisa-lab/#kelas-jaringan-komputer) · [Kelas Kecerdasan Buatan](https://arisa-maker.github.io/arisa-lab/#kelas-kecerdasan-buatan)

## 🏬 Divisi & Mata Kuliah

| Kode | Mata Kuliah | Divisi / Ruang 3D | Materi | Praktikum | Status |
|---|---|---|:-:|:-:|---|
| CC301 | **Cloud Computing** | Data center | 10 | 8 | ✅ Dibuka |
| IF101 | **Dasar Pemrograman** | Ruang kelas | 5 | – | ✅ Dibuka |
| SD201 | **Struktur Data & Algoritma** | Lab struktur data | 10 | 9 | ✅ Dibuka |
| JK302 | **Jaringan Komputer** | Lab jaringan | 9 | 9 | ✅ Dibuka |
| AI401 | **Kecerdasan Buatan** | Lab AI | 10 | 8 | ✅ Dibuka |
| BD202 | Basis Data | – | – | – | 🔒 Segera |
| PW301 | Pemrograman Web | – | – | – | 🔒 Segera |

## 📚 Materi

Materi di bawah adalah salinan baca-saja dari isi lab, supaya bisa dilihat langsung di GitHub. Untuk belajar dengan urutan bertahap, kuis, dan praktikum, buka virtual lab-nya.

<details open>
<summary><b>☁️ CC301 · Cloud Computing</b> (berbasis AWS, ruang data center)</summary>

<br>

| No | Materi | No | Praktikum | Syarat |
|:-:|---|:-:|---|---|
| 1 | Konsep Cloud Computing | P1 | Sisi Penyedia: Menyalakan Data Center | Materi 3 |
| 2 | Ekonomi Cloud & Penagihan | P2 | Kabel & Port: Redundansi Jaringan Fisik | Materi 3 |
| 3 | Infrastruktur Global AWS | P3 | IAM: Mengamankan Akun | Materi 4 |
| 4 | Keamanan Cloud & IAM | P4 | Membangun VPC | Materi 5 |
| 5 | Jaringan: VPC & Security Group | P5 | Meluncurkan Instans EC2 Linux | Materi 6 |
| 6 | Compute: Amazon EC2 | P6 | Web Server Apache & Elastic IP | Materi 6 |
| 7 | Storage: EBS, S3, EFS | P7 | Penyimpanan: EBS & S3 | Materi 7 |
| 8 | Database di Cloud | P8 | AMI, Auto Scaling & CloudWatch | Materi 10 |
| 9 | Arsitektur Cloud yang Baik | | | |
| 10 | Auto Scaling & Monitoring | | | |

🎬 30 video dari channel YouTube [MyLectureNotes](https://www.youtube.com/@mlns-2026) terpasang di semua materi. Semuanya juga bisa dibuka kapan saja lewat tombol **Video** di kelas.

📂 [Baca materi lengkap](materi/cloud-computing/README.md) · 🏗️ [Tentang ruang data center](docs/ruang-data-center.md) · ▶ [Buka kelas](https://arisa-maker.github.io/arisa-lab/#kelas-cloud-computing)

</details>

<details>
<summary><b>💻 IF101 · Dasar Pemrograman</b> (ruang kelas)</summary>

<br>

| No | Materi |
|:-:|---|
| 1 | Apa itu Algoritma? |
| 2 | Variabel dan Tipe Data |
| 3 | Percabangan (if-else) |
| 4 | Perulangan (for & while) |
| 5 | Fungsi |

📂 [Baca materi lengkap](materi/dasar-pemrograman/README.md) · ▶ [Buka kelas](https://arisa-maker.github.io/arisa-lab/#kelas-dasar-pemrograman)

</details>

<details>
<summary><b>🌳 SD201 · Struktur Data & Algoritma</b> (lab struktur data, DSA Workbench)</summary>

<br>

| No | Materi | No | Praktikum | Syarat |
|:-:|---|:-:|---|---|
| 1 | Pengantar Struktur Data & Kompleksitas | | | |
| 2 | Array & Pencarian | P1 | Linear Search vs Binary Search | Materi 2 |
| 3 | Sorting Dasar | P2 | Sorting Dasar: Bubble, Selection, Insertion | Materi 3 |
| 4 | Sorting Efisien: Merge Sort & Quick Sort | P3 | Merge Sort & Quick Sort | Materi 4 |
| 5 | Stack | P4 | Stack: Push, Pop, dan Notasi Postfix | Materi 5 |
| 6 | Queue | P5 | Queue Linear & Circular Queue | Materi 6 |
| 7 | Linked List | P6 | Singly Linked List | Materi 7 |
| 8 | Tree & Binary Search Tree | P7 | Binary Search Tree & Traversal | Materi 8 |
| 9 | Hashing | P8 | Hash Table: Linear Probing & Chaining | Materi 9 |
| 10 | Graf | P9 | Graf: BFS, DFS, dan Dijkstra | Materi 10 |

Praktikum memakai **DSA Workbench** di laptop lab (8 alat visual langkah demi langkah, dengan contoh kode C).

📂 [Baca materi lengkap](materi/struktur-data/README.md) · ▶ [Buka kelas](https://arisa-maker.github.io/arisa-lab/#kelas-struktur-data)

</details>

<details>
<summary><b>🌐 JK302 · Jaringan Komputer</b> (lab jaringan, simulator router & switch)</summary>

<br>

| No | Materi | No | Praktikum | Syarat |
|:-:|---|:-:|---|---|
| 1 | Konsep Jaringan & Model OSI/TCP-IP | P1 | Merangkai LAN Sederhana | Materi 2 |
| 2 | Media & Kabel Jaringan | P2 | Konfigurasi Dasar Router | Materi 5 |
| 3 | Ethernet & Cara Kerja Switch | P3 | Remote Akses: Telnet & SSH | Materi 5 |
| 4 | Alamat IP & Subnetting | P4 | Routing Statis | Materi 6 |
| 5 | Dasar Cisco IOS | P5 | Routing Dinamis OSPF | Materi 6 |
| 6 | Routing Statis & Dinamis | P6 | VLAN & Trunk | Materi 7 |
| 7 | VLAN & Trunking | P7 | Inter-VLAN Routing (Router-on-a-Stick) | Materi 7 |
| 8 | Layanan Jaringan: DHCP, NAT & ACL | P8 | Layanan Jaringan: DHCP & ACL | Materi 8 |
| 9 | Jaringan Nirkabel (WiFi) | P9 | Jaringan WiFi dengan Access Point | Materi 9 |

Praktikum memakai simulator jaringan di laptop lab: rangkai kabel port ke port, lalu konfigurasi router/switch lewat CLI ala Cisco IOS dan PC lewat Command Prompt.

📂 [Baca materi lengkap](materi/jaringan-komputer/README.md) · ▶ [Buka kelas](https://arisa-maker.github.io/arisa-lab/#kelas-jaringan-komputer)

</details>

<details>
<summary><b>🤖 AI401 · Kecerdasan Buatan</b> (lab AI, AI Workbench)</summary>

<br>

| No | Materi | No | Praktikum | Syarat |
|:-:|---|:-:|---|---|
| 1 | Pengantar AI & Agen Cerdas | P1 | Pencarian Buta: BFS, DFS, UCS | Materi 2 |
| 2 | Pencarian Tanpa Informasi | P2 | Pencarian Heuristik: Greedy & A* | Materi 3 |
| 3 | Pencarian Heuristik: Greedy & A* | P3 | Minimax & Alpha-Beta Pruning | Materi 4 |
| 4 | Pencarian Adversarial: Minimax | P4 | CSP: Jadwal Pemeliharaan Gardu | Materi 5 |
| 5 | Constraint Satisfaction Problem | P5 | Sistem Pakar Diagnosis Trafo | Materi 6 |
| 6 | Logika & Sistem Pakar | P6 | Klasifikasi Gangguan Inverter (k-NN) | Materi 7 |
| 7 | Machine Learning & Klasifikasi | P7 | Regresi Prakiraan Beban Listrik | Materi 8 |
| 8 | Regresi & Prakiraan Beban | P8 | Q-learning Robot Inspeksi Gardu | Materi 10 |
| 9 | Jaringan Saraf & Diagnosis Sinyal | | | |
| 10 | Reinforcement Learning & AI untuk Energi | | | |

🎬 10 video dari channel YouTube [MyLectureNotes](https://www.youtube.com/@mlns-2026) terpasang di materi 7, 8, dan 9. Semuanya juga bisa dibuka kapan saja lewat tombol **Video** di kelas.

Praktikum memakai **AI Workbench** di laptop lab AI (7 alat interaktif). Semua algoritma berjalan di browser.

📂 [Baca materi lengkap](materi/kecerdasan-buatan/README.md) · ▶ [Buka kelas](https://arisa-maker.github.io/arisa-lab/#kelas-kecerdasan-buatan)

</details>

Daftar semua mata kuliah: [`materi/`](materi/README.md)

## 🗂️ Struktur Repositori

```text
arisa-lab/
├── index.html                 # Halaman utama virtual lab
├── css/style.css              # Gaya tampilan
├── js/                        # Kode virtual lab
│   ├── config.js              #   Pengaturan (Google Client ID, kapan identitas diminta)
│   ├── courses.js             #   ★ Data mata kuliah: materi, kuis, praktikum
│   ├── app.js                 #   Alur aplikasi & navigasi
│   ├── building.js            #   Gedung 3D (lobi, lorong, pintu divisi)
│   ├── scene.js               #   Ruang kelas biasa
│   ├── datacenter.js          #   Ruang data center (Cloud Computing)
│   ├── characters.js          #   Karakter guru & mahasiswa
│   ├── walker.js, exitdoor.js #   Avatar berjalan & pintu keluar di dalam ruangan
│   ├── gestures.js            #   Zoom & putar dengan mouse/touchpad
│   ├── hardware.js, rackview.js   # Perangkat rak & port
│   ├── game.js, gamedata.js, diag.js  # Mode game: HUD, tiket klien, hadiah, mini-game diagnosa
│   ├── netsim.js, ios.js, iosgrammar.js, netconsole.js, netlab3d.js, nethw.js  # Lab & simulator Jaringan Komputer
│   ├── aisim.js, aiconsole.js, ailab3d.js  # Lab & AI Workbench Kecerdasan Buatan
│   ├── dsasim.js, dsaconsole.js, dsalab3d.js  # Lab & DSA Workbench Struktur Data
│   ├── cloudsim.js, console.js    # Konsol cloud simulasi untuk praktikum
│   └── board.js, presence.js, voice.js
├── vendor/                    # Three.js & Trystero (sudah disertakan)
├── materi/                    # Materi per mata kuliah untuk dibaca di GitHub (otomatis)
├── docs/                      # Dokumentasi pengembangan
├── tools/build-materi.mjs     # Pembuat folder materi/ dari js/courses.js
└── .github/workflows/pages.yml    # Terbit otomatis ke GitHub Pages
```

Penjelasan tiap berkas ada di [docs/panduan-pengembangan.md](docs/panduan-pengembangan.md).

## 💻 Menjalankan di Komputer Sendiri

Tidak perlu instalasi paket. Cukup jalankan server statis apa saja dari folder repositori:

```bash
git clone https://github.com/arisa-maker/arisa-lab.git
cd arisa-lab
python3 -m http.server 8000
# buka http://localhost:8000
```

> Buka lewat server seperti di atas, bukan dengan klik ganda `index.html`, karena modul JavaScript tidak berjalan dari `file://`.

## 🌐 Terbit ke GitHub Pages

Situs terbit otomatis lewat workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml) **setiap kali ada push ke `main`**.

Langkah sekali saja untuk menyalakannya:

1. Buka **Settings → Pages** di repositori ini.
2. Pada **Build and deployment → Source**, pilih **GitHub Actions**.
3. Buka tab **Actions**, pilih **Deploy ke GitHub Pages**, lalu klik **Run workflow** (atau cukup push perubahan apa pun).
4. Setelah selesai, situs ada di **<https://arisa-maker.github.io/arisa-lab/>**.

## ✏️ Mengubah Isi Lab

- **Materi, kuis, praktikum**: ubah `js/courses.js`, lalu perbarui salinan di GitHub dengan:

  ```bash
  node tools/build-materi.mjs
  ```

- **Membuka mata kuliah baru (divisi)**: ikuti [panduan pengembangan](docs/panduan-pengembangan.md#menambah-atau-membuka-mata-kuliah-divisi).
- **Login Google**: isi `googleClientId` di `js/config.js` (tipe *Web application*, tambahkan `https://arisa-maker.github.io` ke *Authorized JavaScript origins*).
- **Kapan identitas diminta**: `askIdentityAfter` di `js/config.js` (`1` = setelah materi pertama, `0` = sebelum mulai).

## 📎 Sumber & Atribusi

- Kerangka topik Cloud Computing diadaptasi dari [Amey-Thakur/AWS-CERTIFIED-CLOUD-PRACTITIONER-CLF-C01](https://github.com/Amey-Thakur/AWS-CERTIFIED-CLOUD-PRACTITIONER-CLF-C01) (CC BY 4.0) dan ditulis ulang dalam Bahasa Indonesia. Slide AWS Academy, buku, dan kumpulan soal ujian dari repositori itu tidak disalin.
- Materi Struktur Data & Algoritma ditulis ulang dengan acuan [Algorithm-archive/Learn-Data_Structure-Algorithm-by-C](https://github.com/Algorithm-archive/Learn-Data_Structure-Algorithm-by-C), [bhimrazy/DSA-LABS](https://github.com/bhimrazy/DSA-LABS), [thoward27 Algorithms](https://thoward27.github.io/algorithms/), [IT20708276/Data_Structures_and_Algorithms](https://github.com/IT20708276/Data_Structures_and_Algorithms), lab manual DSL (Anand Gharu), dan [Rutgers CS112](https://ds.cs.rutgers.edu/). Isinya tidak disalin.
- Konsol cloud di lab adalah **simulasi untuk belajar**, bukan konsol AWS asli. Tidak ada sumber daya cloud sungguhan yang dibuat.
- Pustaka: [Three.js](https://threejs.org/) (MIT) untuk grafis 3D, [Trystero](https://github.com/dmotz/trystero) (MIT) untuk fitur kenalan P2P.
- Nama merek perangkat (Arista, Cisco, Juniper, Palo Alto, Dell, HPE, Supermicro, Vertiv) dipakai hanya sebagai contoh edukatif.

---

<div align="center">

Dibuat oleh **Arisa** untuk mahasiswa · Dikembangkan bersama Claude

</div>
