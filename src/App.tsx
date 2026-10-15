import React, { useEffect, useState, useMemo } from 'react';
import { useFloorPlanStore } from './store/floorplan-store';
import {
  MOCK_RESTAURANT,
  MOCK_FLOOR,
  MOCK_LAYOUT_STANDARD,
  MOCK_TABLES,
  MOCK_TABLE_STATES,
} from './data/mock-floorplan';
import { InteractiveFloorCanvas } from './components/canvas/InteractiveFloorCanvas';
import { StudioTitleBar } from './components/studio/StudioTitleBar';
import { StudioRibbonBar } from './components/studio/StudioRibbonBar';
import { StudioStatusBar } from './components/studio/StudioStatusBar';
import { StudioPropertiesPanel } from './components/studio/StudioPropertiesPanel';
import { StudioAnalyticsModal } from './components/studio/StudioAnalyticsModal';
import { TableStatusModal } from './components/staff/TableStatusModal';
import { GuestTableExperience } from './components/guest/GuestTableExperience';
import { VenueSetupModal } from './components/onboarding/VenueSetupModal';
import { GuestQrModal } from './components/guest/GuestQrModal';
import { CanvasTable } from './types/floorplan';

export default function App() {
  const {
    initializeFloor,
    venueName,
    currency,
    tables,
    tableStates,
    selectedTableId,
    setSelectedTable,
    isEditorMode,
    isOnboardingOpen,
    setIsOnboardingOpen,
    blueprintTheme,
    addCommandLog,
  } = useFloorPlanStore();

  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0, z: 0 });
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [isAnalyticsOpen, setIsAnalyticsOpen] = useState(false);
  const [selectedQrTable, setSelectedQrTable] = useState<CanvasTable | null>(null);
  const [guestSimulatorTable, setGuestSimulatorTable] = useState<CanvasTable | null>(null);

  // Initialize floor plan data on load
  useEffect(() => {
    initializeFloor(
      MOCK_RESTAURANT.id,
      MOCK_FLOOR,
      MOCK_LAYOUT_STANDARD,
      MOCK_TABLES,
      MOCK_TABLE_STATES
    );

    if (typeof window !== 'undefined') {
      const hasOnboarded = localStorage.getItem('restolayout_has_onboarded');
      if (!hasOnboarded) {
        setIsOnboardingOpen(true);
        localStorage.setItem('restolayout_has_onboarded', 'true');
      }
    }
  }, [initializeFloor, setIsOnboardingOpen]);

  // Global F11 key shortcut for authentic fullscreen toggling
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F11') {
        e.preventDefault();
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else {
          document.exitFullscreen().catch(() => {});
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Check URL query string for ?table=tbl-xxx to launch Guest Experience directly
  useEffect(() => {
    if (typeof window !== 'undefined' && tables.length > 0) {
      const urlParams = new URLSearchParams(window.location.search);
      const tableIdFromUrl = urlParams.get('table');
      if (tableIdFromUrl) {
        const found = tables.find(
          (t) => t.id === tableIdFromUrl || t.tableNumber.toLowerCase() === tableIdFromUrl.toLowerCase()
        );
        if (found) {
          setGuestSimulatorTable(found);
        }
      }
    }
  }, [tables]);

  // Table click handling: Selects table and opens staff inspector if in monitor mode
  const handleTableClick = (table: CanvasTable) => {
    setSelectedTable(table.id);
    if (!isEditorMode) {
      setIsStaffModalOpen(true);
    }
  };

  // Export Canvas to PNG
  const handleExportPng = () => {
    const svgElem = document.getElementById('resto-floor-canvas-svg') as SVGSVGElement | null;
    if (!svgElem) return;

    try {
      const serializer = new XMLSerializer();
      let source = serializer.serializeToString(svgElem);

      if (!source.match(/^<svg[^>]+xmlns="http\:\/\/www\.w3\.org\/2000\/svg"/)) {
        source = source.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
      }

      const svgBlob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();

      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = svgElem.clientWidth || 1400;
        canvas.height = svgElem.clientHeight || 850;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = blueprintTheme === 'blueprint' ? '#071933' : blueprintTheme === 'black-white' ? '#ffffff' : '#141417';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0);

          const pngUrl = canvas.toDataURL('image/png');
          const downloadLink = document.createElement('a');
          const safeName = (venueName || 'restoran').toLowerCase().replace(/[^a-z0-9]/g, '_');
          downloadLink.href = pngUrl;
          downloadLink.download = `${safeName}_plan.png`;
          document.body.appendChild(downloadLink);
          downloadLink.click();
          document.body.removeChild(downloadLink);
          addCommandLog('EXPORT: Tlocrt uspješno izvezen u PNG sliku.', 'info');
        }
        URL.revokeObjectURL(url);
      };

      img.src = url;
    } catch (err) {
      console.error('PNG export error:', err);
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#141417] text-[#cccccc] font-sans select-none antialiased">
      {/* 1. Plan Editor Studio Title Bar (Brand, Multi-Room Tabs, Theme Switcher, Live Switch) */}
      <StudioTitleBar
        onOpenVenueSetup={() => setIsOnboardingOpen(true)}
        onOpenAnalytics={() => setIsAnalyticsOpen(true)}
        onOpenGuestSimulator={() => {
          if (tables.length > 0) {
            const table = tables.find((t) => t.id === selectedTableId) || tables[0];
            setGuestSimulatorTable(table);
          }
        }}
      />

      {/* 2. Ribbon Toolbar (Home, Insert, Annotate, Parametric, View, Manage, Import/Export, Live) */}
      <StudioRibbonBar
        onOpenQrModal={() => {
          const t = tables.find((item) => item.id === selectedTableId) || tables[0];
          if (t) setSelectedQrTable(t);
        }}
        onOpenGuestSimulator={() => {
          if (tables.length > 0) {
            const table = tables.find((t) => t.id === selectedTableId) || tables[0];
            setGuestSimulatorTable(table);
          }
        }}
        onOpenStaffMonitor={() => setIsStaffModalOpen(true)}
        onOpenAnalytics={() => setIsAnalyticsOpen(true)}
        onExportPng={handleExportPng}
      />

      {/* 3. Main Center Workspace: Drawing Area Canvas + Properties Palette */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Drawing Area (Canvas, Floor Plan Navigator, Studio Console) */}
        <div className="flex-1 h-full relative overflow-hidden bg-[#141417]">
          <InteractiveFloorCanvas
            onTableClick={handleTableClick}
            onCursorMove={(pos) => setCursorPos({ x: pos.x, y: pos.y, z: 0 })}
          />
        </div>

        {/* Right Properties Palette (General, Parametric, Capacity, QR, Live Status) */}
        <StudioPropertiesPanel onOpenQrModal={(table) => setSelectedQrTable(table)} />
      </div>

      {/* 4. Studio Status Bar (Coordinates X/Y, Grid, Snap, Active Room, Scale) */}
      <StudioStatusBar cursorPos={cursorPos} />

      {/* ================= MODALS & OVERLAYS ================= */}

      {/* Staff Status Modal (Detailed orders, live timer, bill, quick add menu items) */}
      <TableStatusModal
        isOpen={isStaffModalOpen}
        onClose={() => setIsStaffModalOpen(false)}
        onGenerateQrClick={(tableId) => {
          setIsStaffModalOpen(false);
          const t = tables.find((item) => item.id === tableId);
          if (t) setSelectedQrTable(t);
        }}
      />

      {/* Analytics & Statistics Modal (Req 7 & 8) */}
      <StudioAnalyticsModal
        isOpen={isAnalyticsOpen}
        onClose={() => setIsAnalyticsOpen(false)}
        initialTableId={selectedTableId}
      />

      {/* Guest QR Code Preview & Print Modal */}
      <GuestQrModal
        table={selectedQrTable}
        isOpen={!!selectedQrTable}
        onClose={() => setSelectedQrTable(null)}
        onLaunchSimulator={(table) => setGuestSimulatorTable(table)}
      />

      {/* Venue Setup & Onboarding Modal */}
      <VenueSetupModal
        isOpen={isOnboardingOpen}
        onClose={() => setIsOnboardingOpen(false)}
      />

      {/* Guest Mobile Simulator (Simulates customer scanning QR code on table) */}
      {guestSimulatorTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
          <div className="relative w-full max-w-[400px] h-[780px] bg-slate-950 rounded-[44px] border-[8px] border-slate-800 shadow-2xl overflow-hidden flex flex-col">
            {/* Phone speaker notch */}
            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-32 h-4 bg-slate-800 rounded-full z-40" />

            {/* Exit simulator button */}
            <div className="absolute top-7 right-4 z-40">
              <button
                type="button"
                onClick={() => setGuestSimulatorTable(null)}
                className="bg-slate-900/90 text-slate-300 hover:text-white px-2.5 py-1 rounded-full text-xs font-bold border border-slate-700 shadow"
              >
                ✕ Izađi
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pt-6">
              <GuestTableExperience
                session={{
                  success: true,
                  restaurant: {
                    name: venueName,
                    slug: 'my-restaurant',
                    currency: currency,
                  },
                  table: {
                    id: guestSimulatorTable.id,
                    number: guestSimulatorTable.tableNumber,
                    label: guestSimulatorTable.label,
                    capacity: guestSimulatorTable.capacity,
                    status: tableStates[guestSimulatorTable.id]?.status || 'FREE',
                  },
                }}
                onClose={() => setGuestSimulatorTable(null)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
