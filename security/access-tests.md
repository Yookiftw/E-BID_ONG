# Matriks Kontrol Akses & Hasil Pengujian (`E-Bidding Migas`)

## 1. Akun Uji (Dummy Accounts)
> Seluruh kredensial di bawah ini merupakan akun dummy khusus pengujian lingkungan lokal/staging dan tidak memuat data pengguna nyata.

| Peran (`Role`) | ID Akun Uji | Perusahaan | Keterangan |
| :--- | :--- | :--- | :--- |
| `guest` | - | - | Pengguna anonim tanpa token autentikasi |
| `vendor` | `vendor_a` | PT Energi Nusantara | Peserta tender sah |
| `vendor` | `vendor_b` | PT Samudra Migas | Peserta tender kompetitor (untuk uji IDOR) |
| `admin` | `panitia_1` | Panitia Lelang Migas | Administrator / Panitia tender |

---

## 2. Matriks Kontrol Akses (RBAC)

| ID Kontrol | Peran (`Role`) | Resource / Endpoint | Aksi | Keputusan Seharusnya | Referensi Risiko (Tugas 1) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `AC-01` | `admin` | `/api/admin/audit-logs` | `GET` | `ALLOW` (`200`) | `TM-06` (Elevation of Privilege) |
| `AC-02` | `vendor` | `/api/bids` | `POST` | `ALLOW` (`201`) | `TM-06` (Elevation of Privilege) |
| `AC-03` | `vendor` (`vendor_a`) | `/api/bids/vendor_a` | `GET` | `ALLOW` (`200`) | `TM-06` (Manipulasi Parameter ID) |
| `AC-04` | `vendor` | `/api/login` (kredensial valid) | `POST` | `ALLOW` (`200`) | `TM-01` (Spoofing / Credential) |
| `AC-05` | `vendor` | `/api/admin/audit-logs` | `GET` | `DENY` (`403`) | `TM-06` (Elevation of Privilege) |
| `AC-06` | `vendor` (`vendor_a`) | `/api/bids/vendor_b` | `GET` | `DENY` (`403`) | `TM-06` (IDOR / Kebocoran Bid) |
| `AC-07` | `guest` | `/api/bids` | `POST` | `DENY` (`401`) | `TM-01` & `TM-04` (Akses Tanpa Sesi) |
| `AC-08` | `guest` | `/api/login` (password salah) | `POST` | `DENY` (`401`) | `TM-01` (Credential Stuffing) |

---

## 3. Hasil Pengujian (4 Uji Positif vs 4 Uji Negatif)

### A. Uji Positif (Akses Sah)
1. **`[AC-01]` Admin membaca log audit sistem (`GET /api/admin/audit-logs`)**
   * **Expected:** `200 OK` | **Actual:** `200 OK` — **PASS**
2. **`[AC-02]` Vendor mengajukan penawaran lelang (`POST /api/bids`)**
   * **Expected:** `201 Created` | **Actual:** `201 Created` — **PASS**
3. **`[AC-03]` Vendor melihat riwayat bid miliknya sendiri (`GET /api/bids/vendor_a`)**
   * **Expected:** `200 OK` | **Actual:** `200 OK` — **PASS**
4. **`[AC-04]` Login dengan kredensial akun uji valid (`POST /api/login`)**
   * **Expected:** `200 OK` | **Actual:** `200 OK` — **PASS**

### B. Uji Negatif (Akses Tidak Sah)
1. **`[AC-05]` Vendor mencoba mengakses endpoint admin (`GET /api/admin/audit-logs`)**
   * **Expected:** `403 Forbidden` | **Actual:** `403 Forbidden` — **PASS**
2. **`[AC-06]` Vendor_A mencoba melihat data bid milik Vendor_B / IDOR (`GET /api/bids/vendor_b`)**
   * **Expected:** `403 Forbidden` | **Actual:** `403 Forbidden` — **PASS**
3. **`[AC-07]` Guest tanpa token mencoba mengirim penawaran (`POST /api/bids`)**
   * **Expected:** `401 Unauthorized` | **Actual:** `401 Unauthorized` — **PASS**
4. **`[AC-08]` Percobaan login menggunakan kata sandi salah (`POST /api/login`)**
   * **Expected:** `401 Unauthorized` | **Actual:** `401 Unauthorized` — **PASS**

### Ringkasan
* **Jumlah Uji Positif:** 4 (100% PASS)
* **Jumlah Uji Negatif:** 4 (100% PASS) — *Rasio 1:1 terpenuhi*
