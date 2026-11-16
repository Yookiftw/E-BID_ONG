const http = require('http');
const crypto = require('crypto');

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

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(payload, null, 2));
}

function authenticate(req) {
  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return null;
  return Object.values(TEST_USERS).find((u) => u.token === token) || null;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const user = authenticate(req);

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
