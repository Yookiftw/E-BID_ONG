@'
# Dokumentasi Hardening Container (`app` dan `db`)

* **Referensi Risiko (Tugas 1):**
  * `TM-06` (*Elevation of Privilege*): Mitigasi melalui eksekusi pengguna non-root, penghapusan seluruh *Linux capabilities* (`cap_drop: ALL`), `no-new-privileges:true`, dan *read-only root filesystem*.
  * `TM-07` (*Spoofing Koneksi Internal DB*): Mitigasi melalui isolasi jaringan Docker internal (`internal: true`) serta penutupan publikasi port host pada layanan `app` dan `db`.

---

## Matriks Kontrol Keamanan Container

| Aspek Hardening | Layanan `app` (`ebid-app`) | Layanan `db` (`ebid-db`) | Status |
| :--- | :--- | :--- | :--- |
| **Pengguna Non-Root** | `appuser` (`UID 1001`) | `postgres` (`UID 70`) | **PASS** |
| **Linux Capabilities** | `cap_drop: [ALL]` | `cap_drop: [ALL]` | **PASS** |
| **Privilege Escalation** | `no-new-privileges:true` | `no-new-privileges:true` | **PASS** |
| **Filesystem** | `read_only: true` + `tmpfs /tmp` | Volume terisolasi `pgdata` | **PASS** |
| **Publikasi Port Host** | Tidak dipublikasikan (`expose` internal `3000`) | Tidak dipublikasikan (`expose` internal `5432`) | **PASS** |
| **Isolasi Jaringan** | Bridge internal (`internal: true`) | Bridge internal (`internal: true`) | **PASS** |
'@ | Set-Content -Encoding UTF8 security\container-hardening.md