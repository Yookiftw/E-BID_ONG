const KATEGORI_VALID = ['hulu', 'hilir', 'logistik', 'energi'];
const STATUS_VALID = ['OPEN', 'CLOSED'];

// 5 Data dummy Tender (TDR-2026-01 berelasi dengan BIDS di index.cjs)
const TENDERS = [
  {
    id: 'TDR-2026-01',
    judul: 'Pengadaan Pipa Subsea Blok Natuna',
    kategori: 'hulu',
    hps: 15000000000,
    status: 'OPEN',
  },
  {
    id: 'TDR-2026-02',
    judul: 'Jasa Inspeksi Kilang Balikpapan',
    kategori: 'hilir',
    hps: 8500000000,
    status: 'OPEN',
  },
  {
    id: 'TDR-2026-03',
    judul: 'Sewa Kapal Supply Offshore Java Sea',
    kategori: 'logistik',
    hps: 12000000000,
    status: 'OPEN',
  },
  {
    id: 'TDR-2026-04',
    judul: 'Audit Sistem SCADA & Kriptografi Pipa Gas',
    kategori: 'energi',
    hps: 4200000000,
    status: 'CLOSED',
  },
  {
    id: 'TDR-2026-05',
    judul: 'Pengadaan Katup Tekanan Tinggi Wellhead',
    kategori: 'hulu',
    hps: 6750000000,
    status: 'OPEN',
  },
];

// Helper RFC 9457 Problem Details (application/problem+json)
function sendProblem(res, status, title, options = {}) {
  const payload = {
    type: options.type || `https://httpstatuses.com/${status}`,
    title,
    status,
    ...(options.detail ? { detail: options.detail } : {}),
    ...(options.errors ? { errors: options.errors } : {}),
    ...(options.headers ? {} : {}),
  };
  res.writeHead(status, {
    'Content-Type': 'application/problem+json',
    ...(options.headers || {}),
  });
  res.end(JSON.stringify(payload, null, 2));
}

// Helper membaca dan mem-parse JSON body (menangani JSON rusak -> 400)
function bacaJson(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      if (!raw || !raw.trim()) {
        return resolve({
          ok: false,
          detail: 'Body permintaan tidak boleh kosong dan harus berupa JSON valid.',
        });
      }
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return resolve({
            ok: false,
            detail: 'Body JSON harus berupa objek.',
          });
        }
        return resolve({ ok: true, data: parsed });
      } catch {
        return resolve({
          ok: false,
          detail: 'Format JSON tidak valid atau rusak.',
        });
      }
    });
    req.on('error', () => {
      resolve({ ok: false, detail: 'Gagal membaca body permintaan.' });
    });
  });
}

// Validasi format ID path parameter (contoh valid: TDR-2026-01)
function validasiIdTender(id) {
  if (typeof id !== 'string' || !/^TDR-\d{4}-\d{2,}$/.test(id)) {
    return {
      success: false,
      errors: {
        id: ['Format ID tender tidak valid. Gunakan pola TDR-YYYY-NN (contoh: TDR-2026-01).'],
      },
    };
  }
  return { success: true, id };
}

// Validasi parameter kueri GET /api/v1/tenders
function validasiKueriTender(searchParams) {
  const errors = {};

  const rawHalaman = searchParams.get('halaman');
  let halaman = 1;
  if (rawHalaman !== null && rawHalaman !== '') {
    if (!/^\d+$/.test(rawHalaman) || Number(rawHalaman) < 1) {
      errors.halaman = ['Parameter halaman harus bilangan bulat positif (>= 1).'];
    } else {
      halaman = Number(rawHalaman);
    }
  }

  const rawBatas = searchParams.get('batas');
  let batas = 10;
  if (rawBatas !== null && rawBatas !== '') {
    if (!/^\d+$/.test(rawBatas) || Number(rawBatas) < 1 || Number(rawBatas) > 50) {
      errors.batas = ['Parameter batas harus bilangan bulat antara 1 sampai 50.'];
    } else {
      batas = Number(rawBatas);
    }
  }

  const rawKategori = searchParams.get('kategori');
  let kategori = undefined;
  if (rawKategori !== null && rawKategori !== '') {
    if (!KATEGORI_VALID.includes(rawKategori)) {
      errors.kategori = [`Kategori harus salah satu dari: ${KATEGORI_VALID.join(', ')}.`];
    } else {
      kategori = rawKategori;
    }
  }

  if (Object.keys(errors).length > 0) {
    return { success: false, errors };
  }

  return { success: true, data: { halaman, batas, kategori } };
}

// Validasi body POST /api/v1/tenders
function validasiTenderBaru(body) {
  const errors = {};

  if (typeof body.judul !== 'string' || body.judul.trim().length < 5) {
    errors.judul = ['Judul tender wajib diisi (minimal 5 karakter).'];
  }

  if (typeof body.kategori !== 'string' || !KATEGORI_VALID.includes(body.kategori)) {
    errors.kategori = [`Kategori wajib dipilih dari: ${KATEGORI_VALID.join(', ')}.`];
  }

  if (typeof body.hps !== 'number' || !Number.isFinite(body.hps) || body.hps <= 0) {
    errors.hps = ['HPS wajib berupa angka positif lebih dari 0.'];
  }

  let status = 'OPEN';
  if (body.status !== undefined) {
    if (typeof body.status !== 'string' || !STATUS_VALID.includes(body.status)) {
      errors.status = [`Status harus salah satu dari: ${STATUS_VALID.join(', ')}.`];
    } else {
      status = body.status;
    }
  }

  if (Object.keys(errors).length > 0) {
    return { success: false, errors };
  }

  return {
    success: true,
    data: {
      judul: body.judul.trim(),
      kategori: body.kategori,
      hps: body.hps,
      status,
    },
  };
}

// Validasi body PATCH /api/v1/tenders/:id (parsial, tolak body kosong {})
function validasiTenderPatch(body) {
  const errors = {};
  const updates = {};
  const allowedFields = ['judul', 'kategori', 'hps', 'status'];

  const unknownFields = Object.keys(body).filter((k) => !allowedFields.includes(k));
  if (unknownFields.length > 0) {
    errors._fields = [`Field tidak dikenali: ${unknownFields.join(', ')}.`];
  }

  if (body.judul !== undefined) {
    if (typeof body.judul !== 'string' || body.judul.trim().length < 5) {
      errors.judul = ['Judul tender harus berupa teks minimal 5 karakter.'];
    } else {
      updates.judul = body.judul.trim();
    }
  }

  if (body.kategori !== undefined) {
    if (typeof body.kategori !== 'string' || !KATEGORI_VALID.includes(body.kategori)) {
      errors.kategori = [`Kategori harus salah satu dari: ${KATEGORI_VALID.join(', ')}.`];
    } else {
      updates.kategori = body.kategori;
    }
  }

  if (body.hps !== undefined) {
    if (typeof body.hps !== 'number' || !Number.isFinite(body.hps) || body.hps <= 0) {
      errors.hps = ['HPS harus berupa angka positif lebih dari 0.'];
    } else {
      updates.hps = body.hps;
    }
  }

  if (body.status !== undefined) {
    if (typeof body.status !== 'string' || !STATUS_VALID.includes(body.status)) {
      errors.status = [`Status harus salah satu dari: ${STATUS_VALID.join(', ')}.`];
    } else {
      updates.status = body.status;
    }
  }

  if (Object.keys(errors).length === 0 && Object.keys(updates).length === 0) {
    errors._body = ['Minimal satu field (judul, kategori, hps, atau status) harus diisi.'];
  }

  if (Object.keys(errors).length > 0) {
    return { success: false, errors };
  }

  return { success: true, data: updates };
}

module.exports = {
  TENDERS,
  KATEGORI_VALID,
  STATUS_VALID,
  sendProblem,
  bacaJson,
  validasiIdTender,
  validasiKueriTender,
  validasiTenderBaru,
  validasiTenderPatch,
};