import React from 'react';
import { Wifi, PanelRightClose, PanelRightOpen, Store, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ViewId } from '../types/pos';

const NAV_VIEWS: { id: ViewId; label: string }[] = [
  { id: 'GUI-01', label: 'GUI-01 Login POS' },
  { id: 'GUI-02', label: 'GUI-02 POS Venta' },
  { id: 'GUI-03', label: 'GUI-03 Modal Cobro' },
  { id: 'GUI-04', label: 'GUI-04 Crédito NFC' },
  { id: 'GUI-05', label: 'GUI-05 Abonos y Reposición' },
  { id: 'GUI-06', label: 'GUI-06 Corte Ciego' },
  { id: 'GUI-07', label: 'GUI-07 Admin Dashboard' },
  { id: 'GUI-08', label: 'GUI-08 Inventario' },
  { id: 'GUI-09', label: 'GUI-09 Reglas' },
];

export const TopDemoBar: React.FC = () => {
  const { activeView, setActiveView, nfcPanelOpen, setNfcPanelOpen, shift } = useStore();

  return (
    <header className="no-print shrink-0 z-40 bg-[#0F2744] text-white select-none">
      {/* Row 1: Microsoft Windows Desktop App Title Bar (40px) */}
      <div className="h-10 px-3.5 flex items-center justify-between gap-4 border-b border-white/10">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-6 h-6 rounded-[4px] bg-[#0067C0] flex items-center justify-center shrink-0">
            <Store className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="font-display font-semibold text-[13px] tracking-tight whitespace-nowrap">
            Abarrotes el Profe
          </span>
          <span className="hidden md:inline text-white/30" aria-hidden="true">
            |
          </span>
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-200 bg-emerald-500/15 border border-emerald-400/30 px-2 py-0.5 rounded-[4px] whitespace-nowrap shrink-0">
            <Wifi className="w-3 h-3 text-emerald-400 shrink-0" />
            <span>Red LAN Local Activa (Modo Offline-First)</span>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden lg:flex items-center gap-1.5 text-[11px] text-slate-300 whitespace-nowrap">
            <User className="w-3.5 h-3.5 text-slate-400" />
            <span>
              {shift.cashierName} · {shift.terminalName}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setNfcPanelOpen((prev) => !prev)}
            className={`h-7 px-2.5 rounded-[4px] text-[11px] font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 border cursor-pointer ${
              nfcPanelOpen
                ? 'bg-white/10 text-white border-white/20 hover:bg-white/15'
                : 'bg-[#107C10] text-white border-[#107C10] hover:bg-[#0E6A0E]'
            }`}
            title={
              nfcPanelOpen
                ? 'Ocultar Simulador NFC para vista limpia o capturas'
                : 'Abrir Simulador Lector NFC USB'
            }
          >
            {nfcPanelOpen ? (
              <>
                <PanelRightClose className="w-3.5 h-3.5" />
                <span>Ocultar Simulador NFC</span>
              </>
            ) : (
              <>
                <PanelRightOpen className="w-3.5 h-3.5" />
                <span>Simulador Lector NFC USB</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Row 2: Fluent Command Strip — Quick Demo Access to all 9 GUIs */}
      <nav
        aria-label="Acceso directo a vistas GUI-01 a GUI-09"
        className="h-9 px-3 bg-[#FAF9F8] text-[#323130] border-b border-[#E1DFDD] flex items-center gap-0.5 overflow-x-auto thin-scrollbar"
      >
        {NAV_VIEWS.map((view, idx) => {
          const isActive = activeView === view.id;
          return (
            <React.Fragment key={view.id}>
              {idx === 6 && (
                <span
                  className="mx-1.5 h-4 w-px bg-[#D2D0CE] shrink-0"
                  aria-hidden="true"
                />
              )}
              <button
                type="button"
                onClick={() => setActiveView(view.id)}
                className={`relative h-7 px-2.5 rounded-[4px] text-[11.5px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-white text-[#0F2744] font-semibold border border-[#E1DFDD] shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                    : 'text-[#605E5C] hover:text-[#201F1E] hover:bg-[#EDEBE9] font-medium border border-transparent'
                }`}
              >
                {view.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-2 right-2 bottom-0 h-[2px] rounded-full bg-[#0067C0]"
                  />
                )}
              </button>
            </React.Fragment>
          );
        })}
      </nav>
    </header>
  );
};
