/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';
import { StoreProvider, useStore } from './context/StoreContext';
import { TopDemoBar } from './components/TopDemoBar';
import { FluentNavRail } from './components/FluentNavRail';
import { NfcSimulatorPanel } from './components/NfcSimulatorPanel';
import { Gui01Login } from './components/views/Gui01Login';
import { Gui02PosTerminal } from './components/views/Gui02PosTerminal';
import { Gui03CheckoutModal } from './components/views/Gui03CheckoutModal';
import { Gui04NfcCredit } from './components/views/Gui04NfcCredit';
import { Gui05AbonosNfc } from './components/views/Gui05AbonosNfc';
import { Gui06BlindCut } from './components/views/Gui06BlindCut';
import { Gui07AdminDashboard } from './components/views/Gui07AdminDashboard';
import { Gui08Inventory } from './components/views/Gui08Inventory';
import { Gui09Rules } from './components/views/Gui09Rules';
import { ViewId } from './types/pos';

const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useStore();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="no-print fixed bottom-4 left-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((t) => {
        const styles =
          t.tone === 'success'
            ? 'bg-white border-[#107C10]/40 text-[#201F1E]'
            : t.tone === 'error'
            ? 'bg-[#FDF3F4] border-[#C50F1F]/50 text-[#750B1C]'
            : t.tone === 'warning'
            ? 'bg-[#FFFDF5] border-[#C19C00]/50 text-[#6B4E00]'
            : 'bg-white border-[#0067C0]/40 text-[#201F1E]';

        const Icon =
          t.tone === 'success'
            ? CheckCircle2
            : t.tone === 'error'
            ? XCircle
            : t.tone === 'warning'
            ? AlertTriangle
            : Info;

        const iconColor =
          t.tone === 'success'
            ? 'text-[#107C10]'
            : t.tone === 'error'
            ? 'text-[#C50F1F]'
            : t.tone === 'warning'
            ? 'text-[#C19C00]'
            : 'text-[#0067C0]';

        return (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-[6px] border shadow-[0_6px_16px_rgba(0,0,0,0.14)] px-3.5 py-2.5 flex items-start gap-2.5 text-xs ${styles}`}
          >
            <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
            <div className="flex-1 min-w-0">
              <p className="font-semibold leading-snug">{t.title}</p>
              {t.detail && <p className="text-[11px] opacity-80 mt-0.5">{t.detail}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="p-0.5 text-[#605E5C] hover:text-[#201F1E]"
              aria-label="Cerrar notificación"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

const AppShell: React.FC = () => {
  const { activeView, setActiveView } = useStore();

  // Desktop keyboard shortcuts Alt+1 through Alt+9 for rapid view switching
  useEffect(() => {
    const map: Record<string, ViewId> = {
      '1': 'GUI-01',
      '2': 'GUI-02',
      '3': 'GUI-03',
      '4': 'GUI-04',
      '5': 'GUI-05',
      '6': 'GUI-06',
      '7': 'GUI-07',
      '8': 'GUI-08',
      '9': 'GUI-09',
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && map[e.key]) {
        e.preventDefault();
        setActiveView(map[e.key]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setActiveView]);

  const renderActiveView = () => {
    switch (activeView) {
      case 'GUI-01':
        return <Gui01Login />;
      case 'GUI-02':
        return <Gui02PosTerminal />;
      case 'GUI-03':
        return <Gui03CheckoutModal />;
      case 'GUI-04':
        return <Gui04NfcCredit />;
      case 'GUI-05':
        return <Gui05AbonosNfc />;
      case 'GUI-06':
        return <Gui06BlindCut />;
      case 'GUI-07':
        return <Gui07AdminDashboard />;
      case 'GUI-08':
        return <Gui08Inventory />;
      case 'GUI-09':
        return <Gui09Rules />;
      default:
        return <Gui02PosTerminal />;
    }
  };

  return (
    <div className="h-screen flex flex-col bg-[#F3F2F1] text-[#201F1E] overflow-hidden">
      <TopDemoBar />
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        <FluentNavRail />
        <main className="flex-1 min-w-0 overflow-y-auto thin-scrollbar">
          {renderActiveView()}
        </main>
        <NfcSimulatorPanel />
      </div>
      <ToastStack />
    </div>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
