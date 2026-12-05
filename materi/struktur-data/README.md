<!-- Dibuat otomatis oleh tools/build-materi.mjs dari js/courses.js. Jangan diedit langsung. -->
# SD201 · Struktur Data & Algoritma

> Array, pencarian, pengurutan, stack, queue, linked list, pohon, hashing, dan graf. Setiap algoritma bisa dilihat berjalan langkah demi langkah di DSA Workbench, lengkap dengan kode C-nya.

| Kode | Pengajar | Ruang 3D | Materi | Praktikum | Buka di lab |
|---|---|---|---|---|---|
| SD201 | Bu Arisa | Lab Struktur Data | 10 | 9 | [▶ Kelas](https://arisa-maker.github.io/arisa-lab/#kelas-struktur-data) · [▶ Praktikum](https://arisa-maker.github.io/arisa-lab/#praktikum-struktur-data) |

Materi di virtual lab terbuka **satu per satu**: materi berikutnya terbuka setelah kuis materi sebelumnya dijawab benar. Setiap praktikum terbuka setelah materi yang menjadi syaratnya selesai.

## Daftar isi

| No | Materi | Kuis |
|:-:|---|---|
| 1 | [Pengantar Struktur Data & Kompleksitas](#1-pengantar-struktur-data--kompleksitas) | ✔ |
| 2 | [Array & Pencarian](#2-array--pencarian) | ✔ |
| 3 | [Sorting Dasar](#3-sorting-dasar) | ✔ |
| 4 | [Sorting Efisien: Merge Sort & Quick Sort](#4-sorting-efisien-merge-sort--quick-sort) | ✔ |
| 5 | [Stack](#5-stack) | ✔ |
| 6 | [Queue](#6-queue) | ✔ |
| 7 | [Linked List](#7-linked-list) | ✔ |
| 8 | [Tree & Binary Search Tree](#8-tree--binary-search-tree) | ✔ |
| 9 | [Hashing](#9-hashing) | ✔ |
| 10 | [Graf](#10-graf) | ✔ |

| No | Praktikum | Syarat | Langkah |
|:-:|---|---|:-:|
| P1 | [Linear Search vs Binary Search](#p1-linear-search-vs-binary-search) | Materi 2 | 4 |
| P2 | [Sorting Dasar: Bubble, Selection, Insertion](#p2-sorting-dasar-bubble-selection-insertion) | Materi 3 | 4 |
| P3 | [Merge Sort & Quick Sort](#p3-merge-sort--quick-sort) | Materi 4 | 4 |
| P4 | [Stack: Push, Pop, dan Notasi Postfix](#p4-stack-push-pop-dan-notasi-postfix) | Materi 5 | 4 |
| P5 | [Queue Linear & Circular Queue](#p5-queue-linear--circular-queue) | Materi 6 | 4 |
| P6 | [Singly Linked List](#p6-singly-linked-list) | Materi 7 | 4 |
| P7 | [Binary Search Tree & Traversal](#p7-binary-search-tree--traversal) | Materi 8 | 5 |
| P8 | [Hash Table: Linear Probing & Chaining](#p8-hash-table-linear-probing--chaining) | Materi 9 | 4 |
| P9 | [Graf: BFS, DFS, dan Dijkstra](#p9-graf-bfs-dfs-dan-dijkstra) | Materi 10 | 4 |

---

## Materi

### 1. Pengantar Struktur Data & Kompleksitas

> 🧑‍🏫 **Bu Arisa:** Selamat datang di Struktur Data dan Algoritma. Kita mulai dari pertanyaan penting: seberapa cepat sebuah algoritma, dan bagaimana mengukurnya.

<p><b>Struktur data</b> adalah cara menyimpan dan mengatur data di memori supaya mudah dipakai. <b>Algoritma</b> adalah langkah-langkah yang jelas untuk menyelesaikan masalah.</p>
<p>Kecepatan algoritma diukur dengan <b>notasi Big-O</b>: bagaimana jumlah langkah bertambah saat ukuran data <i>n</i> bertambah.</p>
<ul>
<li><b>O(1)</b>: konstan, misalnya mengambil a[5].</li>
<li><b>O(log n)</b>: binary search. Data 1.000 cukup sekitar 10 langkah.</li>
<li><b>O(n)</b>: memeriksa semua data satu per satu.</li>
<li><b>O(n log n)</b>: merge sort, quick sort.</li>
<li><b>O(n²)</b>: dua perulangan bersarang, misalnya bubble sort.</li>
</ul>
<p><b>Rekursi</b> adalah fungsi yang memanggil dirinya sendiri dengan masalah yang lebih kecil, sampai bertemu <b>kasus dasar</b>. Contoh: faktorial n! = n × (n−1)!, dengan 0! = 1, dan Menara Hanoi.</p>

**Kuis:** Algoritma dengan dua perulangan bersarang yang masing-masing berjalan n kali umumnya berkompleksitas…

- a. O(1)
- b. O(log n)
- c. O(n)
- d. O(n²)

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 2. Array & Pencarian

> 🧑‍🏫 **Bu Arisa:** Array adalah struktur data paling dasar. Kita belajar mencari data di dalamnya dengan linear search dan binary search.

<p><b>Array</b> menyimpan elemen bertipe sama di memori yang berurutan, sehingga a[i] bisa diakses langsung dalam O(1). Kekurangannya, ukurannya tetap dan menyisipkan di tengah harus menggeser elemen lain.</p>
<ul>
<li><b>Linear search</b>: periksa a[0], a[1], … sampai ketemu. Tidak perlu data terurut. Kompleksitas O(n).</li>
<li><b>Binary search</b>: data <b>harus terurut</b>. Bandingkan dengan elemen tengah; bila lebih kecil cari di kiri, bila lebih besar cari di kanan. Setiap langkah membuang separuh data, sehingga O(log n).</li>
</ul>
<p>Contoh: mencari NIM di daftar 16 mahasiswa. Linear search bisa butuh 16 perbandingan, binary search paling banyak 5.</p>

**Kuis:** Syarat utama agar binary search bisa dipakai adalah…

- a. Data harus terurut
- b. Data harus berjumlah genap
- c. Data harus berupa huruf
- d. Data harus disimpan di linked list

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 3. Sorting Dasar

> 🧑‍🏫 **Bu Arisa:** Mengurutkan data adalah pekerjaan yang sangat sering dilakukan komputer. Kita mulai dari tiga algoritma sederhana.

<ul>
<li><b>Bubble sort</b>: bandingkan dua elemen bersebelahan dan tukar bila urutannya salah. Elemen terbesar "menggelembung" ke kanan di setiap putaran.</li>
<li><b>Selection sort</b>: cari elemen terkecil di bagian yang belum terurut, lalu tukar ke depan. Jumlah pertukarannya paling banyak n−1.</li>
<li><b>Insertion sort</b>: ambil elemen berikutnya dan sisipkan ke posisi yang tepat di bagian kiri yang sudah terurut, seperti menyusun kartu di tangan.</li>
</ul>
<p>Ketiganya berkompleksitas <b>O(n²)</b>. Insertion sort sangat cepat (mendekati O(n)) bila data sudah hampir terurut.</p>
<p>Sebuah algoritma disebut <b>stabil</b> bila data bernilai sama tetap mempertahankan urutan aslinya. Bubble dan insertion sort stabil, selection sort tidak.</p>

**Kuis:** Algoritma mana yang bekerja seperti menyusun kartu di tangan satu per satu?

- a. Bubble sort
- b. Selection sort
- c. Insertion sort
- d. Binary search

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 4. Sorting Efisien: Merge Sort & Quick Sort

> 🧑‍🏫 **Bu Arisa:** Untuk data besar, kita butuh sorting yang lebih cepat. Kuncinya adalah divide and conquer.

<p><b>Divide and conquer</b>: pecah masalah menjadi bagian lebih kecil, selesaikan masing-masing (biasanya dengan rekursi), lalu gabungkan hasilnya.</p>
<ul>
<li><b>Merge sort</b>: bagi array dua sampai tiap bagian berisi 1 elemen, lalu <b>gabungkan</b> dua bagian terurut menjadi satu. Selalu O(n log n), stabil, tetapi butuh memori tambahan.</li>
<li><b>Quick sort</b>: pilih <b>pivot</b>, pindahkan elemen yang lebih kecil ke kiri dan yang lebih besar ke kanan (<i>partition</i>), lalu urutkan kedua sisi. Rata-rata O(n log n), tetapi O(n²) bila pivot selalu buruk, misalnya data sudah terurut dan pivot elemen terakhir.</li>
<li><b>Heap sort</b> memakai struktur heap, juga O(n log n).</li>
</ul>
<p>Untuk n = 1.000, n² = 1.000.000 sedangkan n log n ≈ 10.000.</p>

**Kuis:** Langkah utama quick sort yang memisahkan elemen kecil dan besar terhadap pivot disebut…

- a. Merge
- b. Partition
- c. Hashing
- d. Traversal

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 5. Stack

> 🧑‍🏫 **Bu Arisa:** Stack bekerja seperti tumpukan piring: yang terakhir diletakkan, pertama diambil.

<p><b>Stack</b> adalah struktur <b>LIFO</b> (<i>Last In First Out</i>). Operasinya:</p>
<ul>
<li><b>push(x)</b>: taruh x di atas (top).</li>
<li><b>pop()</b>: ambil elemen teratas.</li>
<li><b>peek()</b>: lihat elemen teratas tanpa mengambil.</li>
</ul>
<p>Dengan array, stack penuh bila <code>top == MAX−1</code> (<b>overflow</b>) dan kosong bila <code>top == −1</code> (<b>underflow</b>). Stack juga bisa dibuat dengan linked list sehingga ukurannya tidak terbatas.</p>
<p>Kegunaan: tombol <b>Undo/Redo</b>, riwayat <b>Back</b> di browser, pemanggilan fungsi (<i>call stack</i>) termasuk rekursi, pengecekan kurung seimbang, dan mengubah ekspresi <b>infix</b> (3+4)*2 menjadi <b>postfix</b> 3 4 + 2 * yang mudah dihitung komputer.</p>

**Kuis:** Setelah push(1), push(2), push(3), lalu pop(), elemen di top adalah…

- a. 1
- b. 2
- c. 3
- d. Stack kosong

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 6. Queue

> 🧑‍🏫 **Bu Arisa:** Queue adalah antrian: yang datang pertama dilayani pertama.

<p><b>Queue</b> adalah struktur <b>FIFO</b> (<i>First In First Out</i>). Elemen masuk di belakang (<b>rear</b>) dengan <b>enqueue</b> dan keluar dari depan (<b>front</b>) dengan <b>dequeue</b>.</p>
<ul>
<li><b>Queue linear</b> berbasis array: setelah rear mencapai ujung array, queue dianggap penuh walaupun slot depan sudah kosong (<b>penuh semu</b>).</li>
<li><b>Circular queue</b>: indeks berputar dengan <code>rear = (rear + 1) % MAX</code>, sehingga slot depan bisa dipakai ulang.</li>
<li><b>Deque</b>: bisa masuk/keluar di kedua ujung. <b>Priority queue</b>: yang keluar dulu adalah prioritas tertinggi, biasanya dibuat dengan heap.</li>
</ul>
<p>Kegunaan: antrian loket dan call center, antrian cetak printer, penjadwalan proses di sistem operasi, buffer jaringan, dan BFS pada graf.</p>

**Kuis:** Pada circular queue berkapasitas 5, bila rear = 4 lalu enqueue berhasil, rear menjadi…

- a. 5
- b. 0
- c. 4
- d. −1

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 7. Linked List

> 🧑‍🏫 **Bu Arisa:** Linked list menyimpan data di node yang tersebar di memori dan saling terhubung lewat pointer.

<p>Setiap <b>node</b> berisi <b>data</b> dan <b>pointer next</b> ke node berikutnya. Node pertama ditunjuk oleh <b>head</b>; node terakhir menunjuk <code>NULL</code>.</p>
<ul>
<li><b>Singly linked list</b>: satu arah (next).</li>
<li><b>Doubly linked list</b>: punya next dan prev, bisa ditelusuri dua arah.</li>
<li><b>Circular linked list</b>: node terakhir menunjuk kembali ke head.</li>
</ul>
<p><b>Kelebihan</b> dibanding array: ukuran dinamis (malloc/free) dan sisip/hapus cukup mengubah pointer, O(1) bila posisinya sudah diketahui. <b>Kekurangan</b>: tidak bisa akses langsung a[i]; mencari elemen ke-i harus menelusuri dari head, O(n), dan butuh memori tambahan untuk pointer.</p>

**Kuis:** Pada singly linked list, node terakhir ditandai dengan…

- a. next = NULL
- b. next = head
- c. data = 0
- d. prev = NULL

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 8. Tree & Binary Search Tree

> 🧑‍🏫 **Bu Arisa:** Tree adalah struktur bercabang seperti silsilah keluarga atau folder di komputer. Lihat patung pohon di sebelah kanan kelas.

<p><b>Tree</b> terdiri dari node dengan satu <b>root</b>, dan setiap node punya <b>anak</b>. Node tanpa anak disebut <b>daun</b>. <b>Binary tree</b>: setiap node maksimal dua anak (kiri dan kanan).</p>
<p><b>Binary Search Tree (BST)</b>: semua kunci di subpohon kiri lebih kecil dari node, semua di kanan lebih besar. Pencarian, sisip, dan hapus rata-rata O(log n), tetapi O(n) bila pohon berat sebelah. AVL dan red-black tree menjaga pohon tetap seimbang.</p>
<ul>
<li><b>Inorder</b> (kiri, akar, kanan) menghasilkan kunci terurut.</li>
<li><b>Preorder</b> (akar, kiri, kanan) dipakai untuk menyalin pohon.</li>
<li><b>Postorder</b> (kiri, kanan, akar) dipakai untuk menghapus pohon dan menghitung <b>expression tree</b>.</li>
</ul>
<p>Menghapus node dengan dua anak: ganti nilainya dengan <b>successor inorder</b> (nilai terkecil di subpohon kanan). <b>Heap</b> adalah binary tree lengkap dengan induk selalu ≥ anaknya (max-heap), dasar priority queue dan heap sort.</p>

**Kuis:** Di BST, nilai terkecil selalu berada di…

- a. Node paling kiri
- b. Root
- c. Node paling kanan
- d. Daun mana saja

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 9. Hashing

> 🧑‍🏫 **Bu Arisa:** Bagaimana mesin pencari dan database menemukan data hampir seketika? Salah satu kuncinya adalah hashing.

<p><b>Hash table</b> menyimpan data di slot yang ditentukan oleh <b>fungsi hash</b>. Contoh metode pembagian: <code>h(k) = k mod m</code>, dengan m sebaiknya bilangan prima.</p>
<p>Bila dua kunci menghasilkan slot yang sama, terjadi <b>collision</b>. Cara mengatasinya:</p>
<ul>
<li><b>Chaining</b>: setiap slot berisi linked list; kunci yang bentrok ditambahkan ke rantai.</li>
<li><b>Open addressing</b>: cari slot kosong lain. <b>Linear probing</b> mencoba h, h+1, h+2, …; <b>quadratic probing</b> h+1², h+2², …; <b>double hashing</b> memakai fungsi hash kedua.</li>
</ul>
<p>Rata-rata pencarian O(1). <b>Load factor</b> α = jumlah data / ukuran tabel; bila terlalu tinggi, collision makin sering dan tabel perlu diperbesar (<i>rehashing</i>).</p>

**Kuis:** Dengan h(k) = k mod 10, kunci 25 dan 35 akan…

- a. Masuk slot berbeda
- b. Bentrok di slot 5
- c. Bentrok di slot 2
- d. Ditolak

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 10. Graf

> 🧑‍🏫 **Bu Arisa:** Materi terakhir: graf. Peta jalan, jaringan komputer, dan media sosial semuanya bisa dimodelkan sebagai graf.

<p><b>Graf</b> G = (V, E) terdiri dari <b>simpul</b> (vertex) dan <b>sisi</b> (edge). Graf bisa <b>berarah</b> atau tidak, dan <b>berbobot</b> (misalnya jarak) atau tidak.</p>
<p>Representasi: <b>matriks ketetanggaan</b> (array 2D, cocok untuk graf padat) dan <b>daftar ketetanggaan</b> (array of linked list, hemat untuk graf jarang).</p>
<ul>
<li><b>BFS</b> (Breadth-First Search) memakai <b>queue</b>, mengunjungi lapis demi lapis. Menemukan rute dengan jumlah sisi paling sedikit.</li>
<li><b>DFS</b> (Depth-First Search) memakai <b>stack</b> atau rekursi, menyusuri sedalam mungkin. Dipakai untuk mendeteksi siklus dan <i>topological sort</i>.</li>
<li><b>Dijkstra</b> mencari rute terpendek pada graf berbobot non-negatif: selalu ambil simpul dengan jarak sementara terkecil, lalu perbarui jarak tetangganya.</li>
<li><b>Minimum spanning tree</b> (Prim, Kruskal) menghubungkan semua simpul dengan total bobot minimum.</li>
</ul>

**Kuis:** Struktur data pembantu yang dipakai BFS adalah…

- a. Stack
- b. Queue
- c. Hash table
- d. Heap

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

---

## Praktikum

Praktikum dikerjakan di virtual lab lewat laptop di ruang 3D yang membuka konsol cloud simulasi. Setiap langkah dicek otomatis. Ini simulasi untuk belajar; tidak ada sumber daya cloud sungguhan yang dibuat.

### P1. Linear Search vs Binary Search

*Terbuka setelah materi 2 selesai.*

Daftar berisi 16 NIM yang sudah terurut. Jalankan kedua algoritma dan perhatikan jumlah perbandingannya.

1. Isi NIM <code>226</code>, lalu tekan <b>▶ Linear Search</b>. Hitung berapa sel yang diperiksa satu per satu dari indeks 0
2. Dengan NIM yang sama, tekan <b>▶ Binary Search</b>. Perhatikan <code>low</code>, <code>high</code>, dan <code>mid</code>: setiap langkah membuang separuh data<br><small>💡 mid = (low + high) / 2. Bila a[mid] lebih kecil dari yang dicari, cari di kanan (low = mid + 1); bila lebih besar, cari di kiri (high = mid − 1).</small>
3. Cari NIM yang <b>tidak ada</b>, misalnya <code>180</code>, dengan binary search. Lihat kapan pencarian berhenti (low &gt; high)
4. Jawab pertanyaan kesimpulan di bawah alat

### P2. Sorting Dasar: Bubble, Selection, Insertion

*Terbuka setelah materi 3 selesai.*

Gunakan n = 16 dan data yang sama untuk ketiga algoritma, supaya perbandingannya adil.

1. Pastikan jumlah data <b>n = 16</b>, lalu jalankan <b>▶ Bubble Sort</b>. Perhatikan elemen terbesar "menggelembung" ke kanan di setiap putaran
2. Pada data yang sama jalankan <b>▶ Selection Sort</b>. Jumlah pertukarannya jauh lebih sedikit, karena setiap putaran hanya menukar minimum ke depan
3. Jalankan <b>▶ Insertion Sort</b> pada data yang sama, lalu bandingkan ketiganya di tabel <b>Perbandingan kinerja</b>
4. Jawab pertanyaan kesimpulan pertama (insertion sort)

### P3. Merge Sort & Quick Sort

*Terbuka setelah materi 4 selesai.*

Pakai n = 32 supaya perbedaan O(n²) dan O(n log n) terlihat jelas.

1. Ubah jumlah data menjadi <b>n = 32</b>, lalu jalankan <b>▶ Bubble Sort</b> sebagai pembanding
2. Pada data yang sama jalankan <b>▶ Merge Sort</b>. Perhatikan bagian-bagian kecil yang digabung menjadi bagian terurut yang makin besar
3. Jalankan <b>▶ Quick Sort</b>. Pivot (elemen terakhir) dipindah ke posisi akhirnya, lalu kiri dan kanannya diurutkan secara rekursif
4. Jawab pertanyaan kesimpulan kedua (merge sort)

### P4. Stack: Push, Pop, dan Notasi Postfix

*Terbuka setelah materi 5 selesai.*

Kapasitas stack 6. Coba sampai terjadi overflow, lalu pakai stack untuk menghitung ekspresi.

1. <b>Push</b> minimal 3 nilai (misalnya A, B, C), lalu <b>Pop</b> satu kali. Nilai mana yang keluar?
2. Terus <b>Push</b> sampai stack penuh, lalu push sekali lagi sampai muncul pesan <b>Stack overflow</b><br><small>💡 Di C: <code>if (top == MAX - 1)</code> berarti stack penuh.</small>
3. Konversi ekspresi <code>(3+4)*2-5</code> ke postfix dan hitung hasilnya dengan tombol <b>▶ Konversi &amp; hitung</b>. Hasilnya harus <code>3 4 + 2 * 5 -</code> = 9
4. Jawab pertanyaan kesimpulan

### P5. Queue Linear & Circular Queue

*Terbuka setelah materi 6 selesai.*

Kapasitas queue 5. Mulai dari mode Queue linear.

1. Di mode <b>Queue linear</b>: <b>Enqueue</b> 5 kali sampai penuh, lalu <b>Dequeue</b> 2 kali
2. Coba <b>Enqueue</b> lagi. Queue mengaku penuh padahal 2 slot depan kosong. Inilah <b>penuh semu</b>
3. Pindah ke <b>Circular queue</b>. Enqueue 5 kali, dequeue 1 kali, lalu enqueue lagi sampai <code>rear</code> berputar ke indeks 0<br><small>💡 rear = (rear + 1) % MAX</small>
4. Jawab pertanyaan kesimpulan

### P6. Singly Linked List

*Terbuka setelah materi 7 selesai.*

Perhatikan kolom alamat (0x…) dan pointer next di setiap node.

1. Buat list <code>10 → 30</code>: isi 10 lalu <b>Insert di head</b>, kemudian isi 30 lalu <b>Insert di tail</b>
2. Isi nilai <code>20</code> dan kolom <b>Sisip setelah</b> = <code>10</code>, lalu tekan <b>Insert setelah</b>. List menjadi <code>10 → 20 → 30</code><br><small>💡 new->next = p->next; p->next = new; tidak ada elemen yang digeser.</small>
3. Hapus node di <b>tengah</b> (misalnya 20) dengan <b>Delete</b>, lalu cari sebuah nilai dengan <b>Search</b>
4. Jawab pertanyaan kesimpulan

### P7. Binary Search Tree & Traversal

*Terbuka setelah materi 8 selesai.*

Masukkan kunci satu per satu atau pakai contoh 50, 30, 70, 20, 40, 60, 80.

1. Bangun pohon dengan minimal 7 kunci: <b>Insert</b> satu per satu (50, 30, 70, 20, 40, 60, 80) atau tekan <b>Isi contoh</b>
2. <b>Search</b> kunci <code>60</code>. Perhatikan jalurnya: 50 → 70 → 60, cukup 3 perbandingan
3. Jalankan <b>Inorder</b>, <b>Preorder</b>, dan <b>Postorder</b>. Mana yang hasilnya terurut?
4. <b>Delete</b> node yang punya <b>dua anak</b> (misalnya 30) dan lihat penggantinya (successor inorder)
5. Jawab pertanyaan kesimpulan

### P8. Hash Table: Linear Probing & Chaining

*Terbuka setelah materi 9 selesai.*

Fungsi hash h(k) = k mod 11. Kunci 22, 33, dan 44 semuanya jatuh ke slot 0.

1. Mode <b>Linear probing</b>: insert <code>22</code>, <code>33</code>, <code>44</code>. Ketiganya bentrok di slot 0 sehingga maju ke slot berikutnya
2. <b>Search</b> kunci <code>44</code>. Berapa slot yang diperiksa?
3. Pindah ke <b>Chaining</b> dan insert lagi <code>22</code> dan <code>33</code>. Collision disimpan sebagai rantai (linked list) di slot yang sama
4. Jawab pertanyaan kesimpulan

### P9. Graf: BFS, DFS, dan Dijkstra

*Terbuka setelah materi 10 selesai.*

Simpul = gedung, sisi = jalan dengan jarak. Mulai dari Gerbang (G).

1. Jalankan <b>BFS</b>. BFS memakai <b>queue</b>: semua tetangga dekat dikunjungi dulu, lapis demi lapis
2. Jalankan <b>DFS</b>. DFS memakai <b>stack</b>: menyusuri satu jalur sedalam mungkin sebelum mundur
3. Jalankan <b>Dijkstra</b> untuk mencari rute terpendek dari Gerbang ke Asrama. Bandingkan dengan rute yang paling sedikit ruasnya (G → K → A)
4. Jawab pertanyaan kesimpulan

---

[← Semua mata kuliah](../README.md) · [Kembali ke README utama](../../README.md)
