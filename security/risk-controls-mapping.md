# Pemetaan Kontrol Keamanan (Tugas 2) ke Register Risiko (Tugas 1)

## 1. Matriks Keterkaitan Kontrol dengan ID Risiko Tugas 1

| Kategori Kontrol (Tugas 2) | Implementasi Teknis | ID Risiko Tugas 1 | Bukti Artefak |
| :--- | :--- | :--- | :--- |
| **Kontrol Akses (RBAC)** | Pemisahan peran `guest`, `vendor`, dan `admin` serta pencegahan IDOR pada endpoint API (`4` uji positif & `4` uji negatif) | `TM-06` (*Elevation of Privilege*), `TM-04` (*Info Disclosure*) | `security/access-tests.md`, `server/index.cjs` |
| **Autentikasi & Password Hashing** | Penyimpanan kata sandi dengan fungsi hash lambat `PBKDF2-HMAC-SHA512` (`100.000` iterasi, salt acak 16-byte CSPRNG, `timingSafeEqual`) | `TM-01` (*Spoofing / Credential Stuffing*) | `src/utils/crypto.js`, `security/password-hash-proof.md` |
| **System Hardening VM (OS & SSH)** | Penonaktifan login kata sandi SSH (`PasswordAuthentication no`), penolakan login root (`PermitRootLogin no`), UFW firewall, sysctl kernel hardening, dan indeks Lynis $\ge 70$ | `TM-01` (*Spoofing / Brute-Force*), `TM-07` (*Spoofing Koneksi Internal*) | `lynis-before.txt`, `lynis-after.txt` |
| **Container Hardening (`app` & `db`)** | Eksekusi proses sebagai pengguna non-root (`UID 1001` & `UID 70`), `cap_drop: [ALL]`, `no-new-privileges:true`, `read_only: true`, serta isolasi jaringan internal tanpa publikasi port host | `TM-06` (*Elevation of Privilege*), `TM-07` (*Spoofing Koneksi Internal DB*) | `Dockerfile`, `docker-compose.yml`, `security/container-hardening.md` |
| **Vulnerability Scan & SBOM** | Pemindaian Trivy sebelum dan sesudah remediasi ke `node:22-alpine` (`CRITICAL: 0`) serta pembuatan CycloneDX SBOM | `TM-06` (*Elevation of Privilege*), `TM-04` (*Info Disclosure*) | `image-scan-before.txt`, `image-scan-after.txt`, `sbom.cdx.json`, `security/vulnerability-report.md` |

---

## 2. Deskripsi Lingkungan Uji (Untuk Demonstrasi)
* **Sistem Operasi Host & VM Audit:** Windows 11 + WSL2 Ubuntu (lingkungan *system hardening* OS, OpenSSH Server, UFW, dan audit Lynis).
* **Runtime Aplikasi & Database:** Docker Engine dengan jaringan internal terisolasi (`ebid_internal`, `internal: true`):
  * Layanan `app` (`ebid-app`): Node.js 22 Alpine, berjalan sebagai pengguna non-root `appuser` (`UID 1001`), mendengarkan port internal `3000` (tidak dipublikasikan ke host).
  * Layanan `db` (`ebid-db`): PostgreSQL 16 Alpine, berjalan sebagai pengguna non-root `postgres` (`UID 70`), mendengarkan port internal `5432` (tidak dipublikasikan ke host).
* **Alat Pengujian & Pemindaian:** `curl.exe` (pengujian HTTP RBAC positif/negatif), `Lynis` (audit hardening OS), dan `Aqua Trivy` (pemindaian kerentanan image & pembuatan CycloneDX SBOM).
