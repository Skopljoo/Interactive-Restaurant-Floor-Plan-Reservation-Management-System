import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { CanvasTable } from '../../types/floorplan';
import { useFloorPlanStore } from '../../store/floorplan-store';
import { QrCode, Smartphone, Printer, Copy, Check, X, ExternalLink, Utensils } from 'lucide-react';

interface GuestQrModalProps {
  table: CanvasTable | null;
  isOpen: boolean;
  onClose: () => void;
  onLaunchSimulator: (table: CanvasTable) => void;
}

export const GuestQrModal: React.FC<GuestQrModalProps> = ({
  table,
  isOpen,
  onClose,
  onLaunchSimulator,
}) => {
  const { venueName } = useFloorPlanStore();
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!table || !isOpen) return;

    // Build the direct table ordering link (works in dev and production)
    const baseUrl = typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://app.restolayout.com';
    const targetUrl = `${baseUrl}?table=${table.id}`;

    QRCode.toDataURL(targetUrl, {
      width: 400,
      margin: 2,
      color: {
        dark: '#071933',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'H',
    })
      .then((url) => setQrDataUrl(url))
      .catch((err) => console.error('Failed to generate QR code', err));
  }, [table, isOpen]);

  if (!isOpen || !table) return null;

  const baseUrl = typeof window !== 'undefined'
    ? `${window.location.origin}${window.location.pathname}`
    : 'https://app.restolayout.com';
  const targetUrl = `${baseUrl}?table=${table.id}`;

  const handleCopyLink = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn print:p-0 print:bg-white">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-sm w-full p-6 text-center shadow-2xl relative print:border-none print:shadow-none print:bg-white print:p-0">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition print:hidden"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Printable Standee Card */}
        <div id="printable-qr-card" className="bg-white p-6 rounded-2xl shadow-xl border border-slate-200 text-slate-900 flex flex-col items-center">
          <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white text-lg font-bold mb-2 shadow-md">
            <Utensils className="w-5 h-5 text-white" />
          </div>
          <span className="text-xs uppercase font-extrabold tracking-widest text-blue-900">
            {venueName || 'RESTOLAYOUT GOURMET'}
          </span>
          <h3 className="text-2xl font-black tracking-tight text-slate-900 mt-0.5">
            STO {table.tableNumber}
          </h3>
          <p className="text-[11px] text-slate-500 mb-4 font-medium">
            Skenirajte za pregled digitalnog menija i naručivanje
          </p>

          {/* Real Scannable QR Code */}
          <div className="w-52 h-52 bg-white p-2 rounded-xl shadow-inner border border-slate-200 flex items-center justify-center">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR kod za Sto ${table.tableNumber}`}
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-slate-400">
                <QrCode className="w-16 h-16 animate-pulse" />
                <span className="text-[10px] mt-2">Generisanje QR koda...</span>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center gap-2 text-[10px] text-slate-600 font-mono bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200">
            <span>Usmjerite kameru telefona</span>
          </div>
        </div>

        {/* Direct URL Display & Copy */}
        <div className="mt-4 p-2.5 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-left print:hidden">
          <div className="overflow-hidden mr-2">
            <span className="text-[9px] uppercase font-bold text-slate-500 block">
              Direktni URL Link za Gost Meni
            </span>
            <p className="text-[11px] font-mono text-sky-400 truncate">
              {targetUrl}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyLink}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition flex-shrink-0"
            title="Kopiraj link"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>

        {/* Action Buttons */}
        <div className="mt-5 grid grid-cols-2 gap-2 print:hidden">
          <button
            type="button"
            onClick={() => {
              onLaunchSimulator(table);
              onClose();
            }}
            className="py-2.5 px-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition border border-blue-500/50 flex items-center justify-center gap-1.5"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Otvori Meni</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Printaj Karticu</span>
          </button>
        </div>
      </div>
    </div>
  );
};
