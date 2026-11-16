@'
# Bukti Penyimpanan Kata Sandi dengan Fungsi Hash Lambat

* **Referensi Risiko (Tugas 1):** `TM-01` — *Spoofing (Credential Stuffing & Brute-Force Password)*
* **Status Implementasi:** Diterapkan pada modul kriptografi (`src/utils/crypto.js`) dan layanan autentikasi (`server/index.cjs`).

---

## 1. Spesifikasi Algoritma Hash Lambat

Aplikasi tidak pernah menyimpan kata sandi dalam bentuk *plaintext* maupun menggunakan fungsi hash cepat (`MD5`, `SHA-1`, `SHA-256`). Seluruh kredensial diproses menggunakan fungsi derivasi kunci lambat (**PBKDF2**):

| Parameter | Nilai Konfigurasi | Tujuan Keamanan |
| :--- | :--- | :--- |
| **Algoritma** | `PBKDF2` (*Password-Based Key Derivation Function 2*) | Memperlambat komputasi *offline brute-force* |
| **Fungsi Pseudo-Random** | `HMAC-SHA512` | Ketahanan kriptografi tinggi (512-bit) |
| **Jumlah Iterasi** | `100.000` putaran | Meningkatkan biaya waktu/CPU per percobaan tebakan |
| **Salt** | `16 byte` (128-bit) acak via `crypto.randomBytes()` (CSPRNG) | Unik per pengguna; mencegah serangan *Rainbow Table* |
| **Panjang Output (Keylen)** | `64 byte` (512-bit / 128 karakter hex) | Menghasilkan *digest* berentropi tinggi |
| **Metode Perbandingan** | `crypto.timingSafeEqual()` | Mencegah *timing attack* saat verifikasi login |

---

## 2. Potongan Kode Implementasi (`src/utils/crypto.js` & `server/index.cjs`)

```javascript
function hashPassword(password) {
  // Menghasilkan salt acak unik per pengguna menggunakan CSPRNG
  const salt = crypto.randomBytes(16).toString('hex');
  // Hashing lambat PBKDF2-SHA512 sebanyak 100.000 iterasi
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
  return { salt, hash };
}

function verifyPassword(password, salt, storedHash) {
  const derivedKey = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512');
  const originalKey = Buffer.from(storedHash, 'hex');
  if (derivedKey.length !== originalKey.length) return false;
  return crypto.timingSafeEqual(derivedKey, originalKey);
}