import React from 'react';
import { Fuel, LayoutDashboard, History, ShieldCheck } from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab }) => {
  return (
    <header className="bg-black border-b border-red-900/40 text-white sticky top-0 z-50 shadow-lg shadow-black/50">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16" aria-label="Navigasi Utama">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-br from-red-900 to-black rounded-lg border border-red-700/50 shadow-inner">
            <Fuel className="h-6 w-6 text-red-500" />
          </div>
          <div>
            <span className="font-extrabold text-lg tracking-wider block leading-none bg-gradient-to-r from-white via-slate-200 to-red-400 bg-clip-text text-transparent">
              E-BIDDING MIGAS
            </span>
            <span className="text-[10px] text-red-400 font-mono tracking-widest uppercase flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-red-500 inline" /> AES-256 Secured
            </span>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeTab === 'dashboard'
                ? 'bg-gradient-to-r from-red-950 to-red-900 text-white border border-red-700/60 shadow-md shadow-red-950/50'
                : 'text-slate-400 hover:text-white hover:bg-zinc-900'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" /> Dashboard
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeTab === 'history'
                ? 'bg-gradient-to-r from-red-950 to-red-900 text-white border border-red-700/60 shadow-md shadow-red-950/50'
                : 'text-slate-400 hover:text-white hover:bg-zinc-900'
            }`}
          >
            <History className="h-4 w-4" /> Riwayat
          </button>
        </div>
      </nav>
    </header>
  );
};