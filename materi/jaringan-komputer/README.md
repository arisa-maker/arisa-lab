<!-- Dibuat otomatis oleh tools/build-materi.mjs dari js/courses.js. Jangan diedit langsung. -->
# JK302 · Jaringan Komputer

> Belajar jaringan komputer dari kabel sampai routing, lalu praktik merangkai kabel dan mengonfigurasi router & switch ala Cisco lewat laptop di lab jaringan.

| Kode | Pengajar | Ruang 3D | Materi | Praktikum | Buka di lab |
|---|---|---|---|---|---|
| JK302 | Bu Arisa | Lab Jaringan | 8 | 8 | [▶ Kelas](https://arisa-maker.github.io/arisa-lab/#kelas-jaringan-komputer) · [▶ Praktikum](https://arisa-maker.github.io/arisa-lab/#praktikum-jaringan-komputer) |

Materi di virtual lab terbuka **satu per satu**: materi berikutnya terbuka setelah kuis materi sebelumnya dijawab benar. Setiap praktikum terbuka setelah materi yang menjadi syaratnya selesai.

## Daftar isi

| No | Materi | Kuis |
|:-:|---|---|
| 1 | [Konsep Jaringan & Model OSI/TCP-IP](#1-konsep-jaringan--model-ositcp-ip) | ✔ |
| 2 | [Media & Kabel Jaringan](#2-media--kabel-jaringan) | ✔ |
| 3 | [Ethernet & Cara Kerja Switch](#3-ethernet--cara-kerja-switch) | ✔ |
| 4 | [Alamat IP & Subnetting](#4-alamat-ip--subnetting) | ✔ |
| 5 | [Dasar Cisco IOS](#5-dasar-cisco-ios) | ✔ |
| 6 | [Routing Statis & Dinamis](#6-routing-statis--dinamis) | ✔ |
| 7 | [VLAN & Trunking](#7-vlan--trunking) | ✔ |
| 8 | [Layanan Jaringan: DHCP, NAT & ACL](#8-layanan-jaringan-dhcp-nat--acl) | ✔ |

| No | Praktikum | Syarat | Langkah |
|:-:|---|---|:-:|
| P1 | [Merangkai LAN Sederhana](#p1-merangkai-lan-sederhana) | Materi 2 | 3 |
| P2 | [Konfigurasi Dasar Router](#p2-konfigurasi-dasar-router) | Materi 5 | 6 |
| P3 | [Remote Akses: Telnet & SSH](#p3-remote-akses-telnet--ssh) | Materi 5 | 5 |
| P4 | [Routing Statis](#p4-routing-statis) | Materi 6 | 5 |
| P5 | [Routing Dinamis OSPF](#p5-routing-dinamis-ospf) | Materi 6 | 5 |
| P6 | [VLAN & Trunk](#p6-vlan--trunk) | Materi 7 | 6 |
| P7 | [Inter-VLAN Routing (Router-on-a-Stick)](#p7-inter-vlan-routing-router-on-a-stick) | Materi 7 | 5 |
| P8 | [Layanan Jaringan: DHCP & ACL](#p8-layanan-jaringan-dhcp--acl) | Materi 8 | 5 |

---

## Materi

### 1. Konsep Jaringan & Model OSI/TCP-IP

> 🧑‍🏫 **Bu Arisa:** Selamat datang di Network Operation Center. Kita mulai dari dasar: apa itu jaringan komputer dan bagaimana data berjalan berlapis-lapis.

<p><b>Jaringan komputer</b> adalah kumpulan perangkat yang saling terhubung untuk berbagi data dan sumber daya. Berdasarkan cakupannya: <b>LAN</b> (satu gedung), <b>MAN</b> (satu kota), dan <b>WAN</b> (antarkota, misalnya internet).</p>
<p><b>Model OSI</b> membagi komunikasi menjadi 7 lapisan: 7 Application, 6 Presentation, 5 Session, 4 Transport, 3 Network, 2 Data Link, 1 Physical.</p>
<p><b>Model TCP/IP</b> lebih ringkas: Application, Transport (TCP/UDP), Internet (IP), Network Access.</p>
<ul>
<li>Lapisan 1: kabel dan sinyal. Lapisan 2: <b>alamat MAC</b> dan switch.</li>
<li>Lapisan 3: <b>alamat IP</b> dan router. Lapisan 4: <b>port</b> (TCP andal, UDP cepat).</li>
</ul>
<p>Saat dikirim, data dibungkus lapis demi lapis (<b>enkapsulasi</b>): segment → packet → frame → bit.</p>

**Kuis:** Perangkat yang bekerja di lapisan 3 (Network) dan memakai alamat IP untuk meneruskan paket adalah…

- a. Hub
- b. Switch
- c. Router
- d. Kabel UTP

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 2. Media & Kabel Jaringan

> 🧑‍🏫 **Bu Arisa:** Sebelum konfigurasi, jaringan harus tersambung dengan benar. Salah memilih kabel membuat lampu port tetap mati.

<p>Kabel <b>UTP</b> (Cat5e/Cat6) dengan konektor <b>RJ45</b> adalah media paling umum di LAN. Susunan warnanya mengikuti standar <b>T568A</b> dan <b>T568B</b>.</p>
<ul>
<li><b>Straight-through</b> (B–B): menghubungkan perangkat <i>berbeda kelompok</i>: PC ↔ switch, router ↔ switch.</li>
<li><b>Crossover</b> (A–B): menghubungkan perangkat <i>sekelompok</i>: switch ↔ switch, PC ↔ PC, PC ↔ router, router ↔ router.</li>
<li><b>Console / rollover</b>: dari port RS232/USB laptop ke port <i>Console</i> router/switch untuk konfigurasi awal.</li>
<li><b>Serial</b>: menghubungkan dua router lewat link WAN.</li>
<li><b>Fiber optik</b>: jarak jauh dan kecepatan tinggi, kebal gangguan listrik.</li>
</ul>
<p>Banyak perangkat modern punya <b>Auto-MDIX</b> sehingga tidak terlalu peduli jenis kabel. Namun di lab ini kita berlatih memilih kabel yang benar.</p>

**Kuis:** Kabel yang tepat untuk menghubungkan switch ke switch adalah…

- a. Straight-through
- b. Crossover
- c. Console
- d. Serial

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 3. Ethernet & Cara Kerja Switch

> 🧑‍🏫 **Bu Arisa:** Switch adalah jantung LAN. Ia belajar siapa terhubung di port mana, lalu mengirim frame hanya ke port yang tepat.

<p><b>Ethernet</b> mengirim data dalam bentuk <b>frame</b> yang berisi MAC tujuan, MAC sumber, dan data. Alamat MAC 48 bit, contoh <code>0001.4296.A1B2</code>.</p>
<p><b>Switch</b> bekerja di lapisan 2:</p>
<ol>
<li><b>Learning</b>: mencatat MAC sumber dan port asalnya di <b>MAC address table</b>.</li>
<li><b>Forwarding</b>: bila MAC tujuan dikenal, frame dikirim hanya ke port itu.</li>
<li><b>Flooding</b>: bila belum dikenal atau broadcast, frame dikirim ke semua port lain.</li>
</ol>
<p>Semua perangkat yang menerima broadcast yang sama berada dalam satu <b>broadcast domain</b>. Router memisahkan broadcast domain. <b>ARP</b> dipakai untuk mencari MAC dari sebuah alamat IP.</p>

**Kuis:** Apa yang dilakukan switch bila MAC tujuan sebuah frame belum ada di tabelnya?

- a. Membuang frame
- b. Mengirim ke semua port lain (flooding)
- c. Mengirim ke router
- d. Mengubah alamat IP

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 4. Alamat IP & Subnetting

> 🧑‍🏫 **Bu Arisa:** Setiap perangkat di jaringan butuh alamat. Kita belajar membaca alamat IP, subnet mask, dan membagi jaringan menjadi subnet.

<p><b>IPv4</b> terdiri dari 32 bit, ditulis 4 oktet: <code>192.168.1.10</code>. <b>Subnet mask</b> menunjukkan bagian jaringan: <code>255.255.255.0</code> = <code>/24</code>.</p>
<ul>
<li><b>Network address</b>: host bit semua 0, mis. <code>192.168.1.0</code>.</li>
<li><b>Broadcast</b>: host bit semua 1, mis. <code>192.168.1.255</code>.</li>
<li>Jumlah host = 2<sup>host bit</sup> − 2. Contoh /24 = 254 host, /30 = 2 host (cocok untuk link antar-router).</li>
</ul>
<p>IP privat: <code>10.0.0.0/8</code>, <code>172.16.0.0/12</code>, <code>192.168.0.0/16</code>.</p>
<p><b>Default gateway</b> adalah alamat router di jaringan lokal, tempat PC mengirim paket ke jaringan lain. Dua PC hanya bisa langsung berkomunikasi bila berada di subnet yang sama.</p>

**Kuis:** Berapa jumlah host yang bisa dipakai pada subnet /30 (255.255.255.252)?

- a. 2
- b. 4
- c. 30
- d. 254

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 5. Dasar Cisco IOS

> 🧑‍🏫 **Bu Arisa:** Router dan switch Cisco dikonfigurasi lewat baris perintah IOS. Kunci utamanya adalah memahami mode-mode CLI.

<p>Mode CLI Cisco IOS:</p>
<ul>
<li><code>Router&gt;</code> <b>user EXEC</b>: hanya melihat. Ketik <code>enable</code>.</li>
<li><code>Router#</code> <b>privileged EXEC</b>: show, ping, simpan. Ketik <code>configure terminal</code>.</li>
<li><code>Router(config)#</code> <b>global config</b>: <code>hostname</code>, <code>enable secret</code>, <code>interface</code>, <code>line</code>.</li>
<li><code>Router(config-if)#</code> <b>interface config</b>: <code>ip address</code>, <code>no shutdown</code>.</li>
</ul>
<pre>enable
configure terminal
hostname R1
enable secret rahasia
interface g0/0
ip address 192.168.1.1 255.255.255.0
no shutdown
end
copy running-config startup-config</pre>
<p><b>running-config</b> ada di RAM (hilang saat mati), <b>startup-config</b> di NVRAM. Perintah bisa disingkat (<code>conf t</code>, <code>sh ip int br</code>) dan <code>?</code> menampilkan bantuan. Untuk akses jarak jauh dipakai <b>Telnet</b> (tidak terenkripsi) atau <b>SSH</b> (terenkripsi).</p>

**Kuis:** Perintah untuk menyimpan konfigurasi agar tidak hilang saat router dinyalakan ulang adalah…

- a. show running-config
- b. copy running-config startup-config
- c. no shutdown
- d. enable secret

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 6. Routing Statis & Dinamis

> 🧑‍🏫 **Bu Arisa:** Router meneruskan paket berdasarkan tabel routing. Isinya bisa kita tulis manual, atau dipelajari otomatis dengan protokol routing.

<p><b>Tabel routing</b> (<code>show ip route</code>) berisi jaringan tujuan dan arah keluarnya. Kode: <b>C</b> connected, <b>S</b> static, <b>O</b> OSPF, <b>R</b> RIP.</p>
<p><b>Routing statis</b> ditulis admin:</p>
<pre>ip route 192.168.2.0 255.255.255.0 10.0.0.2
ip route 0.0.0.0 0.0.0.0 10.0.0.2   ! default route</pre>
<p><b>Routing dinamis</b>: router bertukar informasi rute.</p>
<ul>
<li><b>RIPv2</b>: distance vector, metrik hop count (maks 15).</li>
<li><b>OSPF</b>: link state, metrik cost, cepat konvergen, memakai <b>area</b> (area 0 = backbone).</li>
<li><b>EIGRP</b>: buatan Cisco, gabungan keduanya.</li>
</ul>
<pre>router ospf 1
network 192.168.1.0 0.0.0.255 area 0
network 10.0.0.0 0.0.0.3 area 0</pre>
<p>Bila ada beberapa sumber rute, router memilih <b>administrative distance</b> terkecil: connected 0, static 1, OSPF 110, RIP 120.</p>

**Kuis:** Pada OSPF, wildcard mask untuk jaringan 192.168.1.0/24 adalah…

- a. 255.255.255.0
- b. 0.0.0.255
- c. 0.0.0.0
- d. 255.255.255.255

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 7. VLAN & Trunking

> 🧑‍🏫 **Bu Arisa:** VLAN membagi satu switch fisik menjadi beberapa jaringan logis. Lebih aman, lebih rapi, dan broadcast tidak menyebar ke mana-mana.

<p><b>VLAN</b> (Virtual LAN) memisahkan broadcast domain di lapisan 2. Contoh: VLAN 10 untuk staf, VLAN 20 untuk tamu. Perangkat beda VLAN tidak bisa berkomunikasi tanpa router.</p>
<pre>vlan 10
name STAFF
interface fa0/1
switchport mode access
switchport access vlan 10</pre>
<ul>
<li><b>Access port</b>: membawa satu VLAN, untuk PC.</li>
<li><b>Trunk port</b>: membawa banyak VLAN antar-switch, setiap frame diberi <b>tag 802.1Q</b>. Frame VLAN native (default VLAN 1) tidak diberi tag.</li>
</ul>
<p><b>Inter-VLAN routing</b> dengan <b>router-on-a-stick</b>: satu port router dibagi menjadi subinterface, misalnya <code>g0/0.10</code> dengan <code>encapsulation dot1Q 10</code>, dan masing-masing menjadi gateway VLAN-nya. Cek dengan <code>show vlan brief</code> dan <code>show interfaces trunk</code>.</p>

**Kuis:** Port switch yang membawa beberapa VLAN sekaligus ke switch lain disebut…

- a. Access port
- b. Trunk port
- c. Console port
- d. Serial port

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

### 8. Layanan Jaringan: DHCP, NAT & ACL

> 🧑‍🏫 **Bu Arisa:** Materi terakhir: layanan yang membuat jaringan praktis dan aman, yaitu DHCP, NAT, dan ACL.

<ul>
<li><b>DHCP</b> membagikan IP, mask, gateway, dan DNS secara otomatis. Prosesnya <b>DORA</b>: Discover, Offer, Request, Acknowledge.</li>
</ul>
<pre>ip dhcp excluded-address 192.168.10.1 192.168.10.10
ip dhcp pool STAFF
network 192.168.10.0 255.255.255.0
default-router 192.168.10.1</pre>
<ul>
<li><b>NAT</b> menerjemahkan IP privat ke IP publik agar bisa ke internet. <b>PAT</b> (overload) membuat banyak PC berbagi satu IP publik.</li>
<li><b>ACL</b> menyaring paket. <b>Standar</b> (1–99) hanya melihat IP sumber, pasang dekat tujuan. <b>Extended</b> (100–199) melihat sumber, tujuan, protokol, dan port, pasang dekat sumber.</li>
</ul>
<pre>access-list 10 deny 192.168.20.0 0.0.0.255
access-list 10 permit any
interface g0/0.10
ip access-group 10 out</pre>
<p>Di akhir setiap ACL ada <b>deny any</b> implisit, jadi jangan lupa aturan <code>permit</code>.</p>

**Kuis:** Mengapa ACL di atas memerlukan baris 'access-list 10 permit any'?

- a. Agar DHCP aktif
- b. Karena di akhir ACL ada deny any implisit
- c. Agar VLAN terbentuk
- d. Untuk menyimpan konfigurasi

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

---

## Praktikum

Praktikum dikerjakan di virtual lab lewat laptop di ruang 3D yang membuka konsol cloud simulasi. Setiap langkah dicek otomatis. Ini simulasi untuk belajar; tidak ada sumber daya cloud sungguhan yang dibuat.

### P1. Merangkai LAN Sederhana

*Terbuka setelah materi 2 selesai.*

Rangkai LAN dengan satu switch dan dua PC. Pilih jenis kabel di toolbar, klik perangkat pertama lalu pilih port, kemudian klik perangkat kedua.

1. Sambungkan <b>PC1</b> dan <b>PC2</b> ke <b>SW1</b> dengan kabel yang tepat (PC ke switch = <i>straight-through</i>)
2. Atur IP <b>PC1</b> = <code>192.168.1.10</code> dan <b>PC2</b> = <code>192.168.1.11</code>, mask <code>255.255.255.0</code> (Desktop → IP Configuration)
3. Dari Command Prompt PC1, jalankan <code>ping 192.168.1.11</code> sampai mendapat <i>Reply</i>

### P2. Konfigurasi Dasar Router

*Terbuka setelah materi 5 selesai.*

Hubungkan router R1 ke LAN, lalu konfigurasi dasar: nama, password, alamat IP interface, dan simpan konfigurasi.

1. Pasang kabel <b>console</b> dari <b>PC1 RS232</b> ke <b>R1 Console</b> (cara admin mengakses router pertama kali)
2. Sambungkan <b>R1 Gi0/0</b> ke <b>SW1</b> (router ke switch = <i>straight-through</i>)
3. Di CLI R1: <code>hostname R1</code>, <code>enable secret …</code>, dan password <code>line console 0</code> + <code>login</code>
4. Beri <b>Gi0/0</b> alamat <code>192.168.1.1 255.255.255.0</code> lalu <code>no shutdown</code>
5. Isi <b>default gateway</b> PC1 dan PC2 = <code>192.168.1.1</code>, lalu dari PC1 <code>ping 192.168.1.1</code>
6. Simpan konfigurasi: <code>copy running-config startup-config</code>

### P3. Remote Akses: Telnet & SSH

*Terbuka setelah materi 5 selesai.*

Siapkan akses jarak jauh ke R1. Mulai dengan Telnet, lalu ganti ke SSH yang terenkripsi.

1. Di R1: <code>line vty 0 4</code>, beri <code>password</code> dan <code>login</code>
2. Dari PC2 jalankan <code>telnet 192.168.1.1</code> dan login sampai muncul prompt <code>R1&gt;</code>
3. Siapkan SSH: <code>ip domain-name lab.local</code>, <code>username admin secret …</code>, <code>crypto key generate rsa</code>, lalu di vty: <code>login local</code> dan <code>transport input ssh</code>
4. Dari PC1: <code>ssh -l admin 192.168.1.1</code> dan login
5. Simpan konfigurasi R1

### P4. Routing Statis

*Terbuka setelah materi 6 selesai.*

Tambahkan jaringan kedua (LAN2 = 192.168.2.0/24) di belakang R2, sambungkan R1–R2 lewat kabel serial, lalu buat rute statis di kedua router.

1. Kabel <b>serial</b> R1 <code>Se0/0/0</code> ↔ R2 <code>Se0/0/0</code>; <b>R2 Gi0/0</b> ↔ <b>SW2</b>; <b>PC3</b> ↔ <b>SW2</b>
2. IP serial: R1 <code>10.0.0.1/30</code>, R2 <code>10.0.0.2/30</code> (<code>255.255.255.252</code>), keduanya <code>no shutdown</code>
3. R2 Gi0/0 = <code>192.168.2.1/24</code>; PC3 = <code>192.168.2.10</code>, gateway <code>192.168.2.1</code>
4. Rute statis: di R1 <code>ip route 192.168.2.0 255.255.255.0 10.0.0.2</code>, di R2 ke <code>192.168.1.0/24</code> lewat <code>10.0.0.1</code>
5. Dari PC1: <code>ping 192.168.2.10</code> berhasil (coba juga <code>tracert</code>)

### P5. Routing Dinamis OSPF

*Terbuka setelah materi 6 selesai.*

Tambahkan R3 dengan LAN3 (192.168.3.0/24, PC4 langsung ke router). Ganti rute statis dengan OSPF area 0 di ketiga router.

1. Kabel serial R2 <code>Se0/0/1</code> ↔ R3 <code>Se0/0/0</code>; PC4 langsung ke <b>R3 Gi0/0</b> (PC ke router = <i>crossover</i>)
2. IP: R2 Se0/0/1 <code>10.0.0.5/30</code>, R3 Se0/0/0 <code>10.0.0.6/30</code>, R3 Gi0/0 <code>192.168.3.1/24</code>, PC4 <code>192.168.3.10</code> gw <code>192.168.3.1</code>
3. Hapus rute statis di R1 dan R2 (<code>no ip route …</code>)
4. Aktifkan <code>router ospf 1</code> di R1, R2, R3 dan iklankan semua jaringannya ke <code>area 0</code> (cek: <code>show ip ospf neighbor</code>)
5. Dari PC1: <code>ping 192.168.3.10</code> berhasil

### P6. VLAN & Trunk

*Terbuka setelah materi 7 selesai.*

Buat VLAN 10 (STAFF, 192.168.10.0/24) dan VLAN 20 (TAMU, 192.168.20.0/24) di SW1 dan SW2, lalu hubungkan kedua switch dengan trunk. PC4 dipindah dari R3 ke SW2.

1. Buat <code>vlan 10</code> (name STAFF) dan <code>vlan 20</code> (name TAMU) di <b>SW1</b> dan <b>SW2</b>
2. Pindahkan PC4 ke <b>SW2</b>. Hubungkan PC1, PC2 ke SW1 dan PC3, PC4 ke SW2
3. Port akses: PC1 & PC3 di <b>VLAN 10</b>, PC2 & PC4 di <b>VLAN 20</b> (<code>switchport mode access</code>, <code>switchport access vlan …</code>)
4. Sambungkan SW1 <code>Gi0/1</code> ↔ SW2 <code>Gi0/1</code> (switch ke switch = <i>crossover</i>) dan jadikan <code>switchport mode trunk</code> di kedua sisi
5. IP baru: PC1 <code>192.168.10.11</code>, PC3 <code>192.168.10.13</code>, PC2 <code>192.168.20.12</code>, PC4 <code>192.168.20.14</code> (mask /24)
6. Uji: PC1 <code>ping 192.168.10.13</code> berhasil, sedangkan PC1 <code>ping 192.168.20.12</code> gagal karena beda VLAN

### P7. Inter-VLAN Routing (Router-on-a-Stick)

*Terbuka setelah materi 7 selesai.*

Gunakan R1 sebagai router antar-VLAN. Satu kabel trunk dari SW1 ke R1 Gi0/0 membawa VLAN 10 dan 20, dan setiap VLAN punya subinterface sendiri.

1. Pastikan <b>R1 Gi0/0</b> tersambung ke SW1 dan port SW1 itu dijadikan <code>switchport mode trunk</code>
2. Di R1: <code>interface g0/0</code> → <code>no shutdown</code>; <code>interface g0/0.10</code> → <code>encapsulation dot1Q 10</code>, <code>ip address 192.168.10.1 255.255.255.0</code>
3. Subinterface <code>g0/0.20</code>: <code>encapsulation dot1Q 20</code>, <code>ip address 192.168.20.1 255.255.255.0</code>
4. Gateway PC: PC1 & PC3 = <code>192.168.10.1</code>, PC2 & PC4 = <code>192.168.20.1</code>
5. Uji: PC1 <code>ping 192.168.20.14</code> (PC4, beda VLAN) sekarang berhasil

### P8. Layanan Jaringan: DHCP & ACL

*Terbuka setelah materi 8 selesai.*

Jadikan R1 server DHCP untuk VLAN 10, lalu buat ACL standar agar jaringan TAMU (VLAN 20) tidak bisa mengakses jaringan STAFF (VLAN 10).

1. Di R1: <code>ip dhcp excluded-address 192.168.10.1 192.168.10.10</code>, lalu <code>ip dhcp pool STAFF</code> dengan <code>network 192.168.10.0 255.255.255.0</code> dan <code>default-router 192.168.10.1</code>
2. Ubah <b>PC3</b> ke <b>DHCP</b> (IP Configuration) sampai mendapat alamat 192.168.10.x
3. ACL standar di R1: <code>access-list 10 deny 192.168.20.0 0.0.0.255</code>, <code>access-list 10 permit any</code>, pasang di <code>g0/0.10</code> dengan <code>ip access-group 10 out</code>
4. Uji: PC2 (TAMU) <code>ping 192.168.10.11</code> harus <b>gagal</b>
5. Uji: PC3 (DHCP) <code>ping 192.168.10.11</code> tetap <b>berhasil</b>

---

[← Semua mata kuliah](../README.md) · [Kembali ke README utama](../../README.md)
