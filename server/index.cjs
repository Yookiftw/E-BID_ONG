const http = require('http');
const crypto = require('crypto');
const {
  TENDERS,
  sendProblem,
  bacaJson,
  validasiIdTender,
  validasiKueriTender,
  validasiTenderBaru,
  validasiTenderPatch,
} = require('./helpers.cjs');

// Slow Password Hashing: PBKDF2-HMAC-SHA512 (100.000 iterasi + salt unik)
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
  return { algorithm: 'pbkdf2-sha512', iterations: 100000, salt, hash };
}

function verifyPassword(password, salt, storedHash) {
  const derivedKey = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512');
  const originalKey = Buffer.from(storedHash, 'hex');
  if (derivedKey.length !== originalKey.length) return false;
  return crypto.timingSafeEqual(derivedKey, originalKey);
}

// Akun Dummy Khusus Pengujian (Bukan data pengguna nyata)
const TEST_USERS = {
  vendor_a: {
    id: 'vendor_a',
    role: 'vendor',
    company: 'PT Energi Nusantara',
    token: 'token-vendor-a',
    cred: hashPassword('VendorPass#2026'),
  },
  vendor_b: {
    id: 'vendor_b',
    role: 'vendor',
    company: 'PT Samudra Migas',
    token: 'token-vendor-b',
    cred: hashPassword('VendorPass#2026'),
  },
  panitia_1: {
    id: 'panitia_1',
    role: 'admin',
    company: 'Panitia Lelang Migas',
    token: 'token-admin',
    cred: hashPassword('AdminPass#2026'),
  },
};

const BIDS = [
  { tenderId: 'TDR-2026-01', ownerId: 'vendor_a', company: 'PT Energi Nusantara', ciphertext: '9f8e7d6c5b4a...encrypted' },
  { tenderId: 'TDR-2026-01', ownerId: 'vendor_b', company: 'PT Samudra Migas', ciphertext: '1a2b3c4d5e6f...encrypted' },
];

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json', ...extraHeaders });
  res.end(JSON.stringify(payload, null, 2));
}

function authenticate(req) {
  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return null;
  return Object.values(TEST_USERS).find((u) => u.token === token) || null;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const user = authenticate(req);

  // 0A & 0B. REST API Modul 8: Koleksi /api/v1/tenders (GET & POST)
  if (url.pathname === '/api/v1/tenders') {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, { Allow: 'GET, POST, OPTIONS' });
      return res.end();
    }

    if (req.method === 'GET') {
      const kueri = validasiKueriTender(url.searchParams);
      if (!kueri.success) {
        return sendProblem(res, 400, 'Bad Request', {
          detail: 'Parameter kueri tidak valid.',
          errors: kueri.errors,
        });
      }

      const { halaman, batas, kategori } = kueri.data;
      const filtered = kategori
        ? TENDERS.filter((item) => item.kategori === kategori)
        : TENDERS;

      const sorted = [...filtered].sort((a, b) => a.id.localeCompare(b.id));
      const total = sorted.length;
      const skip = (halaman - 1) * batas;
      const data = sorted.slice(skip, skip + batas);

      return sendJson(res, 200, {
        data,
        meta: { halaman, batas, total },
      });
    }

    if (req.method === 'POST') {
      const body = await bacaJson(req);
      if (!body.ok) {
        return sendProblem(res, 400, 'Bad Request', { detail: body.detail });
      }

      const hasil = validasiTenderBaru(body.data);
      if (!hasil.success) {
        return sendProblem(res, 422, 'Unprocessable Content', {
          detail: 'Data tender tidak memenuhi aturan validasi.',
          errors: hasil.errors,
        });
      }

      const duplikat = TENDERS.some(
        (t) => t.judul.toLowerCase() === hasil.data.judul.toLowerCase(),
      );
      if (duplikat) {
        return sendProblem(res, 409, 'Conflict', {
          detail: 'Judul tender sudah digunakan.',
        });
      }

      const nextNum =
        TENDERS.reduce((max, t) => {
          const match = t.id.match(/^TDR-2026-(\d+)$/);
          return match ? Math.max(max, Number(match[1])) : max;
        }, 0) + 1;

      const newTender = {
        id: `TDR-2026-${String(nextNum).padStart(2, '0')}`,
        ...hasil.data,
      };
      TENDERS.push(newTender);

      return sendJson(res, 201, newTender, {
        Location: `/api/v1/tenders/${newTender.id}`,
      });
    }

    return sendProblem(res, 405, 'Method Not Allowed', {
      detail: `Metode ${req.method} tidak diizinkan pada koleksi tenders.`,
      headers: { Allow: 'GET, POST, OPTIONS' },
    });
  }

  // 0C. REST API Modul 8: Relasi GET /api/v1/tenders/:id/bids
  const matchBids = url.pathname.match(/^\/api\/v1\/tenders\/([^/]+)\/bids$/);
  if (matchBids) {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, { Allow: 'GET, OPTIONS' });
      return res.end();
    }

    if (req.method !== 'GET') {
      return sendProblem(res, 405, 'Method Not Allowed', {
        detail: `Metode ${req.method} tidak diizinkan untuk relasi penawaran.`,
        headers: { Allow: 'GET, OPTIONS' },
      });
    }

    const tenderId = decodeURIComponent(matchBids[1]);
    const cekId = validasiIdTender(tenderId);
    if (!cekId.success) {
      return sendProblem(res, 400, 'Bad Request', {
        detail: 'Parameter ID tender tidak valid.',
        errors: cekId.errors,
      });
    }

    const tender = TENDERS.find((t) => t.id === tenderId);
    if (!tender) {
      return sendProblem(res, 404, 'Not Found', {
        detail: `Tender dengan ID ${tenderId} tidak ditemukan.`,
      });
    }

    const relasiBids = BIDS.filter((b) => b.tenderId === tenderId);
    return sendJson(res, 200, {
      tenderId: tender.id,
      judul: tender.judul,
      data: relasiBids,
      total: relasiBids.length,
    });
  }

  // 0D. REST API Modul 8: Detail /api/v1/tenders/:id (GET, PATCH, DELETE)
  const matchDetail = url.pathname.match(/^\/api\/v1\/tenders\/([^/]+)$/);
  if (matchDetail) {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, { Allow: 'GET, PATCH, DELETE, OPTIONS' });
      return res.end();
    }

    if (req.method === 'PUT') {
      return sendProblem(res, 405, 'Method Not Allowed', {
        detail: 'Metode PUT tidak diimplementasikan. Gunakan PATCH untuk perubahan parsial.',
        headers: { Allow: 'GET, PATCH, DELETE, OPTIONS' },
      });
    }

    if (!['GET', 'PATCH', 'DELETE'].includes(req.method)) {
      return sendProblem(res, 405, 'Method Not Allowed', {
        detail: `Metode ${req.method} tidak diizinkan.`,
        headers: { Allow: 'GET, PATCH, DELETE, OPTIONS' },
      });
    }

    const tenderId = decodeURIComponent(matchDetail[1]);
    const cekId = validasiIdTender(tenderId);
    if (!cekId.success) {
      return sendProblem(res, 400, 'Bad Request', {
        detail: 'Parameter ID tender tidak valid.',
        errors: cekId.errors,
      });
    }

    const index = TENDERS.findIndex((t) => t.id === tenderId);
    if (index === -1) {
      return sendProblem(res, 404, 'Not Found', {
        detail: `Tender dengan ID ${tenderId} tidak ditemukan.`,
      });
    }

    if (req.method === 'GET') {
      return sendJson(res, 200, TENDERS[index]);
    }

    if (req.method === 'PATCH') {
      const body = await bacaJson(req);
      if (!body.ok) {
        return sendProblem(res, 400, 'Bad Request', { detail: body.detail });
      }

      const hasil = validasiTenderPatch(body.data);
      if (!hasil.success) {
        return sendProblem(res, 422, 'Unprocessable Content', {
          detail: 'Data pembaruan tender tidak memenuhi aturan validasi.',
          errors: hasil.errors,
        });
      }

      if (hasil.data.judul) {
        const duplikat = TENDERS.some(
          (t, idx) => idx !== index && t.judul.toLowerCase() === hasil.data.judul.toLowerCase(),
        );
        if (duplikat) {
          return sendProblem(res, 409, 'Conflict', {
            detail: 'Judul tender sudah digunakan.',
          });
        }
      }

      TENDERS[index] = {
        ...TENDERS[index],
        ...hasil.data,
      };
      return sendJson(res, 200, TENDERS[index]);
    }

    if (req.method === 'DELETE') {
      const jumlahBid = BIDS.filter((b) => b.tenderId === tenderId).length;
      if (jumlahBid > 0) {
        return sendProblem(res, 409, 'Conflict', {
          detail: `Tender ${tenderId} tidak dapat dihapus karena masih memiliki ${jumlahBid} penawaran (bid) berelasi.`,
        });
      }

      TENDERS.splice(index, 1);
      res.writeHead(204);
      return res.end();
    }
  }

  // 1. Endpoint Login (Verifikasi Slow Hash PBKDF2)
  if (req.method === 'POST' && url.pathname === '/api/login') {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      try {
        const { username, password } = JSON.parse(body || '{}');
        const target = TEST_USERS[username];
        if (!target || !password || !verifyPassword(password, target.cred.salt, target.cred.hash)) {
          return sendJson(res, 401, { status: 'DENY', message: 'Kredensial tidak valid' });
        }
        return sendJson(res, 200, {
          status: 'ALLOW',
          role: target.role,
          token: target.token,
        });
      } catch {
        return sendJson(res, 400, { status: 'DENY', message: 'Format JSON tidak valid' });
      }
    });
    return;
  }

  // 2. Endpoint Audit Logs (Khusus Role: admin) - Mitigasi TM-06
  if (req.method === 'GET' && url.pathname === '/api/admin/audit-logs') {
    if (!user) return sendJson(res, 401, { status: 'DENY', message: 'Unauthenticated (Guest ditolak)' });
    if (user.role !== 'admin') return sendJson(res, 403, { status: 'DENY', message: 'Forbidden: Hanya role admin' });
    return sendJson(res, 200, {
      status: 'ALLOW',
      logs: ['[AUDIT] Tender TDR-2026-01 dibuka', '[AUDIT] Verifikasi integritas AES-256-GCM OK'],
    });
  }

  // 3. Endpoint Submit Bid (Khusus Role: vendor) - Mitigasi TM-06 & TM-01
  if (req.method === 'POST' && url.pathname === '/api/bids') {
    if (!user) return sendJson(res, 401, { status: 'DENY', message: 'Unauthenticated: Login wajib untuk mengajukan bid' });
    if (user.role !== 'vendor') return sendJson(res, 403, { status: 'DENY', message: 'Forbidden: Hanya peserta tender (vendor)' });
    return sendJson(res, 201, { status: 'ALLOW', message: `Bid berhasil dicatat untuk ${user.company}` });
  }

  // 4. Endpoint Lihat Bid per Vendor (Anti-IDOR) - Mitigasi TM-06
  if (req.method === 'GET' && url.pathname.startsWith('/api/bids/')) {
    const targetOwnerId = url.pathname.replace('/api/bids/', '');
    if (!user) return sendJson(res, 401, { status: 'DENY', message: 'Unauthenticated' });
    if (user.role !== 'admin' && user.id !== targetOwnerId) {
      return sendJson(res, 403, { status: 'DENY', message: 'Forbidden (IDOR Ditolak): Tidak boleh melihat bid kompetitor' });
    }
    const filtered = BIDS.filter((b) => b.ownerId === targetOwnerId);
    return sendJson(res, 200, { status: 'ALLOW', data: filtered });
  }

  // 5. Endpoint Bukti Hash Lambat (Redacted / Tanpa Data Pengguna Nyata)
  if (req.method === 'GET' && url.pathname === '/api/security/hash-proof') {
    const sample = TEST_USERS.vendor_a.cred;
    return sendJson(res, 200, {
      accountType: 'dummy-test-account',
      algorithm: sample.algorithm,
      iterations: sample.iterations,
      keyLengthBytes: 64,
      digest: 'sha512',
      saltSample: sample.salt.slice(0, 8) + '...[REDACTED]',
      hashSample: sample.hash.slice(0, 16) + '...[REDACTED]',
    });
  }

  return sendJson(res, 404, { message: 'Endpoint tidak ditemukan' });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`E-Bidding Security API aktif di http://localhost:${PORT}`);
});