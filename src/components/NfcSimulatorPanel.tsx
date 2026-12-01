import React from 'react';
import {
  Nfc,
  CreditCard,
  AlertTriangle,
  ShieldCheck,
  Ban,
  PanelRightClose,
  Radio,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { MASTER_CARD_INFO } from '../data/initialData';
import { formatMXN } from '../utils/formatters';

export const NfcSimulatorPanel: React.FC = () => {
  const {
    nfcPanelOpen,
    setNfcPanelOpen,
    customers,
    revokedUids,
    activeView,
    lastNfcScan,
    triggerNfcScan,
  } = useStore();

  if (!nfcPanelOpen) return null;

  const carlos = customers.find((c) => c.id === 'CLI-001');
  const roberto = customers.find((c) => c.id === 'CLI-002');
  const revokedExampleUid = revokedUids[revokedUids.length - 1] ?? '0400-OLD1';

  return (
    <aside
      aria-label="Simulador Lector NFC USB"
      className="no-print w-full lg:w-[292px] shrink-0 bg-[#FAF9F8] border-t lg:border-t-0 lg:border-l border-[#E1DFDD] flex flex-col overflow-hidden"
    >
      {/* Fluent Pane Header */}
      <div className="px-3.5 py-2.5 bg-white border-b border-[#E1DFDD] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-[4px] bg-[#0F2744] text-emerald-400 flex items-center justify-center shrink-0">
            <Nfc className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[12px] font-bold text-[#201F1E] truncate">
              Simulador Lector NFC USB
            </h2>
            <p className="text-[10.5px] text-[#605E5C] truncate">
              Destino activo: <strong className="text-[#0067C0]">{activeView}</strong>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setNfcPanelOpen(false)}
          className="p-1 rounded-[4px] text-[#605E5C] hover:text-[#201F1E] hover:bg-[#EDEBE9] transition-colors cursor-pointer"
          aria-label="Ocultar simulador NFC"
          title="Ocultar panel para capturas"
        >
          <PanelRightClose className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3 flex-1 flex flex-col gap-2.5 overflow-y-auto thin-scrollbar">
        <p className="text-[11px] text-[#605E5C] leading-snug">
          Un clic simula acercar la tarjeta física al lector USB HID en la vista actual:
        </p>

        {/* 1. Carlos Méndez (Al corriente) */}
        {carlos && (
          <button
            type="button"
            onClick={() =>
              triggerNfcScan(carlos.nfcUid, 'client-ok', `${carlos.name} (Al corriente)`)
            }
            className="w-full text-left p-2.5 rounded-[6px] fluent-surface hover:border-[#107C10] hover:bg-[#F3FAF3] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-1.5 mb-0.5">
              <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#201F1E]">
                <CreditCard className="w-3.5 h-3.5 text-[#107C10] shrink-0" />
                Acercar Tarjeta Cliente
              </span>
              <span className="font-mono text-[10.5px] font-semibold text-[#107C10] tabular-nums">
                {carlos.nfcUid}
              </span>
            </div>
            <p className="text-[11.5px] font-medium text-[#323130]">
              {carlos.name} · Al corriente
            </p>
            <p className="text-[10.5px] text-[#605E5C] font-mono tabular-nums mt-0.5">
              Saldo {formatMXN(carlos.currentBalance)} · {carlos.points} pts
            </p>
          </button>
        )}

        {/* 2. Roberto Díaz (Moroso) */}
        {roberto && (
          <button
            type="button"
            onClick={() =>
              triggerNfcScan(roberto.nfcUid, 'client-overdue', `${roberto.name} (Saldo vencido)`)
            }
            className="w-full text-left p-2.5 rounded-[6px] fluent-surface hover:border-[#C19C00] hover:bg-[#FFFDF5] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-1.5 mb-0.5">
              <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#201F1E]">
                <AlertTriangle className="w-3.5 h-3.5 text-[#C19C00] shrink-0" />
                Acercar Tarjeta Moroso
              </span>
              <span className="font-mono text-[10.5px] font-semibold text-[#986F0B] tabular-nums">
                {roberto.nfcUid}
              </span>
            </div>
            <p className="text-[11.5px] font-medium text-[#323130]">
              {roberto.name} · {roberto.daysOverdue > 0 ? 'Saldo vencido' : 'Al corriente'}
            </p>
            <p className="text-[10.5px] text-[#605E5C] font-mono tabular-nums mt-0.5">
              Saldo {formatMXN(roberto.currentBalance)} · Límite {formatMXN(roberto.creditLimit)}
            </p>
          </button>
        )}

        {/* 3. Master Card Supervisor */}
        <button
          type="button"
          onClick={() =>
            triggerNfcScan(
              MASTER_CARD_INFO.uid,
              'master',
              `${MASTER_CARD_INFO.supervisorName} (Maestra)`
            )
          }
          className="w-full text-left p-2.5 rounded-[6px] bg-[#0F2744] text-white border border-[#0F2744] hover:bg-[#16365C] transition-colors cursor-pointer shadow-[0_1.6px_3.6px_rgba(0,0,0,0.1)]"
        >
          <div className="flex items-center justify-between gap-1.5 mb-0.5">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-white">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              Tarjeta Maestra Supervisor
            </span>
            <span className="font-mono text-[10.5px] font-bold text-emerald-300 tabular-nums">
              {MASTER_CARD_INFO.uid}
            </span>
          </div>
          <p className="text-[11.5px] font-medium text-slate-100">
            {MASTER_CARD_INFO.supervisorName}
          </p>
          <p className="text-[10.5px] text-slate-300 mt-0.5">
            Libera excepciones puntuales con auditoría
          </p>
        </button>

        {/* 4. Revoked Card */}
        <button
          type="button"
          onClick={() =>
            triggerNfcScan(
              revokedExampleUid,
              'revoked',
              `Tarjeta Revocada (${revokedExampleUid})`
            )
          }
          className="w-full text-left p-2.5 rounded-[6px] bg-[#FDF3F4] border border-[#F1BBBC] hover:bg-[#FDE7E9] hover:border-[#C50F1F] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-1.5 mb-0.5">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#A4262C]">
              <Ban className="w-3.5 h-3.5 text-[#C50F1F] shrink-0" />
              Simular Tarjeta Revocada
            </span>
            <span className="font-mono text-[10.5px] font-semibold text-[#C50F1F] tabular-nums">
              {revokedExampleUid}
            </span>
          </div>
          <p className="text-[11.5px] font-medium text-[#750B1C]">
            Rechazada · Bloqueo permanente
          </p>
          <p className="text-[10.5px] text-[#A4262C]/80 mt-0.5">
            {revokedUids.length} UIDs revocados en base LAN
          </p>
        </button>

        {/* Last Read Signal Panel */}
        <div className="mt-auto pt-2.5 border-t border-[#E1DFDD]">
          <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-[#605E5C] mb-1.5">
            <Radio className="w-3 h-3 text-[#0067C0]" />
            <span>Última lectura USB recibida</span>
          </div>
          {lastNfcScan ? (
            <div className="p-2 rounded-[4px] bg-white border border-[#E1DFDD] text-[11px]">
              <div className="flex items-center justify-between font-mono text-[10.5px] font-semibold text-[#0F2744]">
                <span>UID: {lastNfcScan.uid}</span>
                <span className="text-[#0067C0]">{lastNfcScan.targetView}</span>
              </div>
              <p className="text-[#323130] mt-0.5 truncate">{lastNfcScan.label}</p>
              <p className="text-[10px] text-[#797775] font-mono tabular-nums mt-0.5">
                {lastNfcScan.timestamp}
              </p>
            </div>
          ) : (
            <p className="text-[11px] text-[#797775]">
              Lector HID listo. Chip minimalista (solo UID).
            </p>
          )}
        </div>
      </div>
    </aside>
  );
};
