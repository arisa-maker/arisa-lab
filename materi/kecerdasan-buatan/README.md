<!-- Dibuat otomatis oleh tools/build-materi.mjs dari js/courses.js. Jangan diedit langsung. -->
# AI401 · Kecerdasan Buatan

> Dari pencarian, permainan, dan logika sampai machine learning dan reinforcement learning, dengan contoh kasus sistem tenaga listrik. Praktik langsung di AI Workbench.

| Kode | Pengajar | Ruang 3D | Materi | Praktikum | Buka di lab |
|---|---|---|---|---|---|
| AI401 | Bu Arisa | Lab AI | 10 | 8 | [▶ Kelas](https://arisa-maker.github.io/arisa-lab/#kelas-kecerdasan-buatan) · [▶ Praktikum](https://arisa-maker.github.io/arisa-lab/#praktikum-kecerdasan-buatan) |

Materi di virtual lab terbuka **satu per satu**: materi berikutnya terbuka setelah kuis materi sebelumnya dijawab benar. Setiap praktikum terbuka setelah materi yang menjadi syaratnya selesai.

## Daftar isi

| No | Materi | Kuis |
|:-:|---|---|
| 1 | [Pengantar AI & Agen Cerdas](#1-pengantar-ai--agen-cerdas) | ✔ |
| 2 | [Pencarian Tanpa Informasi](#2-pencarian-tanpa-informasi) | ✔ |
| 3 | [Pencarian Heuristik: Greedy & A*](#3-pencarian-heuristik-greedy--a) | ✔ |
| 4 | [Pencarian Adversarial: Minimax](#4-pencarian-adversarial-minimax) | ✔ |
| 5 | [Constraint Satisfaction Problem](#5-constraint-satisfaction-problem) | ✔ |
| 6 | [Logika & Sistem Pakar](#6-logika--sistem-pakar) | ✔ |
| 7 | [Machine Learning & Klasifikasi](#7-machine-learning--klasifikasi) | ✔ |
| 8 | [Regresi & Prakiraan Beban](#8-regresi--prakiraan-beban) | ✔ |
| 9 | [Jaringan Saraf & Diagnosis Sinyal](#9-jaringan-saraf--diagnosis-sinyal) | ✔ |
| 10 | [Reinforcement Learning & AI untuk Energi](#10-reinforcement-learning--ai-untuk-energi) | ✔ |

| No | Praktikum | Syarat | Langkah |
|:-:|---|---|:-:|
| P1 | [Pencarian Buta: BFS, DFS, UCS](#p1-pencarian-buta-bfs-dfs-ucs) | Materi 2 | 4 |
| P2 | [Pencarian Heuristik: Greedy & A*](#p2-pencarian-heuristik-greedy--a) | Materi 3 | 4 |
| P3 | [Minimax & Alpha-Beta Pruning](#p3-minimax--alpha-beta-pruning) | Materi 4 | 4 |
| P4 | [CSP: Jadwal Pemeliharaan Gardu](#p4-csp-jadwal-pemeliharaan-gardu) | Materi 5 | 4 |
| P5 | [Sistem Pakar Diagnosis Trafo](#p5-sistem-pakar-diagnosis-trafo) | Materi 6 | 4 |
| P6 | [Klasifikasi Gangguan Inverter (k-NN)](#p6-klasifikasi-gangguan-inverter-k-nn) | Materi 7 | 4 |
| P7 | [Regresi Prakiraan Beban Listrik](#p7-regresi-prakiraan-beban-listrik) | Materi 8 | 4 |
| P8 | [Q-learning Robot Inspeksi Gardu](#p8-q-learning-robot-inspeksi-gardu) | Materi 10 | 4 |

---

## Materi

### 1. Pengantar AI & Agen Cerdas

> 🧑‍🏫 **Bu Arisa:** Selamat datang di lab Kecerdasan Buatan. Kita mulai dari pertanyaan dasar: apa itu AI, dan apa yang dimaksud agen cerdas.

<p><b>Kecerdasan Buatan (AI)</b> adalah bidang ilmu yang membuat komputer mampu mengerjakan tugas yang biasanya butuh kecerdasan manusia: mencari solusi, menalar, belajar dari data, dan mengambil keputusan.</p>
<p>Cara pandang yang kita pakai: AI sebagai <b>agen rasional</b>, yaitu sesuatu yang <b>mengamati lingkungan</b> lewat sensor dan <b>bertindak</b> lewat aktuator untuk mencapai hasil terbaik.</p>
<ul>
<li><b>PEAS</b> untuk merancang agen: <i>Performance</i>, <i>Environment</i>, <i>Actuators</i>, <i>Sensors</i>. Contoh robot inspeksi gardu: kinerja = panel diperiksa dengan aman; lingkungan = area gardu; aktuator = roda; sensor = kamera dan lidar.</li>
<li>Jenis agen: <b>refleks sederhana</b> (aturan kondisi→aksi), <b>berbasis model</b>, <b>berbasis tujuan</b>, <b>berbasis utilitas</b>, dan <b>agen yang belajar</b>.</li>
<li>Sifat lingkungan: teramati penuh/sebagian, deterministik/stokastik, statis/dinamis, diskrit/kontinu.</li>
</ul>
<p>Di sektor energi AI dipakai untuk prakiraan beban dan produksi PLTS, deteksi gangguan peralatan, pengaturan jaringan pintar (<i>smart grid</i>), dan robot inspeksi.</p>

**Kuis:** Pada robot inspeksi gardu, kamera dan sensor suhu termasuk komponen PEAS yang mana?

- a. Performance
- b. Environment
- c. Actuators
- d. Sensors

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 2. Pencarian Tanpa Informasi

> 🧑‍🏫 **Bu Arisa:** Banyak masalah AI bisa dirumuskan sebagai pencarian jalan dari keadaan awal ke tujuan. Kita mulai dengan pencarian yang tidak punya petunjuk.

<p>Sebuah <b>masalah pencarian</b> terdiri dari: keadaan awal, aksi yang bisa dilakukan, model transisi, uji tujuan, dan biaya langkah. Contoh: rute teknisi dari depot ke gardu yang mengalami gangguan.</p>
<ul>
<li><b>BFS (Breadth-First Search)</b>: membuka simpul lapis demi lapis memakai antrean FIFO. Menemukan jalur dengan <i>jumlah langkah</i> paling sedikit, belum tentu jarak terpendek.</li>
<li><b>DFS (Depth-First Search)</b>: menyusuri satu cabang sedalam mungkin (tumpukan LIFO). Hemat memori, tetapi tidak menjamin solusi terbaik.</li>
<li><b>UCS (Uniform-Cost Search)</b>: selalu membuka simpul dengan biaya tempuh <b>g(n)</b> terkecil. Optimal bila semua biaya positif.</li>
</ul>
<p>Kriteria menilai algoritma: <b>lengkap</b> (pasti menemukan solusi bila ada), <b>optimal</b>, kompleksitas <b>waktu</b> dan <b>memori</b>.</p>
<p>Contoh klasik lain: teka-teki ember air (mengukur 1 liter dengan ember 12, 8, dan 3 liter) juga bisa diselesaikan dengan BFS.</p>

**Kuis:** Algoritma yang menjamin rute dengan total jarak terkecil pada graf berbobot adalah…

- a. BFS
- b. DFS
- c. UCS
- d. Semua sama saja

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 3. Pencarian Heuristik: Greedy & A*

> 🧑‍🏫 **Bu Arisa:** Kalau AI punya perkiraan seberapa dekat ia dengan tujuan, pencarian bisa jauh lebih cepat. Perkiraan itu disebut heuristik.

<p><b>Heuristik h(n)</b> adalah perkiraan biaya dari simpul n ke tujuan. Untuk peta jalan, contoh yang umum adalah <b>jarak garis lurus</b>.</p>
<ul>
<li><b>Greedy Best-First</b>: memilih simpul dengan h(n) terkecil. Cepat, tetapi bisa terjebak rute yang tampak dekat padahal mahal.</li>
<li><b>A*</b>: memilih simpul dengan <b>f(n) = g(n) + h(n)</b>, yaitu biaya yang sudah ditempuh ditambah perkiraan sisa.</li>
</ul>
<p>A* dijamin optimal bila heuristiknya <b>admissible</b>: tidak pernah melebihi biaya sebenarnya. Jarak garis lurus admissible karena tidak ada jalan yang lebih pendek dari garis lurus.</p>
<p>Heuristik juga <b>konsisten</b> bila h(n) ≤ biaya(n, n') + h(n') untuk setiap tetangga n'. Contoh lain: pada teka-teki 8-puzzle, jumlah kotak yang salah tempat dan <i>jarak Manhattan</i> keduanya admissible.</p>

**Kuis:** Pada A*, nilai f(n) dihitung dengan…

- a. h(n) saja
- b. g(n) saja
- c. g(n) + h(n)
- d. g(n) × h(n)

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 4. Pencarian Adversarial: Minimax

> 🧑‍🏫 **Bu Arisa:** Bagaimana kalau ada lawan yang juga berpikir? Kita belajar minimax, dasar AI permainan seperti catur dan tic-tac-toe.

<p>Pada permainan dua pemain bergiliran, satu pemain (<b>MAX</b>) ingin nilai setinggi mungkin, lawannya (<b>MIN</b>) ingin serendah mungkin.</p>
<ul>
<li><b>Minimax</b> menelusuri pohon permainan sampai akhir, memberi nilai di daun (menang +, kalah −, seri 0), lalu menaikkan nilai: MAX memilih nilai terbesar, MIN memilih terkecil.</li>
<li><b>Alpha-beta pruning</b> memangkas cabang yang pasti tidak akan dipilih. Hasilnya sama dengan minimax, tetapi simpul yang diperiksa jauh lebih sedikit.</li>
<li>Untuk permainan besar dipakai <b>batas kedalaman</b> dan <b>fungsi evaluasi</b>, atau <b>Monte Carlo Tree Search</b> yang mensimulasikan banyak permainan acak.</li>
</ul>
<p>Tic-tac-toe cukup kecil sehingga minimax bisa menelusuri seluruh pohonnya: pemain sempurna tidak pernah kalah.</p>

**Kuis:** Apa keuntungan alpha-beta pruning dibanding minimax biasa?

- a. Hasilnya lebih baik
- b. Memeriksa lebih sedikit simpul dengan hasil yang sama
- c. Bisa menang di setiap permainan
- d. Tidak butuh pohon permainan

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 5. Constraint Satisfaction Problem

> 🧑‍🏫 **Bu Arisa:** Penjadwalan, pewarnaan peta, dan teka-teki N-Queens punya bentuk yang sama: memberi nilai ke variabel tanpa melanggar kendala.

<p>Sebuah <b>CSP</b> terdiri dari <b>variabel</b>, <b>domain</b> nilai tiap variabel, dan <b>kendala</b>. Contoh: jadwal pemeliharaan gardu, variabelnya gardu, domainnya hari, kendalanya gardu yang berbagi penyulang tidak boleh padam bersamaan.</p>
<ul>
<li><b>Backtracking</b>: isi variabel satu per satu; bila terjadi pelanggaran, mundur dan coba nilai lain.</li>
<li><b>Forward checking</b>: setelah memberi nilai, langsung hapus nilai yang bentrok dari domain tetangga. Bila ada domain kosong, mundur lebih awal.</li>
<li><b>MRV</b> (<i>minimum remaining values</i>): pilih dulu variabel dengan sisa pilihan paling sedikit. <b>LCV</b>: coba dulu nilai yang paling sedikit membatasi tetangga.</li>
<li><b>AC-3</b> menjaga konsistensi busur antar pasangan variabel sebelum dan selama pencarian.</li>
</ul>
<p>Bila tiga gardu saling bertetangga semua, jelas butuh minimal tiga hari berbeda.</p>

**Kuis:** Apa yang dilakukan forward checking?

- a. Mengacak urutan variabel
- b. Menghapus nilai yang bentrok dari domain tetangga setelah satu variabel diisi
- c. Mencoba semua kombinasi sekaligus
- d. Mengubah kendala

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 6. Logika & Sistem Pakar

> 🧑‍🏫 **Bu Arisa:** AI juga bisa menalar dari pengetahuan yang ditulis sebagai logika. Sistem pakar memakai aturan dari para ahli.

<p><b>Logika proposisi</b> menyatakan fakta dengan simbol benar/salah dan operator DAN (∧), ATAU (∨), TIDAK (¬), JIKA-MAKA (→). Untuk pembuktian otomatis, kalimat diubah ke <b>CNF</b> lalu dipakai <b>resolusi</b> atau algoritma <b>DPLL</b>.</p>
<p><b>Sistem pakar</b> terdiri dari:</p>
<ul>
<li><b>Basis pengetahuan</b>: aturan JIKA kondisi MAKA kesimpulan, misalnya dari ahli trafo.</li>
<li><b>Mesin inferensi</b>: <b>forward chaining</b> berangkat dari fakta menuju kesimpulan; <b>backward chaining</b> berangkat dari hipotesis lalu mencari fakta pendukung.</li>
<li><b>Memori kerja</b>: fakta kasus yang sedang diperiksa.</li>
</ul>
<p>Contoh di kelistrikan: <b>analisis gas terlarut</b> pada minyak trafo. Gas tertentu muncul saat ada busur api, peluahan sebagian, atau panas berlebih, sehingga cocok dibuat aturan diagnosis.</p>

**Kuis:** Forward chaining bekerja dengan cara…

- a. Mulai dari kesimpulan lalu mencari bukti
- b. Mulai dari fakta yang diketahui lalu menerapkan aturan sampai tidak ada fakta baru
- c. Menebak acak
- d. Melatih jaringan saraf

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 7. Machine Learning & Klasifikasi

> 🧑‍🏫 **Bu Arisa:** Kalau aturan sulit ditulis, biarkan komputer belajar dari contoh. Inilah machine learning.

<p><b>Machine learning</b> membuat model dari data. Tiga jenis utama: <b>supervised</b> (data berlabel), <b>unsupervised</b> (mencari pola tanpa label, misalnya k-means), dan <b>reinforcement learning</b> (belajar dari hadiah).</p>
<ul>
<li><b>Klasifikasi</b> memprediksi kategori, misalnya inverter normal / rusak.</li>
<li><b>k-Nearest Neighbor</b>: label data baru = mayoritas label dari k data latih terdekat. k kecil peka derau, k besar terlalu halus.</li>
<li><b>Pohon keputusan</b> dan <b>Naive Bayes</b> adalah pengklasifikasi populer lainnya.</li>
<li>Data dibagi <b>latih</b> dan <b>uji</b>; kinerja diukur dengan <b>akurasi</b>, <i>precision</i>, <i>recall</i>, dan <b>confusion matrix</b>.</li>
<li><b>Normalisasi fitur</b> penting untuk metode berbasis jarak: fitur dengan rentang besar tidak boleh mendominasi.</li>
<li>Data tidak seimbang (gangguan jarang terjadi) bisa ditangani dengan teknik seperti <b>SMOTE</b>.</li>
</ul>

**Video:**

- [▶ Cara Memilih Metode Machine Learning yang Cocok untuk Skripsi](https://www.youtube.com/watch?v=b7FqqT6lm_4) (2:20)
- [▶ KNN: Cara Kerja K-Nearest Neighbors dan Memilih Nilai K](https://www.youtube.com/watch?v=oKtOTCnjZNs) (1:34)
- [▶ Random Forest: Cara Kerja dan Kapan Cocok Dipakai](https://www.youtube.com/watch?v=TMecR8JBge8) (1:49)
- [▶ XGBoost: Pohon Kecil yang Saling Memperbaiki](https://www.youtube.com/watch?v=FJOCPrMRbRI) (1:37)
- [▶ SVM: Margin, Support Vector, dan Nilai C](https://www.youtube.com/watch?v=c-MaaIeownw) (1:31)
- [▶ K-Means: Mengelompokkan Data Tanpa Label](https://www.youtube.com/watch?v=LvGxTxwj5Is) (1:30)
- [▶ Confusion Matrix: Akurasi, Precision, Recall, dan F1](https://www.youtube.com/watch?v=1jNe20zhQHs) (1:37)
- [▶ Memilih Ukuran Evaluasi untuk Setiap Metode Machine Learning](https://www.youtube.com/watch?v=_ICav7A_X0A) (1:26)

**Kuis:** Mengapa normalisasi fitur penting untuk k-NN?

- a. Agar data latih bertambah
- b. Agar fitur dengan rentang angka besar tidak mendominasi perhitungan jarak
- c. Agar k selalu ganjil
- d. Agar model tidak perlu data uji

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 8. Regresi & Prakiraan Beban

> 🧑‍🏫 **Bu Arisa:** Regresi memprediksi angka, misalnya beban listrik besok. Kita belajar bagaimana model memperbaiki dirinya dengan gradient descent.

<p><b>Regresi linear</b> memodelkan hubungan y = w·x + b. Contoh: beban puncak (MW) naik saat suhu tinggi karena pemakaian pendingin ruangan.</p>
<ul>
<li><b>Fungsi loss</b> MSE = rata-rata (prediksi − aktual)². Tujuan belajar: membuat MSE sekecil mungkin.</li>
<li><b>Gradient descent</b>: hitung kemiringan loss terhadap w dan b, lalu geser w dan b sedikit ke arah yang menurunkan loss: w ← w − α·∂L/∂w.</li>
<li><b>Learning rate α</b> terlalu kecil membuat belajar lambat; terlalu besar membuat loss melonjak (<b>divergen</b>).</li>
<li><b>Epoch</b> = satu kali seluruh data dipakai untuk memperbarui model.</li>
</ul>
<p>Prakiraan beban, produksi PLTS dan PLTB adalah aplikasi AI paling banyak di sistem tenaga. Model lanjutan memakai deret waktu, LSTM, atau transformer.</p>

**Video:**

- [▶ MAE dan MAPE: Mengukur Kesalahan Prediksi Angka](https://www.youtube.com/watch?v=-EKT7H51fkY) (1:26)

**Kuis:** Jika learning rate terlalu besar, yang biasanya terjadi adalah…

- a. Loss turun sangat mulus
- b. Loss melonjak dan model divergen
- c. Model tidak berubah sama sekali
- d. Data uji bertambah

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 9. Jaringan Saraf & Diagnosis Sinyal

> 🧑‍🏫 **Bu Arisa:** Jaringan saraf tiruan adalah dasar deep learning. Kita lihat cara kerjanya dan pemakaiannya untuk mendiagnosis gangguan dari sinyal listrik.

<p><b>Neuron tiruan</b> menjumlahkan masukan berbobot, menambah bias, lalu melewati <b>fungsi aktivasi</b> (sigmoid, ReLU). <b>Perceptron</b> satu lapis hanya bisa memisahkan data yang terpisah garis lurus.</p>
<ul>
<li><b>Multilayer perceptron</b> menumpuk beberapa lapisan tersembunyi sehingga bisa mempelajari pola tidak linear.</li>
<li>Bobot dilatih dengan <b>backpropagation</b> + gradient descent.</li>
<li><b>CNN</b> cocok untuk gambar atau spektrogram; <b>LSTM</b>/<b>transformer</b> untuk deret waktu.</li>
</ul>
<p>Contoh diagnosis inverter dan motor listrik: sinyal arus diolah dulu dengan <b>FFT</b> (melihat harmonik dan <b>THD</b>), <b>STFT</b> (spektrogram), atau <b>wavelet</b>, lalu fitur atau gambarnya dimasukkan ke jaringan saraf. <b>Autoencoder</b> bisa mendeteksi kondisi tidak normal hanya dari data normal.</p>

**Video:**

- [▶ YOLO untuk Pemula: Deteksi Objek, Label, IoU, dan mAP](https://www.youtube.com/watch?v=Su6rsLT541A) (1:58)

**Kuis:** Teknik yang mengubah sinyal arus menjadi komponen frekuensi untuk melihat harmonik adalah…

- a. FFT
- b. Backtracking
- c. Minimax
- d. k-means

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 10. Reinforcement Learning & AI untuk Energi

> 🧑‍🏫 **Bu Arisa:** Materi terakhir: agen yang belajar dari pengalaman, dan bagaimana AI dipakai secara bertanggung jawab di sistem energi.

<p>Pada <b>reinforcement learning</b>, agen berada di suatu <b>state</b>, memilih <b>aksi</b>, lalu menerima <b>reward</b>. Tujuannya memaksimalkan total reward jangka panjang.</p>
<ul>
<li><b>Q-learning</b> menyimpan nilai Q(s, a) dan memperbaruinya: Q ← Q + α [r + γ·max Q(s', a') − Q].</li>
<li><b>γ (gamma)</b> mengatur seberapa penting hadiah masa depan; <b>ε (epsilon)</b> mengatur seberapa sering agen mencoba aksi acak (<b>eksplorasi</b>) dibanding memakai pengetahuan (<b>eksploitasi</b>).</li>
<li>Untuk masalah besar dipakai <b>deep RL</b> (misalnya DQN), di mana tabel Q diganti jaringan saraf.</li>
</ul>
<p>Riset AI energi saat ini: RL untuk pengaturan topologi jaringan dan <i>demand response</i>, graph neural network untuk mengatasi kemacetan aliran daya, dan LLM untuk dokumen kontrak listrik.</p>
<p><b>Etika</b>: keputusan AI di sistem kritis harus dapat dijelaskan, diuji keamanannya, menjaga privasi data pelanggan, dan tetap diawasi manusia.</p>

**Kuis:** Pada Q-learning, parameter ε (epsilon) mengatur…

- a. Seberapa sering agen mencoba aksi acak
- b. Besarnya hadiah
- c. Jumlah kotak di grid
- d. Kecepatan komputer

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

---

## Praktikum

Praktikum dikerjakan di virtual lab lewat laptop di ruang 3D yang membuka konsol cloud simulasi. Setiap langkah dicek otomatis. Ini simulasi untuk belajar; tidak ada sumber daya cloud sungguhan yang dibuat.

### P1. Pencarian Buta: BFS, DFS, UCS

*Terbuka setelah materi 2 selesai.*

Teknisi harus berangkat dari Depot PLN ke GI Sukamaju. Jalankan tiga algoritma pencarian tanpa informasi tambahan dan perhatikan urutan simpul yang dibuka.

1. Jalankan <b>BFS</b> dan catat rutenya (BFS mencari jumlah ruas jalan paling sedikit)
2. Jalankan <b>DFS</b>. Perhatikan DFS terus menyusuri satu cabang sedalam mungkin
3. Jalankan <b>UCS</b> yang selalu membuka simpul dengan jarak tempuh terkecil
4. Jawab pertanyaan kesimpulan: algoritma mana yang menemukan rute terpendek?

### P2. Pencarian Heuristik: Greedy & A*

*Terbuka setelah materi 3 selesai.*

Heuristik h(n) = jarak garis lurus dari gardu ke GI Sukamaju. Greedy hanya melihat h(n), sedangkan A* memakai g(n) + h(n).

1. Jalankan <b>Greedy Best-First</b>. Apakah rutenya terpendek?
2. Jalankan <b>A*</b>
3. Pastikan <b>UCS</b> juga ada di tabel, lalu bandingkan: A* sama pendek dengan UCS tetapi membuka lebih sedikit simpul
4. Jawab pertanyaan kesimpulan tentang heuristik <i>admissible</i>

### P3. Minimax & Alpha-Beta Pruning

*Terbuka setelah materi 4 selesai.*

AI (O) memeriksa semua kemungkinan langkah sampai permainan selesai lalu memilih langkah dengan nilai terbaik untuknya.

1. Mainkan satu permainan sampai selesai melawan AI dengan <b>minimax biasa</b>
2. Centang <b>alpha-beta pruning</b>, tekan Main lagi, dan mainkan satu permainan lagi
3. Tekan <b>⚖️ Bandingkan</b> untuk melihat selisih jumlah simpul minimax vs alpha-beta
4. Jawab pertanyaan kesimpulan

### P4. CSP: Jadwal Pemeliharaan Gardu

*Terbuka setelah materi 5 selesai.*

Masalah ini adalah Constraint Satisfaction Problem: variabel = gardu, domain = hari, kendala = gardu bertetangga harus beda hari.

1. Susun jadwal <b>secara manual</b> dengan mengklik gardu sampai ketujuhnya terjadwal tanpa garis merah
2. Jalankan solver <b>3 hari tanpa forward checking</b> dan catat jumlah penugasan yang dicoba
3. Jalankan lagi <b>dengan forward checking</b>. Berapa penugasan yang dihemat?
4. Ubah menjadi <b>2 hari</b> dan jalankan solver, lalu jawab pertanyaan kesimpulan

### P5. Sistem Pakar Diagnosis Trafo

*Terbuka setelah materi 6 selesai.*

Basis aturan berisi pengetahuan ahli dalam bentuk JIKA … MAKA …. Mesin inferensi forward chaining menerapkan aturan sampai tidak ada fakta baru.

1. Pilih <b>Trafo A</b> lalu jalankan inferensi. Diagnosisnya harus busur api
2. Pilih <b>Trafo B</b> dan jalankan inferensi
3. Trafo C belum terdiagnosis lengkap. Tambahkan aturan: JIKA <i>gangguan termal minyak</i> DAN <i>isolasi kertas mulai rusak</i> MAKA <i>overheating yang merusak isolasi kertas</i>
4. Jalankan inferensi <b>Trafo C</b> sampai muncul rekomendasi padamkan trafo, lalu jawab pertanyaan kesimpulan

### P6. Klasifikasi Gangguan Inverter (k-NN)

*Terbuka setelah materi 7 selesai.*

Data berisi pengukuran THD arus dan suhu IGBT dari inverter normal, inverter dengan saklar terbuka, dan inverter dengan kapasitor DC yang menua.

1. Latih & uji dengan <b>k = 1 tanpa normalisasi</b>. Catat akurasinya
2. Centang <b>normalisasi fitur</b> lalu cari nilai k dengan akurasi uji <b>≥ 90%</b>
3. Dengan model ternormalisasi, klasifikasikan pengukuran baru: THD <code>9.8</code>% dan suhu <code>64</code>°C
4. Jawab pertanyaan kesimpulan tentang normalisasi

### P7. Regresi Prakiraan Beban Listrik

*Terbuka setelah materi 8 selesai.*

Model: beban = w × suhu + b. Learning rate α menentukan sebesar apa langkah perbaikan setiap epoch.

1. Coba learning rate terlalu besar: <b>α = 1.5</b>, 50 epoch. Amati loss yang meledak
2. Pilih α yang wajar (mis. <code>0.1</code>) dan latih sampai <b>MSE &lt; 20</b>
3. Prakirakan beban puncak saat suhu <code>34</code>°C
4. Jawab pertanyaan kesimpulan tentang learning rate

### P8. Q-learning Robot Inspeksi Gardu

*Terbuka setelah materi 10 selesai.*

Robot tidak diberi peta. Ia mencoba-coba, menerima hadiah atau hukuman, lalu memperbarui tabel Q sampai tahu aksi terbaik di setiap kotak.

1. Tekan <b>🧭 Uji kebijakan</b> sebelum robot belajar. Apa yang terjadi?
2. Latih robot (α 0.5, γ 0.9, ε 0.1) sampai totalnya minimal <b>100 episode</b>
3. Uji kebijakan lagi sampai robot <b>sampai di panel</b> dengan selamat
4. Jawab pertanyaan kesimpulan tentang γ

---

[← Semua mata kuliah](../README.md) · [Kembali ke README utama](../../README.md)
