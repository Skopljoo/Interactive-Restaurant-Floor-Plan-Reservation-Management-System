import React, { useState } from 'react';
import { useFloorPlanStore } from '../../store/floorplan-store';
import { Building2, Compass, Sparkles, PlusCircle, CheckCircle2, X } from 'lucide-react';

interface VenueSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const VenueSetupModal: React.FC<VenueSetupModalProps> = ({ isOpen, onClose }) => {
  const { venueName, venueType, currency, setupNewVenue } = useFloorPlanStore();

  const [name, setName] = useState(venueName || 'Moj Novi Restoran');
  const [type, setType] = useState(venueType || 'Restoran & Lounge');
  const [curr, setCurr] = useState(currency || 'KM');
  const [startChoice, setStartChoice] = useState<'scratch' | 'demo'>('scratch');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setupNewVenue(name.trim() || 'Moj Restoran', type, curr, startChoice === 'scratch');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative overflow-hidden">
        {/* Architectural grid background accent */}
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-start justify-between mb-5 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 border border-blue-400/40 flex items-center justify-center text-white font-mono font-bold text-xs">
              [RESTO]
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">
                Unos i Konfiguracija Objekta
              </h2>
              <p className="text-xs text-slate-400">
                Podesite profil vašeg restorana i započnite arhitektonski nacrt
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 relative z-10">
          {/* Venue Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Naziv Ugostiteljskog Objekta
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="npr. Restoran Gradac, Caffe Bar & Pizzeria"
                className="w-full bg-slate-950 border border-slate-700 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 font-medium transition"
              />
            </div>
          </div>

          {/* Venue Type & Currency */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Tip Objekta
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-blue-500 rounded-xl px-3 py-2.5 text-sm text-white font-medium"
              >
                <option value="Restoran & Pizzeria">Restoran & Pizzeria</option>
                <option value="Lounge Bar & Klub">Lounge Bar & Klub</option>
                <option value="Kafić & Bistro">Kafić & Bistro</option>
                <option value="Konoba & Etno Selo">Konoba & Etno Selo</option>
                <option value="Hotel & Sala za Bankete">Hotel & Sala za Bankete</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Valuta Cijena
              </label>
              <select
                value={curr}
                onChange={(e) => setCurr(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-blue-500 rounded-xl px-3 py-2.5 text-sm text-white font-medium"
              >
                <option value="KM">KM (BAM)</option>
                <option value="€">EUR (€)</option>
                <option value="din">RSD (din)</option>
                <option value="$">USD ($)</option>
              </select>
            </div>
          </div>

          {/* Creation Mode Choice */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Kako želite kreirati tlocrt?
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Scratch Option */}
              <div
                onClick={() => setStartChoice('scratch')}
                className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between ${
                  startChoice === 'scratch'
                    ? 'bg-blue-600/15 border-blue-500 ring-2 ring-blue-500/30'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-mono font-bold px-2 py-0.5 bg-slate-800 rounded text-sky-400">
                      [OD NULE]
                    </span>
                    {startChoice === 'scratch' && (
                      <CheckCircle2 className="w-4 h-4 text-blue-400" />
                    )}
                  </div>
                  <strong className="block text-sm text-white font-bold">
                    Skiciraj od nule
                  </strong>
                  <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                    Prazno arhitektonsko platno. Samostalno postavite zidove, stolove, šank i POS kasu po mjeri.
                  </p>
                </div>
                <span className="inline-block mt-3 text-[10px] font-mono uppercase bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded font-bold w-fit">
                  Za Vlasnike (Preporučeno)
                </span>
              </div>

              {/* Demo Option */}
              <div
                onClick={() => setStartChoice('demo')}
                className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between ${
                  startChoice === 'demo'
                    ? 'bg-blue-600/15 border-blue-500 ring-2 ring-blue-500/30'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-mono font-bold px-2 py-0.5 bg-slate-800 rounded text-slate-300">
                      [OGLEDNI ŠABLON]
                    </span>
                    {startChoice === 'demo' && (
                      <CheckCircle2 className="w-4 h-4 text-blue-400" />
                    )}
                  </div>
                  <strong className="block text-sm text-white font-bold">
                    Učitaj ogledni šablon
                  </strong>
                  <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                    Gotov tlocrt sa 16 stolova, unutrašnjom salom, ljetnom terasom i centralnim šankom.
                  </p>
                </div>
                <span className="inline-block mt-3 text-[10px] font-mono uppercase bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-bold w-fit">
                  Brzi Pregled
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex gap-3">
            <button
              type="submit"
              className="flex-1 py-3 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition border border-blue-500/50 flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {startChoice === 'scratch'
                  ? 'Započni Skiciranje Restorana'
                  : 'Primijeni i Učitaj Objekat'}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition"
            >
              Zatvori
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
