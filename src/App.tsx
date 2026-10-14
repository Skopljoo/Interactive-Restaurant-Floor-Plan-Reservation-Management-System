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
import { CadTitleBar } from './components/cad/CadTitleBar';
import { CadRibbonBar } from './components/cad/CadRibbonBar';
import { CadStatusBar } from './components/cad/CadStatusBar';
import { CadPropertiesPanel } from './components/cad/CadPropertiesPanel';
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
    executeCadCommand,
  } = useFloorPlanStore();

  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0, z: 0 });
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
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

    // If first time visiting, prompt onboarding
    if (typeof window !== 'undefined') {
      const hasOnboarded = localStorage.getItem('restolayout_has_onboarded');
      if (!hasOnboarded) {
        setIsOnboardingOpen(true);
        localStorage.setItem('restolayout_has_onboarded', 'true');
      }
    }
  }, [initializeFloor, setIsOnboardingOpen]);

  // Global F11 key shortcut for authentic CAD fullscreen toggling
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

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#181818] text-[#cccccc] font-sans select-none antialiased">
      {/* 1. AutoCAD Title Bar & Quick Access Toolbar (Highest bar) */}
      <CadTitleBar
        onOpenVenueSetup={() => setIsOnboardingOpen(true)}
        onOpenGuestSimulator={() => {
          if (tables.length > 0) {
            const table = tables.find((t) => t.id === selectedTableId) || tables[0];
            setGuestSimulatorTable(table);
          }
        }}
      />

      {/* 2. AutoCAD Modular Ribbon Bar (Home, Insert, Annotate, QR & Tables, etc.) */}
      <CadRibbonBar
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
      />

      {/* 3. Main Center Workspace: AutoCAD Drawing Area + CAD Properties Panel */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Drawing Area (Canvas, UCS Icon, ViewCube, OSNAP, Floating Command Line) */}
        <div className="flex-1 h-full relative overflow-hidden bg-[#181818]">
          <InteractiveFloorCanvas
            onTableClick={handleTableClick}
            onCursorMove={(pos) => setCursorPos({ x: pos.x, y: pos.y, z: 0 })}
          />
        </div>

        {/* Right CAD Properties Palette (General, Geometry, Capacity, QR Data, Status) */}
        <CadPropertiesPanel onOpenQrModal={(table) => setSelectedQrTable(table)} />
      </div>

      {/* 4. AutoCAD Status Bar (Coordinates X/Y/Z, Grid F7, Snap F9, Ortho F8, OSNAP F3, Scale) */}
      <CadStatusBar cursorPos={cursorPos} />

      {/* ================= MODALS & OVERLAYS ================= */}

      {/* Staff Status Modal (Detailed orders, bill, call waiter) */}
      <TableStatusModal
        isOpen={isStaffModalOpen}
        onClose={() => setIsStaffModalOpen(false)}
        onGenerateQrClick={(tableId) => {
          setIsStaffModalOpen(false);
          const t = tables.find((item) => item.id === tableId);
          if (t) setSelectedQrTable(t);
        }}
      />

      {/* Guest QR Code Preview & Print Modal */}
      <GuestQrModal
        table={selectedQrTable}
        isOpen={!!selectedQrTable}
        onClose={() => setSelectedQrTable(null)}
        onLaunchSimulator={(table) => setGuestSimulatorTable(table)}
      />

      {/* Venue Setup & Onboarding Modal (Owner launch / new venue) */}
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
