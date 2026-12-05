<!-- Dibuat otomatis oleh tools/build-materi.mjs dari js/courses.js. Jangan diedit langsung. -->
# JK302 · Jaringan Komputer

> Belajar jaringan komputer dari kabel sampai routing, lalu praktik merangkai kabel dan mengonfigurasi router & switch ala Cisco lewat laptop di lab jaringan.

| Kode | Pengajar | Ruang 3D | Materi | Praktikum | Buka di lab |
|---|---|---|---|---|---|
| JK302 | Bu Arisa | Lab Jaringan | 9 | 9 | [▶ Kelas](https://arisa-maker.github.io/arisa-lab/#kelas-jaringan-komputer) · [▶ Praktikum](https://arisa-maker.github.io/arisa-lab/#praktikum-jaringan-komputer) |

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
| 9 | [Jaringan Nirkabel (WiFi)](#9-jaringan-nirkabel-wifi) | ✔ |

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
| P9 | [Jaringan WiFi dengan Access Point](#p9-jaringan-wifi-dengan-access-point) | Materi 9 | 5 |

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
<p>Perangkat di lab ini mengikuti yang dijual di pasaran: router <b>Cisco 1941</b> dengan modul serial <b>HWIC-2T</b>, switch <b>Cisco Catalyst 2960-24TT-L</b>, PC <b>Dell OptiPlex 7010</b>, access point <b>TP-Link EAP225</b>, kabel <b>Belden Cat6</b>, kabel console <b>Cisco CAB-CONSOLE-RJ45</b>, dan kabel serial <b>Cisco Smart Serial – V.35</b>. Lihat bentuknya di tombol 🔧 Fisik dan 📦 Katalog pada Simulator Jaringan.</p>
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

### 9. Jaringan Nirkabel (WiFi)

> 🧑‍🏫 **Bu Arisa:** Materi terakhir: jaringan tanpa kabel. Kita kenali standar WiFi, access point, dan cara mengamankannya.

<p><b>WLAN</b> (WiFi) memakai gelombang radio sesuai standar <b>IEEE 802.11</b>: 802.11n (WiFi 4), 802.11ac (WiFi 5), dan 802.11ax (WiFi 6).</p>
<ul>
<li><b>Pita frekuensi</b>: 2,4 GHz (jangkauan jauh, lebih padat; kanal yang tidak saling tumpang tindih adalah 1, 6, 11) dan 5 GHz (lebih cepat, jangkauan lebih pendek).</li>
<li><b>Access point (AP)</b> menjembatani klien nirkabel ke jaringan kabel. Contoh di pasaran: <b>TP-Link Omada EAP225</b>, Ubiquiti UniFi, Cisco Aironet/Catalyst. AP biasanya mendapat daya lewat kabel LAN (<b>PoE</b>).</li>
<li><b>Wireless router</b> rumahan menggabungkan router, switch, AP, dan DHCP dalam satu perangkat; di kantor fungsi itu dipisah.</li>
<li><b>SSID</b> adalah nama jaringan WiFi. Keamanan: <b>WPA2-PSK</b> (password bersama, minimal 8 karakter) atau <b>WPA3</b>; untuk kantor dipakai WPA2/WPA3-Enterprise dengan akun per pengguna.</li>
</ul>
<p>AP tidak membagikan IP. Klien WiFi tetap meminta IP ke server <b>DHCP</b> di jaringannya, misalnya router.</p>

**Kuis:** Di pita 2,4 GHz, kanal mana saja yang tidak saling tumpang tindih?

- a. 1, 2, 3
- b. 1, 6, 11
- c. 36, 40, 44
- d. Semua kanal sama saja

<sub>Jawab kuisnya di virtual lab untuk membuka materi berikutnya.</sub>

---

## Praktikum

Praktikum dikerjakan di virtual lab lewat laptop di ruang 3D yang membuka konsol cloud simulasi. Setiap langkah dicek otomatis. Ini simulasi untuk belajar; tidak ada sumber daya cloud sungguhan yang dibuat.

### P1. Merangkai LAN Sederhana

*Terbuka setelah materi 2 selesai.*

Rangkai LAN dengan satu switch dan dua PC. Pilih jenis kabel di toolbar, klik perangkat pertama lalu pilih port, kemudian klik perangkat kedua.

1. Pilih kabel <b>Straight-through</b> di toolbar, lalu sambungkan <b>PC1 Fa0 → SW1 Fa0/1</b> dan <b>PC2 Fa0 → SW1 Fa0/2</b>.<br><small>💡 PC dan switch adalah perangkat berbeda jenis, jadi memakai kabel UTP straight-through (T568B di kedua ujung).</small>
2. Klik <b>PC1</b> → tab <b>Desktop</b> → <b>IP Configuration</b> → pilih Static, isi IPv4 Address <code>192.168.1.10</code> dan Subnet Mask <code>255.255.255.0</code>. Ulangi untuk <b>PC2</b> dengan <code>192.168.1.11</code>.<br><small>💡 Dua PC hanya bisa saling bicara langsung bila berada di jaringan yang sama (192.168.1.x dengan mask yang sama).</small>
3. Buka <b>PC1</b> → Desktop → <b>Command Prompt</b>, ketik:<br><code>ping 192.168.1.11</code><br><small>💡 ping mengirim paket ICMP. Bila muncul Reply from 192.168.1.11, kabel dan IP sudah benar.</small>

### P2. Konfigurasi Dasar Router

*Terbuka setelah materi 5 selesai.*

Hubungkan router R1 ke LAN, lalu konfigurasi dasar: nama, password, alamat IP interface, dan simpan konfigurasi.

1. Pilih kabel <b>Console</b>, sambungkan <b>PC1 RS232</b> ke port <b>Console R1</b>.<br><small>💡 Router baru belum punya IP, jadi admin mengaksesnya pertama kali lewat kabel console biru muda.</small>
2. Pilih kabel <b>Straight-through</b>, sambungkan <b>R1 Gi0/0 → SW1 Fa0/24</b>.<br><small>💡 Router dan switch berbeda jenis, jadi memakai straight-through.</small>
3. Klik <b>R1</b> (tab CLI), lalu ketik baris per baris:<br><code>enable</code><br><code>configure terminal</code><br><code>hostname R1</code><br><code>enable secret kelas123</code><br><code>line console 0</code><br><code>password cisco123</code><br><code>login</code><br><code>end</code><br><small>💡 hostname memberi nama router; enable secret membuat password (terenkripsi) untuk masuk mode admin; password + login di line console 0 membuat akses lewat kabel console wajib memakai password. Password boleh diganti.</small>
4. Masih di CLI R1, beri alamat pada port yang menuju SW1:<br><code>configure terminal</code><br><code>interface g0/0</code><br><code>ip address 192.168.1.1 255.255.255.0</code><br><code>no shutdown</code><br><code>end</code><br><small>💡 Port router mati secara bawaan. no shutdown menyalakannya, dan 192.168.1.1 akan menjadi gateway bagi PC di LAN ini.</small>
5. Di IP Configuration <b>PC1</b> dan <b>PC2</b>, isi Default Gateway <code>192.168.1.1</code>. Lalu dari Command Prompt PC1:<br><code>ping 192.168.1.1</code><br><small>💡 Default gateway adalah pintu keluar PC menuju jaringan lain, yaitu alamat router.</small>
6. Simpan konfigurasi R1 (tekan Enter saat ditanya nama file):<br><code>copy running-config startup-config</code><br><small>💡 running-config hanya ada di RAM dan hilang saat router mati. Perintah ini menyalinnya ke NVRAM.</small>

### P3. Remote Akses: Telnet & SSH

*Terbuka setelah materi 5 selesai.*

Siapkan akses jarak jauh ke R1. Mulai dengan Telnet, lalu ganti ke SSH yang terenkripsi.

1. Di CLI R1, siapkan akses jarak jauh:<br><code>configure terminal</code><br><code>line vty 0 4</code><br><code>password remote123</code><br><code>login</code><br><code>end</code><br><small>💡 VTY adalah jalur login lewat jaringan (Telnet/SSH). 0 4 berarti 5 sesi sekaligus.</small>
2. Dari Command Prompt <b>PC2</b>:<br><code>telnet 192.168.1.1</code>lalu masukkan password VTY sampai muncul prompt <code>R1&gt;</code>. Ketik <code>exit</code> untuk keluar.<br><small>💡 Telnet mengirim semua data, termasuk password, tanpa enkripsi.</small>
3. Ganti Telnet dengan SSH yang terenkripsi. Di CLI R1:<br><code>configure terminal</code><br><code>ip domain-name lab.local</code><br><code>username admin secret rahasia123</code><br><code>crypto key generate rsa</code><br><code>1024</code><br><code>line vty 0 4</code><br><code>login local</code><br><code>transport input ssh</code><br><code>end</code><br><small>💡 SSH butuh nama domain dan kunci RSA. login local memakai akun username; transport input ssh menolak Telnet.</small>
4. Dari Command Prompt <b>PC1</b>:<br><code>ssh -l admin 192.168.1.1</code>lalu masukkan password akun admin.<br><small>💡 -l admin artinya login sebagai user admin.</small>
5. Simpan konfigurasi R1:<br><code>copy running-config startup-config</code>

### P4. Routing Statis

*Terbuka setelah materi 6 selesai.*

Tambahkan jaringan kedua (LAN2 = 192.168.2.0/24) di belakang R2, sambungkan R1–R2 lewat kabel serial, lalu buat rute statis di kedua router.

1. Pasang kabel: <b>Serial</b> R1 Se0/0/0 → R2 Se0/0/0; <b>Straight-through</b> R2 Gi0/0 → SW2 Fa0/24; <b>Straight-through</b> PC3 Fa0 → SW2 Fa0/1.<br><small>💡 Kabel serial (Smart Serial – V.35) mensimulasikan link WAN antar kota.</small>
2. Beri IP link serial. Di R1:<br><code>configure terminal</code><br><code>interface s0/0/0</code><br><code>ip address 10.0.0.1 255.255.255.252</code><br><code>no shutdown</code><br><code>end</code>Di R2 (masuk dulu dengan <code>enable</code>):<br><code>configure terminal</code><br><code>interface s0/0/0</code><br><code>ip address 10.0.0.2 255.255.255.252</code><br><code>no shutdown</code><br><code>end</code><br><small>💡 Mask /30 (255.255.255.252) hanya punya 2 alamat host, pas untuk link antar dua router.</small>
3. Di R2:<br><code>configure terminal</code><br><code>interface g0/0</code><br><code>ip address 192.168.2.1 255.255.255.0</code><br><code>no shutdown</code><br><code>end</code>Lalu PC3: IP <code>192.168.2.10</code>, mask <code>255.255.255.0</code>, gateway <code>192.168.2.1</code>.
4. Ajari kedua router jalan ke LAN seberang. Di R1:<br><code>configure terminal</code><br><code>ip route 192.168.2.0 255.255.255.0 10.0.0.2</code><br><code>end</code>Di R2:<br><code>configure terminal</code><br><code>ip route 192.168.1.0 255.255.255.0 10.0.0.1</code><br><code>end</code><br><small>💡 Format: ip route [jaringan tujuan] [mask] [next hop]. Cek hasilnya dengan show ip route (rute bertanda S).</small>
5. Dari Command Prompt PC1:<br><code>ping 192.168.2.10</code><br><code>tracert 192.168.2.10</code><br><small>💡 tracert memperlihatkan router yang dilewati paket: 192.168.1.1 lalu 10.0.0.2.</small>

### P5. Routing Dinamis OSPF

*Terbuka setelah materi 6 selesai.*

Tambahkan R3 dengan LAN3 (192.168.3.0/24, PC4 langsung ke router). Ganti rute statis dengan OSPF area 0 di ketiga router.

1. Pasang <b>Serial</b> R2 Se0/0/1 → R3 Se0/0/0, dan <b>Crossover</b> PC4 Fa0 → R3 Gi0/0.<br><small>💡 PC langsung ke router memakai crossover karena keduanya sama-sama perangkat ujung (bukan switch).</small>
2. Di R2:<br><code>configure terminal</code><br><code>interface s0/0/1</code><br><code>ip address 10.0.0.5 255.255.255.252</code><br><code>no shutdown</code><br><code>end</code>Di R3:<br><code>enable</code><br><code>configure terminal</code><br><code>interface s0/0/0</code><br><code>ip address 10.0.0.6 255.255.255.252</code><br><code>no shutdown</code><br><code>interface g0/0</code><br><code>ip address 192.168.3.1 255.255.255.0</code><br><code>no shutdown</code><br><code>end</code>PC4: IP <code>192.168.3.10</code>, mask <code>255.255.255.0</code>, gateway <code>192.168.3.1</code>.
3. Hapus rute statis agar routing diambil alih OSPF. Di R1:<br><code>configure terminal</code><br><code>no ip route 192.168.2.0 255.255.255.0 10.0.0.2</code><br><code>end</code>Di R2:<br><code>configure terminal</code><br><code>no ip route 192.168.1.0 255.255.255.0 10.0.0.1</code><br><code>end</code><br><small>💡 Awalan no membatalkan perintah konfigurasi.</small>
4. Aktifkan OSPF. Di R1:<br><code>configure terminal</code><br><code>router ospf 1</code><br><code>network 192.168.1.0 0.0.0.255 area 0</code><br><code>network 10.0.0.0 0.0.0.3 area 0</code><br><code>end</code>Di R2:<br><code>configure terminal</code><br><code>router ospf 1</code><br><code>network 192.168.2.0 0.0.0.255 area 0</code><br><code>network 10.0.0.0 0.0.0.3 area 0</code><br><code>network 10.0.0.4 0.0.0.3 area 0</code><br><code>end</code>Di R3:<br><code>configure terminal</code><br><code>router ospf 1</code><br><code>network 192.168.3.0 0.0.0.255 area 0</code><br><code>network 10.0.0.4 0.0.0.3 area 0</code><br><code>end</code>Cek di R2: <code>show ip ospf neighbor</code>.<br><small>💡 network [alamat] [wildcard] area 0 mengiklankan jaringan itu ke tetangga OSPF. Wildcard adalah kebalikan mask: 0.0.0.255 untuk /24, 0.0.0.3 untuk /30.</small>
5. Dari Command Prompt PC1:<br><code>ping 192.168.3.10</code><br><small>💡 Rute ke 192.168.3.0 dipelajari otomatis lewat OSPF (tanda O di show ip route).</small>

### P6. VLAN & Trunk

*Terbuka setelah materi 7 selesai.*

Buat VLAN 10 (STAFF, 192.168.10.0/24) dan VLAN 20 (TAMU, 192.168.20.0/24) di SW1 dan SW2, lalu hubungkan kedua switch dengan trunk. PC4 dipindah dari R3 ke SW2.

1. Di CLI <b>SW1</b>, lalu ulangi di <b>SW2</b>:<br><code>enable</code><br><code>configure terminal</code><br><code>vlan 10</code><br><code>name STAFF</code><br><code>vlan 20</code><br><code>name TAMU</code><br><code>end</code><br><small>💡 VLAN memecah satu switch fisik menjadi beberapa jaringan terpisah.</small>
2. Dengan ✂️ Cabut lepaskan kabel PC4 dari R3, lalu pasang <b>Straight-through</b> PC4 Fa0 → SW2 Fa0/2. Pastikan PC1 (Fa0/1), PC2 (Fa0/2) di SW1 dan PC3 (Fa0/1) di SW2.
3. Masukkan port ke VLAN. Di SW1 dan juga di SW2 (port Fa0/1 = PC1/PC3, Fa0/2 = PC2/PC4):<br><code>configure terminal</code><br><code>interface f0/1</code><br><code>switchport mode access</code><br><code>switchport access vlan 10</code><br><code>interface f0/2</code><br><code>switchport mode access</code><br><code>switchport access vlan 20</code><br><code>end</code><br><small>💡 Port akses hanya membawa satu VLAN, cocok untuk port yang ke PC. Cek dengan show vlan brief.</small>
4. Pasang <b>Crossover</b> SW1 Gi0/1 → SW2 Gi0/1, lalu di SW1 dan SW2:<br><code>configure terminal</code><br><code>interface g0/1</code><br><code>switchport mode trunk</code><br><code>end</code><br><small>💡 Trunk membawa banyak VLAN dalam satu kabel dengan memberi tag 802.1Q pada setiap frame.</small>
5. Ubah IP di IP Configuration (mask <code>255.255.255.0</code>): PC1 <code>192.168.10.11</code>, PC3 <code>192.168.10.13</code>, PC2 <code>192.168.20.12</code>, PC4 <code>192.168.20.14</code>.<br><small>💡 Setiap VLAN biasanya memakai subnet IP sendiri.</small>
6. Dari Command Prompt PC1:<br><code>ping 192.168.10.13</code><br><code>ping 192.168.20.12</code>Yang pertama berhasil (sama-sama VLAN 10, lewat trunk), yang kedua gagal karena beda VLAN.

### P7. Inter-VLAN Routing (Router-on-a-Stick)

*Terbuka setelah materi 7 selesai.*

Gunakan R1 sebagai router antar-VLAN. Satu kabel trunk dari SW1 ke R1 Gi0/0 membawa VLAN 10 dan 20, dan setiap VLAN punya subinterface sendiri.

1. <b>R1 Gi0/0</b> sudah tersambung ke <b>SW1 Fa0/24</b> sejak praktikum 2. Jadikan port itu trunk di SW1:<br><code>configure terminal</code><br><code>interface f0/24</code><br><code>switchport mode trunk</code><br><code>end</code><br><small>💡 Router perlu menerima frame dari kedua VLAN lewat satu kabel.</small>
2. Di R1 buat subinterface untuk VLAN 10:<br><code>configure terminal</code><br><code>no router ospf 1</code><br><code>interface g0/0</code><br><code>no ip address</code><br><code>no shutdown</code><br><code>interface g0/0.10</code><br><code>encapsulation dot1Q 10</code><br><code>ip address 192.168.10.1 255.255.255.0</code><br><code>end</code><br><small>💡 Satu port fisik dibagi menjadi subinterface virtual; encapsulation dot1Q 10 berarti subinterface ini melayani frame bertag VLAN 10.</small>
3. Lanjutkan untuk VLAN 20:<br><code>configure terminal</code><br><code>interface g0/0.20</code><br><code>encapsulation dot1Q 20</code><br><code>ip address 192.168.20.1 255.255.255.0</code><br><code>end</code>
4. Isi Default Gateway: PC1 dan PC3 = <code>192.168.10.1</code>, PC2 dan PC4 = <code>192.168.20.1</code>.<br><small>💡 Gateway tiap VLAN adalah subinterface router di VLAN itu.</small>
5. Dari Command Prompt PC1:<br><code>ping 192.168.20.14</code><br><small>💡 Sekarang berhasil karena router meneruskan paket antar-VLAN (inter-VLAN routing).</small>

### P8. Layanan Jaringan: DHCP & ACL

*Terbuka setelah materi 8 selesai.*

Jadikan R1 server DHCP untuk VLAN 10, lalu buat ACL standar agar jaringan TAMU (VLAN 20) tidak bisa mengakses jaringan STAFF (VLAN 10).

1. Jadikan R1 server DHCP untuk VLAN 10:<br><code>configure terminal</code><br><code>ip dhcp excluded-address 192.168.10.1 192.168.10.10</code><br><code>ip dhcp pool STAFF</code><br><code>network 192.168.10.0 255.255.255.0</code><br><code>default-router 192.168.10.1</code><br><code>end</code><br><small>💡 excluded-address mencadangkan alamat .1 sampai .10 agar tidak dibagikan; pool berisi rentang alamat dan gateway untuk klien.</small>
2. Buka <b>PC3</b> → Desktop → IP Configuration → pilih <b>DHCP</b>. PC3 akan mendapat alamat 192.168.10.x secara otomatis.<br><small>💡 Proses DHCP: Discover, Offer, Request, Acknowledge (DORA).</small>
3. Blokir jaringan TAMU masuk ke STAFF. Di R1:<br><code>configure terminal</code><br><code>access-list 10 deny 192.168.20.0 0.0.0.255</code><br><code>access-list 10 permit any</code><br><code>interface g0/0.10</code><br><code>ip access-group 10 out</code><br><code>end</code><br><small>💡 ACL dibaca dari atas; di akhir ada deny any tersembunyi, jadi permit any wajib. out berarti diperiksa saat paket keluar ke VLAN 10.</small>
4. Dari Command Prompt PC2 (VLAN TAMU):<br><code>ping 192.168.10.11</code>Hasilnya harus <b>gagal</b> karena diblokir ACL.
5. Dari Command Prompt PC3:<br><code>ping 192.168.10.11</code>Hasilnya tetap <b>berhasil</b> karena PC3 berada di VLAN STAFF yang sama.

### P9. Jaringan WiFi dengan Access Point

*Terbuka setelah materi 9 selesai.*

Access point TP-Link EAP225 dipasang ke switch dengan kabel LAN. Laptop ThinkPad tersambung tanpa kabel lalu mendapat IP dari DHCP router.

1. Pasang <b>Straight-through</b> AP1 ETH/PoE (Gi0) → <b>SW1 Fa0/3</b>, lalu masukkan port itu ke VLAN 10 di SW1:<br><code>configure terminal</code><br><code>interface f0/3</code><br><code>switchport mode access</code><br><code>switchport access vlan 10</code><br><code>end</code><br><small>💡 AP adalah perangkat ujung seperti PC, jadi kabelnya straight-through. Di dunia nyata AP mendapat listrik dari switch PoE lewat kabel yang sama.</small>
2. Klik <b>AP1</b> → tab <b>Config</b>. Isi SSID <code>LAB-JK</code>, Authentication <b>WPA2-PSK</b>, PSK Pass Phrase minimal 8 karakter (mis. <code>jaringan2026</code>), tekan Enter.<br><small>💡 SSID adalah nama jaringan yang terlihat di laptop. WPA2-PSK mengenkripsi lalu lintas WiFi dengan password bersama.</small>
3. Klik <b>LAPTOP1</b> → Desktop → <b>PC Wireless</b>. Pilih <code>LAB-JK</code>, isi password, lalu <b>Connect</b>.
4. Di LAPTOP1 → Desktop → IP Configuration pilih <b>DHCP</b> sampai mendapat alamat <code>192.168.10.x</code>.<br><small>💡 Permintaan DHCP laptop lewat AP, switch, trunk, lalu sampai ke pool STAFF di R1.</small>
5. Dari Command Prompt LAPTOP1:<br><code>ping 192.168.10.11</code>Laptop WiFi dan PC1 berkabel kini satu jaringan.

---

[← Semua mata kuliah](../README.md) · [Kembali ke README utama](../../README.md)
