import React, { useState } from 'react';
import type { Tender } from '../data/mockTenders';
import { InputField } from '../components/InputField';
import { Button } from '../components/Button';
import { ArrowLeft, Lock, ShieldCheck, KeyRound, Cpu } from 'lucide-react';

interface TenderDetailProps {
  tender: Tender;
  onBack: () => void;
  onSubmitBid: (bidData: { tenderId: string; companyName: string; amount: number }) => void;
}

export const TenderDetailPage: React.FC<TenderDetailProps> = ({ tender, onBack, onSubmitBid }) => {
  const [companyName, setCompanyName] = useState('');
  const [bidAmount, setBidAmount] = useState('');
  const [errors, setErrors] = useState<{ companyName?: string; bidAmount?: string }>({});

  // Simulasi string Ciphertext visual secara otomatis
  const simulatedCiphertext = bidAmount && !isNaN(Number(bidAmount))
    ? `enc_gcm_256:${Array.from(bidAmount).map(c => (c.charCodeAt(0) * 7).toString(16)).join('')}a8f901c37b4e`
    : 'Menunggu masukan angka penawaran...';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: { companyName?: string; bidAmount?: string } = {};

    if (!companyName.trim()) {
      newErrors.companyName = 'Nama Perusahaan wajib diisi.';
    }

    const numericAmount = Number(bidAmount);
    if (!bidAmount) {
      newErrors.bidAmount = 'Nilai penawaran wajib diisi.';
    } else if (isNaN(numericAmount) || numericAmount <= 0) {
      newErrors.bidAmount = 'Nilai penawaran harus berupa angka positif.';
    } else if (numericAmount < tender.minBid) {
      newErrors.bidAmount = `Nilai penawaran minimal Rp ${tender.minBid.toLocaleString('id-ID')}.`;
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onSubmitBid({
      tenderId: tender.id,
      companyName,
      amount: numericAmount,
    });
  };

  return (
    <section className="max-w-3xl mx-auto space-y-6">
      <Button variant="secondary" onClick={onBack} className="flex items-center gap-2 hover:bg-slate-200">
        <ArrowLeft className="h-4 w-4" /> Kembali ke Dashboard
      </Button>

      {/* HEADER DETAIL TENDER */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex justify-between items-start gap-4">
          <span className="px-3 py-1 bg-red-950 text-red-200 text-xs font-bold rounded-md border border-red-800">
            {tender.category}
          </span>
          <span className="text-xs text-slate-500 font-mono">ID: {tender.id}</span>
        </div>
        
        <h1 className="text-2xl font-extrabold text-slate-900">{tender.title}</h1>
        <p className="text-slate-600 leading-relaxed">{tender.description}</p>
        
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-stone-900 text-white rounded-xl text-sm border border-red-900/30">
          <div>
            <p className="text-xs text-slate-400">Lokasi Blok</p>
            <p className="font-semibold text-slate-100">{tender.location}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Batas Minimal Bid</p>
            <p className="font-semibold text-red-400">Rp {tender.minBid.toLocaleString('id-ID')}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Tenggat Sesi</p>
            <p className="font-semibold text-slate-100">{tender.deadline}</p>
          </div>
        </div>
      </div>

      {/* FORMULIR PENAWARAN TERENKRIPSI */}
      <form onSubmit={handleSubmit} className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-red-950 rounded-lg border border-red-800">
              <Lock className="h-5 w-5 text-red-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Formulir Penawaran Terenkripsi</h2>
              <p className="text-xs text-slate-500">Nilai yang Anda masukkan otomatis dienkripsi di sisi klien.</p>
            </div>
          </div>
          <ShieldCheck className="h-6 w-6 text-emerald-600 hidden sm:block" />
        </div>

        <InputField
          id="companyName"
          label="Nama Perusahaan / Kontraktor B2B"
          placeholder="PT. Energi Nusantara Utama"
          value={companyName}
          onChange={(e) => setCompanyName(e.target.value)}
          error={errors.companyName}
        />

        <InputField
          id="bidAmount"
          label="Nilai Penawaran Resmi (IDR)"
          type="number"
          placeholder={tender.minBid.toString()}
          value={bidAmount}
          onChange={(e) => setBidAmount(e.target.value)}
          error={errors.bidAmount}
        />

        {/* Real-time Crypto Simulation Box */}
        <div className="p-4 bg-black rounded-xl border border-red-900/50 space-y-2">
          <div className="flex items-center justify-between text-xs text-red-400 font-mono">
            <span className="flex items-center gap-1"><Cpu className="h-3.5 w-3.5" /> Client-Side Encryption Preview</span>
            <span className="flex items-center gap-1"><KeyRound className="h-3.5 w-3.5" /> AES-256-GCM</span>
          </div>
          <div className="font-mono text-xs text-slate-300 break-all bg-zinc-950 p-2.5 rounded border border-zinc-800">
            {simulatedCiphertext}
          </div>
          <p className="text-[11px] text-slate-400 italic">
            *Nilai penawaran asli disembunyikan dan hanya dapat didekripsi oleh Panitia Pelelangan setelah sesi ditutup.
          </p>
        </div>

        <Button 
          type="submit" 
          variant="primary" 
          className="w-full py-3 bg-gradient-to-r from-black via-stone-950 to-red-950 hover:from-red-950 hover:to-black text-white font-bold rounded-xl border border-red-800/50 shadow-lg"
        >
          Kirim Penawaran Terenkripsi
        </Button>
      </form>
    </section>
  );
};