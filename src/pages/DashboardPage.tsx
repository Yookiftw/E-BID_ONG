import React, { useState } from 'react';
import type { Tender } from '../data/mockTenders';
import { MOCK_TENDERS } from '../data/mockTenders';
import { TenderCard } from '../components/TenderCard';
import { Search, Filter, ShieldAlert, Layers, Building2, Lock } from 'lucide-react';

interface DashboardProps {
  onSelectTender: (tender: Tender) => void;
}

export const DashboardPage: React.FC<DashboardProps> = ({ onSelectTender }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [sortBy, setSortBy] = useState<'default' | 'minBidAsc' | 'minBidDesc'>('default');

  // Filter & Search Logic
  const filteredTenders = MOCK_TENDERS.filter((tender) => {
    const matchesSearch = tender.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          tender.location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'Semua' || tender.category === selectedCategory;
    return matchesSearch && matchesCategory;
  }).sort((a, b) => {
    if (sortBy === 'minBidAsc') return a.minBid - b.minBid;
    if (sortBy === 'minBidDesc') return b.minBid - a.minBid;
    return 0;
  });

  const totalNilaiTender = MOCK_TENDERS.reduce((acc, item) => acc + item.minBid, 0);

  return (
    <section className="space-y-8">
      {/* HERO SECTION: Gradient Black to Maroon */}
      <div className="relative overflow-hidden bg-gradient-to-br from-black via-stone-950 to-red-950 text-white p-8 sm:p-10 rounded-2xl border border-red-900/30 shadow-2xl">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-red-900/20 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-950/80 border border-red-800/50 text-red-300 text-xs font-mono">
            <Lock className="h-3.5 w-3.5 text-red-400" /> Platform Pengadaan B2B Terenkripsi
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-red-200 bg-clip-text text-transparent">
            Portal E-Bidding Logistik & Wilayah Kerja Migas
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            Sistem pelelangan transparan dengan perlindungan enkripsi *end-to-end* untuk nilai penawaran. Menjaga kerahasiaan antar kompetitor secara mutlak selama sesi bidding berlangsung.
          </p>
        </div>

        {/* Live Stats Bar */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-red-900/40">
          <div className="flex items-center gap-3 bg-black/40 p-3.5 rounded-xl border border-red-950/80 backdrop-blur-sm">
            <Layers className="h-8 w-8 text-red-500 p-1.5 bg-red-950/60 rounded-lg" />
            <div>
              <p className="text-xs text-slate-400 font-medium">Tender Aktif</p>
              <p className="text-lg font-bold text-white">{MOCK_TENDERS.length} Wilayah / Alat</p>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-black/40 p-3.5 rounded-xl border border-red-950/80 backdrop-blur-sm">
            <Building2 className="h-8 w-8 text-red-500 p-1.5 bg-red-950/60 rounded-lg" />
            <div>
              <p className="text-xs text-slate-400 font-medium">Total Akumulasi Min. Bid</p>
              <p className="text-lg font-bold text-white">Rp {(totalNilaiTender / 1e9).toFixed(1)} Miliar</p>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-black/40 p-3.5 rounded-xl border border-red-950/80 backdrop-blur-sm">
            <ShieldAlert className="h-8 w-8 text-red-500 p-1.5 bg-red-950/60 rounded-lg" />
            <div>
              <p className="text-xs text-slate-400 font-medium">Status Keamanan</p>
              <p className="text-lg font-bold text-emerald-400 flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span> AES-GCM Active
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* SEARCH, FILTER & SORTING BAR */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center">
        {/* Search Input */}
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Cari tender atau lokasi..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-900/50"
          />
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Filter className="h-4 w-4 text-red-900" />
            <span className="font-medium">Kategori:</span>
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-900/50 bg-white"
          >
            <option value="Semua">Semua Kategori</option>
            <option value="Logistik">Logistik</option>
            <option value="Alat Berat">Alat Berat</option>
            <option value="Wilayah Kerja (WK)">Wilayah Kerja (WK)</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}

            className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-900/50 bg-white"
          >
            <option value="default">Urutkan: Default</option>
            <option value="minBidAsc">Min. Bid: Terendah</option>
            <option value="minBidDesc">Min. Bid: Tertinggi</option>
          </select>
        </div>
      </div>

      {/* CATALOG GRID */}
      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-slate-900">Daftar Sesi Bidding Aktif</h2>
          <span className="text-xs text-slate-500 font-mono">
            Menampilkan {filteredTenders.length} dari {MOCK_TENDERS.length} tender
          </span>
        </div>

        {filteredTenders.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-xl border border-slate-200 text-slate-500">
            Tidak ada tender yang sesuai dengan pencarian atau filter Anda.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTenders.map((tender) => (
              <TenderCard key={tender.id} tender={tender} onSelect={onSelectTender} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};