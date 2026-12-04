<!-- Dibuat otomatis oleh tools/build-materi.mjs dari js/courses.js. Jangan diedit langsung. -->
# IF101 · Dasar Pemrograman

> Mengenal cara berpikir komputasional: algoritma, variabel, percabangan, perulangan, dan fungsi.

| Kode | Pengajar | Ruang 3D | Materi | Praktikum | Buka di lab |
|---|---|---|---|---|---|
| IF101 | Bu Arisa | Ruang Kelas | 5 | 0 | [▶ Kelas](https://arisa-maker.github.io/arisa-lab/#kelas-dasar-pemrograman) |

Materi di virtual lab terbuka **satu per satu**: materi berikutnya terbuka setelah kuis materi sebelumnya dijawab benar.

## Daftar isi

| No | Materi | Kuis |
|:-:|---|---|
| 1 | [Apa itu Algoritma?](#1-apa-itu-algoritma) | ✔ |
| 2 | [Variabel dan Tipe Data](#2-variabel-dan-tipe-data) | ✔ |
| 3 | [Percabangan (if-else)](#3-percabangan-if-else) | ✔ |
| 4 | [Perulangan (for & while)](#4-perulangan-for--while) | ✔ |
| 5 | [Fungsi](#5-fungsi) | ✔ |

---

## Materi

### 1. Apa itu Algoritma?

> 🧑‍🏫 **Bu Arisa:** Selamat datang di kelas Dasar Pemrograman! Kita mulai dari algoritma, yaitu langkah-langkah terurut untuk menyelesaikan masalah.

<p><b>Algoritma</b> adalah urutan langkah yang jelas, terbatas, dan logis untuk menyelesaikan suatu masalah.</p>
<p>Contoh sehari-hari: resep memasak mi instan.</p>
<ol>
<li>Rebus air hingga mendidih.</li>
<li>Masukkan mi, tunggu 3 menit.</li>
<li>Tiriskan, campur bumbu, sajikan.</li>
</ol>
<p>Ciri algoritma yang baik: <i>input</i> jelas, <i>output</i> jelas, setiap langkah tidak ambigu, dan pasti berhenti.</p>

**Kuis:** Manakah yang BUKAN ciri algoritma yang baik?

- a. Langkahnya tidak ambigu
- b. Pasti berhenti
- c. Boleh berjalan selamanya tanpa hasil
- d. Punya output yang jelas

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 2. Variabel dan Tipe Data

> 🧑‍🏫 **Bu Arisa:** Bagus! Sekarang kita belajar variabel, yaitu wadah bernama untuk menyimpan data, seperti kotak berlabel.

<p><b>Variabel</b> adalah nama yang menunjuk ke sebuah nilai di memori.</p>
<pre>nama = "Sinta"      # teks (string)
umur = 19           # bilangan bulat (integer)
ipk  = 3.75         # bilangan pecahan (float)
aktif = True        # benar/salah (boolean)</pre>
<p>Tipe data menentukan operasi apa yang bisa dilakukan. Angka bisa dijumlahkan, teks bisa digabung.</p>

**Kuis:** Nilai 3.75 termasuk tipe data apa?

- a. String
- b. Integer
- c. Float
- d. Boolean

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 3. Percabangan (if-else)

> 🧑‍🏫 **Bu Arisa:** Program perlu mengambil keputusan. Untuk itu kita pakai percabangan: jika kondisi benar lakukan ini, jika tidak lakukan itu.

<p><b>Percabangan</b> membuat program memilih jalur berdasarkan kondisi.</p>
<pre>nilai = 78
if nilai >= 70:
print("Lulus")
else:
print("Remedial")</pre>
<p>Kondisi selalu menghasilkan <code>True</code> atau <code>False</code>.</p>

**Kuis:** Jika nilai = 65, apa yang dicetak program di atas?

- a. Lulus
- b. Remedial
- c. Error
- d. Tidak ada

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 4. Perulangan (for & while)

> 🧑‍🏫 **Bu Arisa:** Daripada menulis perintah yang sama berkali-kali, kita bisa memakai perulangan.

<p><b>Perulangan</b> menjalankan blok kode berulang kali.</p>
<pre>for i in range(1, 4):
print("Pertemuan ke-", i)</pre>
<p>Hasilnya: Pertemuan ke-1, ke-2, ke-3. Gunakan <code>while</code> bila jumlah ulangan belum diketahui di awal.</p>

**Kuis:** Berapa kali print dijalankan oleh range(1, 4)?

- a. 1 kali
- b. 3 kali
- c. 4 kali
- d. 5 kali

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 5. Fungsi

> 🧑‍🏫 **Bu Arisa:** Materi terakhir: fungsi. Fungsi membungkus langkah-langkah agar bisa dipakai ulang dengan nama tertentu.

<p><b>Fungsi</b> adalah kumpulan perintah yang diberi nama dan bisa dipanggil berulang kali.</p>
<pre>def luas_persegi(sisi):
return sisi * sisi
print(luas_persegi(5))   # 25</pre>
<p>Fungsi membuat program lebih rapi, mudah dibaca, dan mudah diuji.</p>

**Kuis:** Apa hasil luas_persegi(4)?

- a. 8
- b. 12
- c. 16
- d. 44

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

---

[← Semua mata kuliah](../README.md) · [Kembali ke README utama](../../README.md)
