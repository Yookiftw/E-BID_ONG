import React from 'react';
import type { Tender } from '../data/mockTenders';
import { Button } from './Button';
import { MapPin, Calendar, DollarSign, ShieldCheck } from 'lucide-react';

interface TenderCardProps {
  tender: Tender;
  onSelect: (tender: Tender) => void;
}

export const TenderCard: React.FC<TenderCardProps> = ({ tender, onSelect }) => {
  return (
    <article className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 hover:border-red-900/40 hover:shadow-lg transition-all duration-200 flex flex-col justify-between group">
      <div>
        <div className="flex justify-between items-start gap-2 mb-3">
          <span className="px-2.5 py-1 bg-red-50 text-red-900 text-xs font-bold rounded-md border border-red-200/80">
            {tender.category}
          </span>
          <span className="text-xs text-slate-400 font-mono flex items-center gap-1">
            <ShieldCheck className="h-3 w-3 text-red-800" /> {tender.id}
          </span>
        </div>
        
        <h3 className="text-lg font-bold text-slate-900 mb-2 group-hover:text-red-900 transition-colors">
          {tender.title}
        </h3>
        <p className="text-slate-600 text-sm mb-4 line-clamp-2">{tender.description}</p>
        
        <div className="space-y-2 text-sm text-slate-600 mb-6 bg-slate-50 p-3 rounded-lg border border-slate-100">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-red-900" /> <span className="font-medium text-slate-800">{tender.location}</span>
          </div>
          <div className="flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-red-900" /> 
            <span>Min. Bid: <strong className="text-slate-900">Rp {tender.minBid.toLocaleString('id-ID')}</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-slate-400" /> <span className="text-xs text-slate-500">Tenggat: {tender.deadline}</span>
          </div>
        </div>
      </div>
      
      <Button 
        variant="primary" 
        onClick={() => onSelect(tender)} 
        className="w-full bg-gradient-to-r from-black to-red-950 hover:from-red-950 hover:to-black text-white border border-red-800/40 shadow-sm"
      >
        Ajukan Penawaran
      </Button>
    </article>
  );
};