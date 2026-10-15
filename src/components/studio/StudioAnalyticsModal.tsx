import React, { useState, useMemo } from 'react';
import { useFloorPlanStore } from '../../store/floorplan-store';
import { MOCK_RESTAURANT_ANALYTICS, MOCK_TABLES_ANALYTICS } from '../../data/mock-analytics';
import { TableAnalytics } from '../../types/floorplan';
import {
  BarChart3,
  TrendingUp,
  Clock,
  Users,
  DollarSign,
  Utensils,
  Calendar,
  Search,
  ChevronRight,
  Flame,
  Award,
  PieChart,
  ArrowUpRight,
  X,
} from 'lucide-react';

interface StudioAnalyticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTableId?: string | null;
}

export const StudioAnalyticsModal: React.FC<StudioAnalyticsModalProps> = ({
  isOpen,
  onClose,
  initialTableId,
}) => {
  const { currency, venueName } = useFloorPlanStore();
  const [selectedTimeframe, setSelectedTimeframe] = useState<'today' | 'week' | 'month'>('week');
  const [searchTableQuery, setSearchTableQuery] = useState('');
  const [selectedTableDetail, setSelectedTableDetail] = useState<TableAnalytics | null>(() => {
    if (initialTableId) {
      return MOCK_TABLES_ANALYTICS.find((t) => t.tableId === initialTableId) || MOCK_TABLES_ANALYTICS[0];
    }
    return MOCK_TABLES_ANALYTICS[0];
  });

  // Multiplier for timeframe
  const tfMultiplier = selectedTimeframe === 'today' ? 0.22 : selectedTimeframe === 'month' ? 4.1 : 1.0;

  const filteredTables = useMemo(() => {
    return MOCK_TABLES_ANALYTICS.filter(
      (t) =>
        t.tableNumber.toLowerCase().includes(searchTableQuery.toLowerCase()) ||
        t.roomName.toLowerCase().includes(searchTableQuery.toLowerCase()) ||
        t.topItem.toLowerCase().includes(searchTableQuery.toLowerCase())
    );
  }, [searchTableQuery]);

  if (!isOpen) return null;

  const analytics = MOCK_RESTAURANT_ANALYTICS;
  const totalRev = (analytics.totalRevenue * tfMultiplier).toFixed(2);
  const avgCheck = analytics.averageCheckSize.toFixed(2);
  const totalGuests = Math.round(analytics.totalGuestsServed * tfMultiplier);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-fadeIn font-sans text-slate-100">
      <div className="relative w-full max-w-6xl max-h-[92vh] bg-[#141417] border border-[#27272a] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* 1. Modal Header */}
        <div className="px-6 py-4 border-b border-[#27272a] flex items-center justify-between bg-[#18181c]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-sky-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span>Statistika & Analitika Restorana</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 font-mono">
                  {venueName}
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Pregled popunjenosti, prometa po stolovima i sektorske profitabilnosti
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Timeframe Selector */}
            <div className="flex items-center bg-[#202024] p-1 rounded-xl border border-[#3f3f46]">
              {(['today', 'week', 'month'] as const).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setSelectedTimeframe(tf)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                    selectedTimeframe === tf
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tf === 'today' ? 'Danas' : tf === 'week' ? 'Zadnjih 7 dana' : 'Ovaj mjesec'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-[#27272a] hover:bg-[#3f3f46] text-slate-300 hover:text-white flex items-center justify-center transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2. Scrollable Body Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Top KPI Cards (Req 7.B) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {/* Card 1: Total Revenue */}
            <div className="bg-[#1c1c21] p-4 rounded-2xl border border-[#2d2d34] shadow-sm">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-xs font-medium">Ukupan Promet</span>
                <div className="w-7 h-7 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
              <div className="text-xl font-bold font-mono text-white">
                {totalRev} <span className="text-xs text-slate-400 font-normal">{currency}</span>
              </div>
              <div className="text-[11px] text-emerald-400 flex items-center gap-1 mt-1 font-medium">
                <TrendingUp className="w-3 h-3" />
                <span>+12.4% u odnosu na prosjek</span>
              </div>
            </div>

            {/* Card 2: Average Check */}
            <div className="bg-[#1c1c21] p-4 rounded-2xl border border-[#2d2d34] shadow-sm">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-xs font-medium">Prosječan Račun</span>
                <div className="w-7 h-7 rounded-lg bg-sky-500/10 flex items-center justify-center text-sky-400">
                  <Award className="w-4 h-4" />
                </div>
              </div>
              <div className="text-xl font-bold font-mono text-white">
                {avgCheck} <span className="text-xs text-slate-400 font-normal">{currency}</span>
              </div>
              <div className="text-[11px] text-sky-400 flex items-center gap-1 mt-1 font-medium">
                <span>Average check size</span>
              </div>
            </div>

            {/* Card 3: Seating Duration */}
            <div className="bg-[#1c1c21] p-4 rounded-2xl border border-[#2d2d34] shadow-sm">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-xs font-medium">Zadržavanje Gostiju</span>
                <div className="w-7 h-7 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <div className="text-xl font-bold font-mono text-white">
                {analytics.averageSeatingDurationMinutes}{' '}
                <span className="text-xs text-slate-400 font-normal">min</span>
              </div>
              <div className="text-[11px] text-amber-400 flex items-center gap-1 mt-1 font-medium">
                <span>Optimalno za restorane</span>
              </div>
            </div>

            {/* Card 4: Capacity Utilization */}
            <div className="bg-[#1c1c21] p-4 rounded-2xl border border-[#2d2d34] shadow-sm">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-xs font-medium">Iskoristivost</span>
                <div className="w-7 h-7 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-400">
                  <PieChart className="w-4 h-4" />
                </div>
              </div>
              <div className="text-xl font-bold font-mono text-white">
                {analytics.overallCapacityUtilizationPercent}%
              </div>
              <div className="text-[11px] text-purple-400 flex items-center gap-1 mt-1 font-medium">
                <span>Vršno opterećenje vikendom</span>
              </div>
            </div>

            {/* Card 5: Guests Served */}
            <div className="bg-[#1c1c21] p-4 rounded-2xl border border-[#2d2d34] shadow-sm">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-xs font-medium">Ukupno Gostiju</span>
                <div className="w-7 h-7 rounded-lg bg-pink-500/10 flex items-center justify-center text-pink-400">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <div className="text-xl font-bold font-mono text-white">
                {totalGuests}
              </div>
              <div className="text-[11px] text-pink-400 flex items-center gap-1 mt-1 font-medium">
                <span>Posluženi gosti</span>
              </div>
            </div>
          </div>

          {/* Charts Row: Hourly Utilization & Weekly Trends (Req 7.B) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Hourly Utilization Chart (2 cols) */}
            <div className="lg:col-span-2 bg-[#1c1c21] p-5 rounded-2xl border border-[#2d2d34]">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Clock className="w-4 h-4 text-sky-400" />
                    <span>Iskoristivost Kapaciteta po Satima (%)</span>
                  </h3>
                  <p className="text-xs text-slate-400">Vrhunci zauzetosti tokom radnog dana (10:00 - 23:00)</p>
                </div>
                <span className="text-xs font-mono text-sky-400 bg-sky-950/60 px-2 py-0.5 rounded border border-sky-800/40 font-bold">
                  Peak: 20:00h (98%)
                </span>
              </div>

              {/* Bar visualization */}
              <div className="h-44 flex items-end gap-2 pt-6 pb-2 px-1 border-b border-[#2d2d34]">
                {analytics.hourlyUtilization.map((slot) => {
                  const isPeak = slot.percentage >= 85;
                  return (
                    <div key={slot.hour} className="flex-1 flex flex-col items-center gap-1 group relative">
                      {/* Tooltip */}
                      <div className="absolute -top-7 opacity-0 group-hover:opacity-100 transition-opacity bg-black text-white text-[10px] font-mono px-1.5 py-0.5 rounded pointer-events-none whitespace-nowrap z-20 shadow">
                        {slot.hour}: {slot.percentage}%
                      </div>
                      <div className="w-full bg-[#27272f] rounded-t-md relative overflow-hidden h-32 flex items-end">
                        <div
                          className={`w-full rounded-t-md transition-all duration-500 ${
                            isPeak
                              ? 'bg-gradient-to-t from-sky-600 to-indigo-500'
                              : 'bg-gradient-to-t from-slate-700 to-slate-500'
                          }`}
                          style={{ height: `${slot.percentage}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 transform -rotate-45 origin-top-left mt-1">
                        {slot.hour.slice(0, 2)}h
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Sector Profitability (Req 7.B) */}
            <div className="bg-[#1c1c21] p-5 rounded-2xl border border-[#2d2d34] flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-1">
                  <PieChart className="w-4 h-4 text-emerald-400" />
                  <span>Najprofitabilniji Sektor</span>
                </h3>
                <p className="text-xs text-slate-400 mb-4">Usporedba prihoda po salama i zonama restorana</p>

                <div className="space-y-3">
                  {analytics.sectorProfitability.map((sec, idx) => {
                    const colors = [
                      { bg: 'bg-indigo-500', bar: 'from-indigo-600 to-sky-500', text: 'text-indigo-400' },
                      { bg: 'bg-emerald-500', bar: 'from-emerald-600 to-teal-500', text: 'text-emerald-400' },
                      { bg: 'bg-amber-500', bar: 'from-amber-600 to-orange-500', text: 'text-amber-400' },
                    ];
                    const c = colors[idx % colors.length];
                    return (
                      <div key={sec.roomName} className="p-3 rounded-xl bg-[#222228] border border-[#2d2d34]">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-bold text-white flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${c.bg}`} />
                            {sec.roomName}
                          </span>
                          <span className="font-mono text-white font-bold">
                            {(sec.revenue * tfMultiplier).toFixed(2)} {currency}
                          </span>
                        </div>
                        <div className="w-full bg-[#18181b] rounded-full h-2 overflow-hidden mb-1">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${c.bar}`}
                            style={{ width: `${sec.percentage}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px] text-slate-400">
                          <span>{sec.tableCount} stolova</span>
                          <span className={`font-bold ${c.text}`}>{sec.percentage}% ukupnog prometa</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#2d2d34] text-[11px] text-slate-400 flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-400" />
                <span>Glavna sala generiše najveći dio redovnog dnevnog prihoda.</span>
              </div>
            </div>
          </div>

          {/* Top Selling Items (Req 7.B) */}
          <div className="bg-[#1c1c21] p-5 rounded-2xl border border-[#2d2d34]">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-1">
              <Utensils className="w-4 h-4 text-amber-400" />
              <span>Top 5 Najprodavanijih Jela u Restoranu</span>
            </h3>
            <p className="text-xs text-slate-400 mb-4">Artikli koji su ostvarili najveći broj porudžbina i prihod</p>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {analytics.topSellingItems.map((item, idx) => (
                <div key={item.name} className="p-3 rounded-xl bg-[#222228] border border-[#2d2d34] flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 font-mono">
                        #{idx + 1} Best-seller
                      </span>
                      <span className="text-[10px] text-slate-400">{item.category}</span>
                    </div>
                    <h4 className="text-xs font-bold text-white line-clamp-2 mb-1">{item.name}</h4>
                  </div>
                  <div className="pt-2 border-t border-[#2d2d34] flex justify-between items-baseline mt-2 font-mono">
                    <span className="text-xs text-slate-400">{Math.round(item.count * tfMultiplier)} porcija</span>
                    <span className="text-xs font-bold text-emerald-400">
                      {(item.revenue * tfMultiplier).toFixed(2)} {currency}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Individual Table Analytics Section (Req 7.A) */}
          <div className="bg-[#1c1c21] p-5 rounded-2xl border border-[#2d2d34]">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-sky-400" />
                  <span>Statistika po Stolovima (Pojedinačna Analitika)</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Kliknite na bilo koji sto u tabeli za detaljan uvid u promet, popularnost i narudžbe
                </p>
              </div>

              {/* Table search filter */}
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Pretraži po stolu ili jelu..."
                  value={searchTableQuery}
                  onChange={(e) => setSearchTableQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-[#141417] border border-[#3f3f46] rounded-xl text-xs text-white placeholder-slate-500 outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Tables Table List (2 cols) */}
              <div className="lg:col-span-2 overflow-x-auto border border-[#2d2d34] rounded-xl max-h-96 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#18181c] text-slate-400 sticky top-0 border-b border-[#2d2d34]">
                    <tr>
                      <th className="p-3 font-semibold">Sto</th>
                      <th className="p-3 font-semibold">Sektor</th>
                      <th className="p-3 font-semibold text-right">Gostiju</th>
                      <th className="p-3 font-semibold text-right">Promet ({currency})</th>
                      <th className="p-3 font-semibold text-right">Popularnost</th>
                      <th className="p-3 font-semibold">Najtraženije Jelo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#24242b]">
                    {filteredTables.map((tbl) => {
                      const isSelected = selectedTableDetail?.tableId === tbl.tableId;
                      return (
                        <tr
                          key={tbl.tableId}
                          onClick={() => setSelectedTableDetail(tbl)}
                          className={`cursor-pointer transition ${
                            isSelected
                              ? 'bg-sky-950/40 text-white font-bold'
                              : 'hover:bg-[#23232a] text-slate-300'
                          }`}
                        >
                          <td className="p-3 font-mono font-bold text-sky-400 flex items-center gap-1.5">
                            <span>{tbl.tableNumber}</span>
                            {isSelected && <ChevronRight className="w-3.5 h-3.5 text-sky-400" />}
                          </td>
                          <td className="p-3 text-slate-400">{tbl.roomName}</td>
                          <td className="p-3 text-right font-mono">{Math.round(tbl.totalGuests * tfMultiplier)}</td>
                          <td className="p-3 text-right font-mono font-bold text-emerald-400">
                            {(tbl.totalRevenue * tfMultiplier).toFixed(2)}
                          </td>
                          <td className="p-3 text-right">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                                tbl.occupancyRatePercent >= 88
                                  ? 'bg-emerald-500/15 text-emerald-400'
                                  : tbl.occupancyRatePercent >= 80
                                  ? 'bg-sky-500/15 text-sky-400'
                                  : 'bg-amber-500/15 text-amber-400'
                              }`}
                            >
                              {tbl.occupancyRatePercent}%
                            </span>
                          </td>
                          <td className="p-3 text-slate-300 truncate max-w-[140px]">{tbl.topItem}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Table Detailed Profile Card (1 col) (Req 7.A) */}
              {selectedTableDetail ? (
                <div className="bg-[#202026] p-5 rounded-2xl border border-[#3f3f46] flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-[#2d2d34] pb-3 mb-3">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider font-mono">
                          Detaljan Profil
                        </span>
                        <h4 className="text-base font-bold text-white font-mono">
                          Sto {selectedTableDetail.tableNumber}
                        </h4>
                        <span className="text-xs text-sky-400">{selectedTableDetail.roomName}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block font-mono">Popularnost</span>
                        <span className="text-lg font-bold text-emerald-400 font-mono">
                          {selectedTableDetail.occupancyRatePercent}%
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between text-xs py-1 border-b border-[#2d2d34]">
                        <span className="text-slate-400">Ukupno gostiju:</span>
                        <span className="font-mono text-white font-bold">
                          {Math.round(selectedTableDetail.totalGuests * tfMultiplier)} osoba
                        </span>
                      </div>
                      <div className="flex justify-between text-xs py-1 border-b border-[#2d2d34]">
                        <span className="text-slate-400">Ukupan promet:</span>
                        <span className="font-mono text-emerald-400 font-bold">
                          {(selectedTableDetail.totalRevenue * tfMultiplier).toFixed(2)} {currency}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs py-1 border-b border-[#2d2d34]">
                        <span className="text-slate-400">Prosječan račun stola:</span>
                        <span className="font-mono text-white font-bold">
                          {selectedTableDetail.averageCheck.toFixed(2)} {currency}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs py-1 border-b border-[#2d2d34]">
                        <span className="text-slate-400">Dnevna rotacija (smjena):</span>
                        <span className="font-mono text-white font-bold">
                          {selectedTableDetail.turnoverRate}x
                        </span>
                      </div>

                      <div className="pt-2">
                        <span className="text-[10px] text-slate-400 block mb-1 uppercase font-mono">
                          Najpopularnije jelo / piće sa ovog stola:
                        </span>
                        <div className="p-2.5 rounded-xl bg-[#16161a] border border-[#2d2d34]">
                          <span className="text-xs font-bold text-amber-300 block">
                            {selectedTableDetail.topItem}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            Kategorija: {selectedTableDetail.topItemCategory}
                          </span>
                        </div>
                      </div>

                      {/* Mini Hourly Heatmap for this table */}
                      <div className="pt-2">
                        <span className="text-[10px] text-slate-400 block mb-1 font-mono">
                          Zauzetost po satima (10h - 23h):
                        </span>
                        <div className="grid grid-cols-7 gap-1">
                          {selectedTableDetail.hourlyOccupancy.slice(0, 14).map((rate, idx) => (
                            <div
                              key={idx}
                              className={`h-5 rounded text-[8px] flex items-center justify-center font-mono font-bold ${
                                rate >= 80
                                  ? 'bg-red-500/80 text-white'
                                  : rate >= 50
                                  ? 'bg-amber-500/80 text-white'
                                  : 'bg-emerald-500/40 text-emerald-200'
                              }`}
                              title={`${10 + idx}h: ${rate}% zauzetost`}
                            >
                              {rate}%
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-[#202026] p-5 rounded-2xl border border-[#3f3f46] flex items-center justify-center text-xs text-slate-400 text-center">
                  Izaberite sto sa liste za prikaz pojedinačne analitike.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 3. Modal Footer */}
        <div className="px-6 py-3 border-t border-[#27272a] bg-[#18181c] flex items-center justify-between text-xs text-slate-400">
          <span>Podaci se osvježavaju u realnom vremenu na osnovu zatvorenih računa i POS tiketa.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs transition shadow-md shadow-indigo-500/20"
          >
            Zatvori Analitiku
          </button>
        </div>
      </div>
    </div>
  );
};
