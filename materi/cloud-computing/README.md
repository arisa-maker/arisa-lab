<!-- Dibuat otomatis oleh tools/build-materi.mjs dari js/courses.js. Jangan diedit langsung. -->
# CC301 · Cloud Computing

> Belajar cloud computing dengan layanan AWS di dalam ruang data center virtual, lalu praktikkan sendiri lewat laptop di ruangan itu.

| Kode | Pengajar | Ruang 3D | Materi | Praktikum | Buka di lab |
|---|---|---|---|---|---|
| CC301 | Bu Arisa | Ruang Data Center | 10 | 8 | [▶ Kelas](https://arisa-maker.github.io/arisa-lab/#kelas-cloud-computing) · [▶ Praktikum](https://arisa-maker.github.io/arisa-lab/#praktikum-cloud-computing) |

Materi di virtual lab terbuka **satu per satu**: materi berikutnya terbuka setelah kuis materi sebelumnya dijawab benar. Setiap praktikum terbuka setelah materi yang menjadi syaratnya selesai.

## Daftar isi

| No | Materi | Kuis |
|:-:|---|---|
| 1 | [Konsep Cloud Computing](#1-konsep-cloud-computing) | ✔ |
| 2 | [Ekonomi Cloud & Penagihan](#2-ekonomi-cloud--penagihan) | ✔ |
| 3 | [Infrastruktur Global AWS](#3-infrastruktur-global-aws) | ✔ |
| 4 | [Keamanan Cloud & IAM](#4-keamanan-cloud--iam) | ✔ |
| 5 | [Jaringan: VPC & Security Group](#5-jaringan-vpc--security-group) | ✔ |
| 6 | [Compute: Amazon EC2](#6-compute-amazon-ec2) | ✔ |
| 7 | [Storage: EBS, S3, EFS](#7-storage-ebs-s3-efs) | ✔ |
| 8 | [Database di Cloud](#8-database-di-cloud) | ✔ |
| 9 | [Arsitektur Cloud yang Baik](#9-arsitektur-cloud-yang-baik) | ✔ |
| 10 | [Auto Scaling & Monitoring](#10-auto-scaling--monitoring) | ✔ |

| No | Praktikum | Syarat | Langkah |
|:-:|---|---|:-:|
| P1 | [Sisi Penyedia: Menyalakan Data Center](#p1-sisi-penyedia-menyalakan-data-center) | Materi 3 | 4 |
| P2 | [Kabel & Port: Redundansi Jaringan Fisik](#p2-kabel--port-redundansi-jaringan-fisik) | Materi 3 | 4 |
| P3 | [IAM: Mengamankan Akun](#p3-iam-mengamankan-akun) | Materi 4 | 3 |
| P4 | [Membangun VPC](#p4-membangun-vpc) | Materi 5 | 4 |
| P5 | [Meluncurkan Instans EC2 Linux](#p5-meluncurkan-instans-ec2-linux) | Materi 6 | 4 |
| P6 | [Web Server Apache & Elastic IP](#p6-web-server-apache--elastic-ip) | Materi 6 | 5 |
| P7 | [Penyimpanan: EBS & S3](#p7-penyimpanan-ebs--s3) | Materi 7 | 4 |
| P8 | [AMI, Auto Scaling & CloudWatch](#p8-ami-auto-scaling--cloudwatch) | Materi 10 | 4 |

---

## Materi

### 1. Konsep Cloud Computing

> 🧑‍🏫 **Bu Arisa:** Selamat datang di ruang data center virtual! Di kelas ini kita belajar cloud computing dengan contoh layanan Amazon Web Services, atau AWS. Semua layanan itu berjalan di ruangan seperti ini.

<p><b>Cloud computing</b> adalah penyediaan sumber daya TI (server, penyimpanan, basis data, jaringan, aplikasi) <b>sesuai permintaan</b> lewat internet dengan harga <b>bayar sesuai pemakaian</b>.</p>
<p>Model layanan:</p>
<ul>
<li><b>IaaS</b>: sewa server virtual, jaringan, disk (mis. Amazon EC2).</li>
<li><b>PaaS</b>: unggah kode, platform yang mengurus server (mis. AWS Elastic Beanstalk).</li>
<li><b>SaaS</b>: langsung pakai aplikasinya (mis. Gmail).</li>
</ul>
<p>Model penerapan: <b>cloud publik</b>, <b>on-premises</b> (private cloud), dan <b>hybrid</b>.</p>
<p>Enam keunggulan cloud: biaya modal jadi biaya operasional, hemat skala besar, tidak perlu menebak kapasitas, lebih cepat dan gesit, tidak perlu mengurus data center sendiri, dan go global dalam hitungan menit.</p>

**Video:**

- [▶ 1.1 Pengenalan Cloud Computing](https://www.youtube.com/watch?v=Omm7SUrwGys) (1:29)
- [▶ 1.3 Memilih Layanan Cloud](https://www.youtube.com/watch?v=bS15oyaZZwg) (1:04)

**Kuis:** Mahasiswa menyewa server virtual lalu memasang sendiri sistem operasi dan aplikasinya. Ini model layanan…

- a. IaaS
- b. PaaS
- c. SaaS
- d. On-premises

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 2. Ekonomi Cloud & Penagihan

> 🧑‍🏫 **Bu Arisa:** Di cloud, kita membayar seperti listrik: sesuai pemakaian. Mari kita lihat cara AWS menghitung biaya dan cara menghematnya.

<p>Tiga hal yang ditagih di cloud: <b>compute</b> (per jam/detik), <b>storage</b> (per GB), dan <b>transfer data keluar</b> (data masuk gratis).</p>
<p>Cara membayar EC2:</p>
<ul>
<li><b>On-Demand</b>: bayar per detik/jam, tanpa kontrak.</li>
<li><b>Reserved Instance / Savings Plans</b>: komitmen 1 atau 3 tahun, hemat hingga ±72%.</li>
<li><b>Spot Instance</b>: kapasitas sisa, sangat murah tetapi bisa dihentikan kapan saja.</li>
</ul>
<p><b>TCO</b> (Total Cost of Ownership) membandingkan biaya total data center sendiri dengan cloud. <b>AWS Pricing Calculator</b> dipakai untuk memperkirakan biaya, dan <b>Free Tier</b> memberi kuota gratis untuk belajar.</p>
<p>Beberapa layanan tidak dikenai biaya sendiri, mis. <b>VPC</b>, <b>IAM</b>, dan <b>Auto Scaling</b>; yang dibayar adalah sumber daya yang dibuatnya.</p>

**Video:**

- [▶ 1.2 Menghitung Biaya Sewa Server](https://www.youtube.com/watch?v=NSmIBQT0Kvo) (1:15)

**Kuis:** Proses analisis data yang boleh terhenti di tengah jalan dan ingin semurah mungkin, paling cocok memakai…

- a. On-Demand
- b. Reserved Instance 3 tahun
- c. Spot Instance
- d. Dedicated Host

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 3. Infrastruktur Global AWS

> 🧑‍🏫 **Bu Arisa:** Ruangan tempat kita berdiri adalah satu data center. Beberapa data center membentuk Availability Zone, dan beberapa Availability Zone membentuk satu Region.

<p>Infrastruktur AWS tersusun bertingkat:</p>
<ol>
<li><b>Data center</b>: gedung berisi ribuan server, seperti ruangan ini.</li>
<li><b>Availability Zone (AZ)</b>: satu atau lebih data center dengan listrik, pendingin, dan jaringan terpisah. Contoh: <code>ap-southeast-3a</code>.</li>
<li><b>Region</b>: wilayah geografis berisi minimal 3 AZ yang saling terhubung jaringan cepat. Contoh: <code>ap-southeast-3</code> (Jakarta).</li>
<li><b>Edge location</b>: titik cache dekat pengguna untuk CloudFront dan Route 53.</li>
</ol>
<p>Memilih Region mempertimbangkan: aturan data (kedaulatan data), jarak ke pengguna (latensi), layanan yang tersedia, dan harga.</p>
<p>Aplikasi yang tahan gangguan dijalankan di <b>beberapa AZ</b>, sehingga tetap hidup bila satu data center padam.</p>

**Video:**

- [▶ 3.1 Arsitektur dan Infrastruktur Cloud](https://www.youtube.com/watch?v=Ykie8IjMbiQ) (1:34)
- [▶ 3.2 Menghitung PUE dan Beban Jaringan](https://www.youtube.com/watch?v=fHkoSLXfa5w) (1:12)

**Kuis:** Agar aplikasi tetap berjalan saat satu data center padam, server sebaiknya disebar ke…

- a. Beberapa Availability Zone
- b. Satu rak yang sama
- c. Beberapa edge location
- d. Satu subnet privat

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 4. Keamanan Cloud & IAM

> 🧑‍🏫 **Bu Arisa:** Keamanan di cloud adalah tanggung jawab bersama. AWS menjaga ruangan dan perangkat keras ini, sedangkan kita menjaga data dan akun kita sendiri.

<p><b>Shared Responsibility Model</b>:</p>
<ul>
<li><b>AWS</b> bertanggung jawab atas keamanan <i>dari</i> cloud: gedung data center, server, jaringan fisik, hypervisor.</li>
<li><b>Pelanggan</b> bertanggung jawab atas keamanan <i>di dalam</i> cloud: data, akun, sistem operasi EC2, security group, enkripsi.</li>
</ul>
<p><b>IAM</b> (Identity and Access Management) mengatur siapa boleh melakukan apa:</p>
<ul>
<li><b>User</b>: orang atau aplikasi. <b>Group</b>: kumpulan user. <b>Role</b>: hak sementara untuk layanan.</li>
<li><b>Policy</b>: dokumen JSON berisi izin. Terapkan <b>least privilege</b>: beri hak seminimal mungkin.</li>
</ul>
<p>Akun <b>root</b> jangan dipakai sehari-hari; aktifkan <b>MFA</b> dan buat user IAM untuk bekerja.</p>

**Video:**

- [▶ 3.4 Enkripsi Data](https://www.youtube.com/watch?v=PH-035U6kxg) (0:59)

**Kuis:** Siapa yang bertanggung jawab memperbarui sistem operasi di dalam instans EC2?

- a. AWS
- b. Pelanggan
- c. Penyedia listrik
- d. Tidak ada

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 5. Jaringan: VPC & Security Group

> 🧑‍🏫 **Bu Arisa:** Rak oranye ini menghubungkan semua rak dan menjadi pintu ke internet. Di AWS, kita membuat jaringan pribadi sendiri di atasnya, namanya VPC.

<p><b>Amazon VPC</b> (Virtual Private Cloud) adalah jaringan pribadi milikmu di dalam AWS, dengan rentang IP sendiri, mis. <code>10.0.0.0/16</code>.</p>
<ul>
<li><b>Subnet</b>: potongan VPC di satu AZ. <b>Subnet publik</b> punya rute ke internet, <b>subnet privat</b> tidak.</li>
<li><b>Internet Gateway (IGW)</b>: pintu VPC ke internet.</li>
<li><b>Route table</b>: aturan arah lalu lintas, mis. <code>0.0.0.0/0 → igw</code>.</li>
<li><b>Security group</b>: firewall per instans, <i>stateful</i>, hanya aturan izin.</li>
<li><b>Network ACL</b>: firewall per subnet, <i>stateless</i>, ada aturan izin dan tolak.</li>
</ul>
<p>Layanan pendukung: <b>Route 53</b> (DNS) dan <b>CloudFront</b> (CDN di edge location).</p>

**Video:**

- [▶ 3.3 Jaringan dan Keamanan Cloud](https://www.youtube.com/watch?v=wnPlg20xOjU) (1:35)

**Kuis:** Komponen yang membuat sebuah subnet bisa terhubung ke internet adalah…

- a. Internet Gateway + route 0.0.0.0/0
- b. Network ACL saja
- c. Volume EBS
- d. IAM role

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 6. Compute: Amazon EC2

> 🧑‍🏫 **Bu Arisa:** Ini rak compute. Setiap kali kalian meluncurkan instans EC2, hypervisor di salah satu server ini menyalakan sebuah mesin virtual untuk kalian.

<p><b>Amazon EC2</b> menyediakan server virtual yang disebut <b>instans</b>. Saat meluncurkan instans, kita memilih:</p>
<ol>
<li><b>AMI</b> (Amazon Machine Image): templat OS, mis. Amazon Linux atau Windows Server.</li>
<li><b>Tipe instans</b>: ukuran CPU/RAM, mis. <code>t2.micro</code> (1 vCPU, 1 GB).</li>
<li><b>Jaringan</b>: VPC dan subnet, serta <b>security group</b>.</li>
<li><b>Key pair</b>: kunci publik/privat (.pem) untuk login SSH.</li>
</ol>
<p>IP publik biasa berubah saat instans di-<i>stop</i> lalu di-<i>start</i>. <b>Elastic IP</b> adalah IP publik statis yang tetap melekat.</p>
<p>Pilihan compute lain: <b>Lambda</b> (serverless, bayar per eksekusi), <b>Elastic Beanstalk</b> (PaaS), <b>ECS/EKS</b> (container).</p>

**Video:**

- [▶ 2.1 Virtualisasi dan Kontainer](https://www.youtube.com/watch?v=3C4nUvXe4uw) (1:42)
- [▶ 2.2 Menghitung VM dan Kontainer](https://www.youtube.com/watch?v=__GwAlDcIUc) (1:06)
- [▶ 2.3 Docker Langkah demi Langkah](https://www.youtube.com/watch?v=9iggOgmUwVM) (0:55)
- [▶ 7.1 Kubernetes](https://www.youtube.com/watch?v=Ep46lc2XBnk) (1:22)
- [▶ 7.2 Menghitung Pod dan etcd](https://www.youtube.com/watch?v=9ctUvEZxick) (0:54)
- [▶ 7.3 Deployment dan Service](https://www.youtube.com/watch?v=oq8Vf5VcWsI) (0:56)
- [▶ 10.1 Serverless dan Cloud-Native](https://www.youtube.com/watch?v=DTIyyYn2ttE) (1:44)
- [▶ 10.2 Menghitung Salinan dan Biaya Fungsi](https://www.youtube.com/watch?v=Hc7cDAqmfzE) (1:10)
- [▶ 10.3 Menulis Fungsi Pertama](https://www.youtube.com/watch?v=QHiKLGSsFMA) (0:59)

**Kuis:** Agar alamat IP publik server web tidak berubah setelah instans di-stop dan di-start, gunakan…

- a. Key pair
- b. Elastic IP
- c. Security group
- d. AMI

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 7. Storage: EBS, S3, EFS

> 🧑‍🏫 **Bu Arisa:** Rak hijau ini menyimpan data. Di AWS ada beberapa jenis penyimpanan, dan masing-masing cocok untuk kebutuhan yang berbeda.

<ul>
<li><b>Amazon EBS</b>: <i>block storage</i>, seperti hard disk untuk satu instans EC2. Harus berada di <b>AZ yang sama</b> dengan instansnya. Bisa dibuat <b>snapshot</b>.</li>
<li><b>Amazon S3</b>: <i>object storage</i>. File disimpan sebagai objek di dalam <b>bucket</b>, diakses lewat URL, daya tahan 99,999999999%. Bisa untuk hosting website statis.</li>
<li><b>Kelas S3</b>: Standard, Intelligent-Tiering, Standard-IA, dan <b>Glacier</b> untuk arsip jangka panjang yang murah.</li>
<li><b>Amazon EFS</b>: <i>file storage</i> bersama yang bisa dipasang ke banyak instans Linux sekaligus.</li>
</ul>
<p>Volume EBS baru harus di-<b>format</b> dan di-<b>mount</b> dulu di dalam sistem operasi sebelum bisa dipakai.</p>

**Video:**

- [▶ 4.1 Penyimpanan Cloud](https://www.youtube.com/watch?v=soPMYYqBvU0) (1:30)
- [▶ 4.2 Menghitung Blok, Salinan, dan Biaya](https://www.youtube.com/watch?v=4D9iGOEZGqM) (1:11)

**Kuis:** Volume EBS tidak bisa dipasang ke sebuah instans. Penyebab paling mungkin adalah…

- a. Volume dan instans berbeda Availability Zone
- b. Bucket S3 belum dibuat
- c. Instans memakai Elastic IP
- d. IAM user belum punya MFA

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 8. Database di Cloud

> 🧑‍🏫 **Bu Arisa:** Data aplikasi biasanya disimpan di database. AWS menyediakan database terkelola, jadi kita tidak perlu memasang dan merawat server database sendiri.

<ul>
<li><b>Amazon RDS</b>: database relasional terkelola (MySQL, PostgreSQL, MariaDB, Oracle, SQL Server). AWS mengurus backup, patch, dan <b>Multi-AZ</b> untuk cadangan otomatis di AZ lain.</li>
<li><b>Amazon Aurora</b>: database relasional buatan AWS yang kompatibel MySQL/PostgreSQL dan lebih cepat.</li>
<li><b>Amazon DynamoDB</b>: database NoSQL key-value, sangat cepat dan serverless.</li>
<li><b>Amazon Redshift</b>: data warehouse untuk analisis data dalam jumlah besar.</li>
</ul>
<p>Pilih <b>relasional</b> bila data berbentuk tabel yang saling berelasi (mis. KRS mahasiswa), dan <b>NoSQL</b> bila butuh skala sangat besar dengan struktur fleksibel (mis. keranjang belanja).</p>

**Video:**

- [▶ 5.1 Basis Data Cloud](https://www.youtube.com/watch?v=weC53SOjF68) (2:02)
- [▶ 5.2 Menghitung Kuorum dan Pemindahan Data](https://www.youtube.com/watch?v=bl-YSDVbqOw) (1:06)
- [▶ 6.1 Pemrosesan Big Data](https://www.youtube.com/watch?v=qv7Ali6raP0) (1:26)
- [▶ 6.2 Menghitung Waktu Proses](https://www.youtube.com/watch?v=WkFAWwhUjEo) (1:10)
- [▶ 6.3 Bagian Spark](https://www.youtube.com/watch?v=glcea9iyr74) (0:58)
- [▶ 9.1 Big Data dan Analitik](https://www.youtube.com/watch?v=TbQVNi8mViQ) (1:33)
- [▶ 9.2 Menghitung Jumlah Data](https://www.youtube.com/watch?v=afc4BVAjtIw) (1:17)
- [▶ 9.3 Membersihkan dan Menyimpan Data](https://www.youtube.com/watch?v=ljKG1tfBWhI) (0:59)

**Kuis:** Database relasional MySQL yang backup dan patch-nya diurus AWS adalah…

- a. Amazon RDS
- b. Amazon S3
- c. Amazon DynamoDB
- d. Amazon EFS

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 9. Arsitektur Cloud yang Baik

> 🧑‍🏫 **Bu Arisa:** Ikuti bola cahaya kuning. Arsitektur yang baik memastikan permintaan pengguna selalu sampai, aman, cepat, dan hemat biaya.

<p><b>AWS Well-Architected Framework</b> punya enam pilar:</p>
<ol>
<li><b>Operational Excellence</b>: otomasi dan perbaikan berkelanjutan.</li>
<li><b>Security</b>: lindungi data dan akses di setiap lapisan.</li>
<li><b>Reliability</b>: pulih dari gangguan, sebar ke beberapa AZ.</li>
<li><b>Performance Efficiency</b>: pilih sumber daya yang tepat.</li>
<li><b>Cost Optimization</b>: hindari biaya yang tidak perlu.</li>
<li><b>Sustainability</b>: kurangi dampak lingkungan.</li>
</ol>
<p>Prinsip penting: hindari <b>single point of failure</b>, rancang agar <b>elastis</b>, dan anggap semua komponen bisa gagal.</p>

**Video:**

- [▶ 11.1 Kinerja, Ketersediaan, dan Keandalan](https://www.youtube.com/watch?v=ExxLA1hjOX8) (1:42)
- [▶ 11.2 Menghitung Ketersediaan](https://www.youtube.com/watch?v=ReZOZgPIg6g) (1:43)

**Kuis:** Menjalankan server di dua Availability Zone agar tidak ada single point of failure termasuk pilar…

- a. Reliability
- b. Cost Optimization
- c. Sustainability
- d. Operational Excellence

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 10. Auto Scaling & Monitoring

> 🧑‍🏫 **Bu Arisa:** Materi terakhir. Saat pengunjung website melonjak, Auto Scaling menambah server secara otomatis di rak compute ini, lalu menguranginya lagi saat sepi.

<ul>
<li><b>Elastic Load Balancing (ELB)</b>: membagi lalu lintas ke beberapa instans, bisa lintas AZ. Jenisnya Application, Network, dan Gateway Load Balancer.</li>
<li><b>Amazon CloudWatch</b>: memantau metrik (mis. CPU), menyimpan log, dan membuat <b>alarm</b> bila melewati ambang.</li>
<li><b>Amazon EC2 Auto Scaling</b>: kelompok instans (<b>Auto Scaling group</b>) dengan kapasitas minimum, diinginkan, dan maksimum.</li>
</ul>
<p><b>Scale out</b> = menambah instans, <b>scale in</b> = mengurangi instans. Contoh: alarm CloudWatch "CPU di atas 70%" memicu Auto Scaling menambah satu instans dari AMI yang sama.</p>

**Video:**

- [▶ 11.3 Kenapa Layanan Jadi Lambat](https://www.youtube.com/watch?v=Gf27xrFUDsk) (1:26)
- [▶ 11.4 Penjadwalan dan Autoscaling](https://www.youtube.com/watch?v=TydzvYIjRXI) (1:30)

**Kuis:** Layanan yang memantau CPU instans dan membunyikan alarm saat melewati 70% adalah…

- a. Amazon CloudWatch
- b. AWS IAM
- c. Amazon S3
- d. Amazon Route 53

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

---

## Praktikum

Praktikum dikerjakan di virtual lab lewat laptop di ruang 3D yang membuka konsol cloud simulasi. Setiap langkah dicek otomatis. Ini simulasi untuk belajar; tidak ada sumber daya cloud sungguhan yang dibuat.

### P1. Sisi Penyedia: Menyalakan Data Center

*Terbuka setelah materi 3 selesai.*

Nyalakan data center dengan urutan yang benar. Perhatikan apa yang terjadi di ruangan setiap kali sebuah rak menyala.

1. Nyalakan kedua unit pendingin <b>CRAC-1</b> dan <b>CRAC-2</b>
2. Nyalakan switch spine <b>NET-01</b> lalu router border <b>NET-02</b>
3. Nyalakan rak controller <b>CTRL-01</b> (control plane & API)
4. Nyalakan semua rak compute <b>CMP-01–06</b> dan storage <b>STO-01–03</b>

### P2. Kabel & Port: Redundansi Jaringan Fisik

*Terbuka setelah materi 3 selesai.*

Klik sebuah rak di ruangan, lalu <b>🔌 Cabut/pasang kabel</b> (atau tombol <b>🔌 Port</b> di menu Data Center laptop). Klik port berkabel untuk mencabut, klik port kosong lalu port tujuan untuk memasang. Konektor harus cocok: QSFP28 ke QSFP28, SFP ke SFP, RJ45 ke RJ45.

1. Di rak compute (mis. <b>CMP-03</b>), cabut <b>satu</b> kabel uplink switch leaf Arista (port <b>Et49</b> atau <b>Et50</b>). Rak tetap online lewat spine yang lain
2. Cabut juga uplink yang tersisa. Rak itu terputus total: EC2 tidak bisa memakai host di dalamnya
3. Pasang kembali: <b>Et49 → SPINE-1</b> dan <b>Et50 → SPINE-2</b> (port <b>Eth1/…</b> mana saja yang kosong). Semua rak harus punya 2 uplink ke 2 spine
4. Di rak <b>NET-02</b>, sambungkan port <b>ISP-B</b> di panel ODF ke port SFP+ <b>xe-0/1/…</b> yang kosong di router Juniper MX204 agar internet punya jalur cadangan

### P3. IAM: Mengamankan Akun

*Terbuka setelah materi 4 selesai.*

Terapkan prinsip least privilege: akun root hanya untuk keadaan darurat, pekerjaan sehari-hari memakai user IAM.

1. Aktifkan <b>MFA</b> pada akun root
2. Buat grup <b>developer</b> dengan policy <b>AmazonEC2FullAccess</b>
3. Buat user <b>mahasiswa01</b> di grup developer

### P4. Membangun VPC

*Terbuka setelah materi 5 selesai.*

Buat VPC dengan satu subnet publik yang bisa terhubung ke internet.

1. Buat VPC <b>vpc-lab</b> dengan CIDR <code>10.0.0.0/16</code>
2. Buat subnet <b>publik-a</b> <code>10.0.1.0/24</code> di <b>ap-southeast-3a</b>
3. Buat dan pasang <b>Internet Gateway</b> ke vpc-lab
4. Tambah rute <code>0.0.0.0/0</code> ke Internet Gateway

### P5. Meluncurkan Instans EC2 Linux

*Terbuka setelah materi 6 selesai.*

Siapkan key pair dan security group, luncurkan instans Linux, lalu login lewat SSH.

1. Buat key pair <b>kunci-lab</b>
2. Buat security group <b>web-sg</b> di vpc-lab, izinkan <b>SSH 22 dari IP saya</b> dan <b>HTTP 80 dari 0.0.0.0/0</b>
3. Luncurkan <b>web-01</b>: Amazon Linux 2023, t2.micro, subnet publik-a, kunci-lab, web-sg
4. Tunggu status <b>running</b>, lalu <b>Hubungkan</b> lewat SSH

### P6. Web Server Apache & Elastic IP

*Terbuka setelah materi 6 selesai.*

Di terminal SSH: <code>sudo -i</code>, <code>yum install httpd -y</code>, <code>systemctl start httpd</code>, <code>systemctl enable httpd</code>. Boleh ganti halaman dengan <code>echo "&lt;h1&gt;Halo&lt;/h1&gt;" &gt; /var/www/html/index.html</code>.

1. Pasang Apache di web-01 (<code>yum install httpd -y</code> sebagai root)
2. Jalankan dan aktifkan Apache (<code>systemctl start httpd</code>, <code>systemctl enable httpd</code>)
3. Buka <b>http://IP-publik-web-01</b> di menu Browser
4. Alokasikan <b>Elastic IP</b> dan kaitkan ke web-01
5. <b>Stop</b> lalu <b>Start</b> web-01, pastikan IP-nya tetap

### P7. Penyimpanan: EBS & S3

*Terbuka setelah materi 7 selesai.*

Di terminal: <code>lsblk</code>, <code>mkfs -t ext4 /dev/xvdf</code>, <code>mkdir /data</code>, <code>mount /dev/xvdf /data</code>, <code>df -h</code>.

1. Buat volume EBS <b>data-lab</b> 10 GiB di <b>ap-southeast-3a</b> dan pasang ke web-01
2. Format dan <b>mount</b> volume ke <code>/data</code> lewat terminal
3. Buat bucket S3 (nama unik) dan unggah <b>index.html</b>
4. Aktifkan <b>static website hosting</b> dan akses publik, lalu buka situsnya

### P8. AMI, Auto Scaling & CloudWatch

*Terbuka setelah materi 10 selesai.*

Buat templat dari web-01, lalu buat kelompok server yang bisa membesar dan mengecil sendiri.

1. Buat AMI <b>ami-web</b> dari web-01
2. Buat Auto Scaling group dari ami-web: <b>min 1, diinginkan 2, maks 4</b>
3. Buat alarm CloudWatch: <b>CPU &gt; 70%</b> tambah 1 instans
4. Simulasikan lonjakan pengunjung sampai Auto Scaling menambah instans

---

[← Semua mata kuliah](../README.md) · [Kembali ke README utama](../../README.md)
