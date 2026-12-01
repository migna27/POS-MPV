import React, { useState } from 'react';
import {
  EyeOff,
  Lock,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Printer,
  RotateCcw,
  CreditCard,
  Nfc,
  Banknote,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BlindCutRecord } from '../../types/pos';
import { formatMXN } from '../../utils/formatters';

export const Gui06BlindCut: React.FC = () => {
  const { shift, blindCuts, confirmBlindCut, setActiveView, pushToast } = useStore();
  const [countedCashStr, setCountedCashStr] = useState<string>('');
  const [revealedCut, setRevealedCut] = useState<BlindCutRecord | null>(null);

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(countedCashStr);
    if (countedCashStr.trim() === '' || Number.isNaN(val) || val < 0) {
      pushToast(
        'warning',
        'Captura requerida',
        'Ingresa el monto exacto de efectivo contado físicamente en cajón.'
      );
      return;
    }
    const record = confirmBlindCut(val);
    setRevealedCut(record);
    setCountedCashStr('');
  };

  return (
    <div className="h-full flex flex-col overflow-hidden bg-[#F3F2F1]">
      {/* Fluent Desktop Command Header */}
      <div className="shrink-0 bg-white border-b border-[#E1DFDD] px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-bold text-[#201F1E] leading-tight">
            Corte de Caja Ciego
          </h1>
          <p className="text-[11px] text-[#605E5C]">
            GUI-06 · Cierre de turno con auditoría objetiva (Regla RN-08) · {blindCuts.length} cortes archivados
          </p>
        </div>

        <div className="text-xs text-[#605E5C] font-medium">
          {shift.terminalName} · Cajero: <strong className="text-[#201F1E]">{shift.cashierName}</strong>
        </div>
      </div>

      {/* Scrollable Desktop Workspace */}
      <div className="flex-1 overflow-y-auto p-5">
        <div className="max-w-5xl mx-auto space-y-5">
          {/* Blind Count Form (Before confirmation) */}
          {!revealedCut ? (
            <form
              onSubmit={handleConfirm}
              className="fluent-surface rounded-[6px] overflow-hidden grid grid-cols-1 lg:grid-cols-12"
            >
              <div className="lg:col-span-7 p-6 space-y-5 lg:border-r border-[#E1DFDD]">
                <div className="p-3.5 rounded-[4px] bg-[#EFF6FC] border border-[#B3D6F2] flex items-start gap-2.5">
                  <EyeOff className="w-4 h-4 text-[#0067C0] shrink-0 mt-0.5" />
                  <div className="text-xs text-[#201F1E] leading-relaxed">
                    <p className="font-bold text-[#0067C0]">
                      Total esperado oculto por seguridad (Corte Ciego)
                    </p>
                    <p className="text-[#605E5C] mt-0.5">
                      El sistema no muestra el efectivo teórico calculado antes de tu declaración. Cuenta los billetes y monedas del cajón e ingresa el monto total físico.
                    </p>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="counted-cash"
                    className="block text-xs font-bold text-[#201F1E] mb-1.5"
                  >
                    Efectivo Contado Físicamente en Cajón (MXN)
                  </label>
                  <div className="relative">
                    <Banknote className="w-4 h-4 text-[#605E5C] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="counted-cash"
                      type="number"
                      min="0"
                      step="0.5"
                      value={countedCashStr}
                      onChange={(e) => setCountedCashStr(e.target.value)}
                      placeholder="0.00"
                      className="w-full h-12 pl-10 pr-16 rounded-[4px] border border-[#C8C6C4] font-mono text-2xl font-extrabold text-[#201F1E] tabular-nums focus:outline-none focus:border-[#0067C0] focus:ring-1 focus:ring-[#0067C0]"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[#605E5C]">
                      MXN
                    </span>
                  </div>
                  <p className="text-[11px] text-[#605E5C] mt-1.5">
                    Incluye el fondo inicial de caja más las ventas y abonos recibidos en efectivo durante el turno.
                  </p>
                </div>

                <button
                  type="submit"
                  className="w-full h-11 rounded-[4px] bg-[#0067C0] hover:bg-[#005A9E] text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>Confirmar Corte Ciego</span>
                </button>
              </div>

              <div className="lg:col-span-5 p-6 bg-[#FAF9F8] flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <h2 className="text-xs font-bold text-[#201F1E]">
                    Datos del Turno en Curso
                  </h2>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between py-1.5 border-b border-[#E1DFDD]">
                      <span className="text-[#605E5C]">Terminal</span>
                      <span className="font-semibold text-[#201F1E]">{shift.terminalName}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-[#E1DFDD]">
                      <span className="text-[#605E5C]">Cajero</span>
                      <span className="font-semibold text-[#201F1E]">{shift.cashierName}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-[#E1DFDD]">
                      <span className="text-[#605E5C]">Apertura</span>
                      <span className="font-mono text-[#201F1E] tabular-nums">{shift.openedAt}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-[#E1DFDD]">
                      <span className="text-[#605E5C]">Efectivo esperado</span>
                      <span className="font-mono font-bold text-[#8A8886]">
                        •••••• (Oculto)
                      </span>
                    </div>
                    <div className="flex justify-between py-1.5">
                      <span className="text-[#605E5C]">Operaciones del turno</span>
                      <span className="font-mono font-semibold text-[#201F1E] tabular-nums">
                        {shift.salesCount} ventas · {shift.abonosCount} abonos
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-[#605E5C] leading-relaxed">
                  Al confirmar, el sistema calculará diferencias de forma objetiva, archivará el corte en el Panel Administrativo (GUI-07) y mostrará el comparativo completo.
                </p>
              </div>
            </form>
          ) : (
            /* Comparative Summary Revealed AFTER Confirming */
            <div className="print-only-container fluent-surface rounded-[6px] overflow-hidden">
              <div className="px-5 py-3.5 bg-[#0F2744] text-white flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] text-slate-300 font-mono">
                    FOLIO {revealedCut.folio} · {revealedCut.closedAt}
                  </p>
                  <h2 className="text-sm font-bold">
                    Resumen Comparativo del Corte Ciego
                  </h2>
                </div>
                <div
                  className={`px-2.5 py-1 rounded-[4px] text-xs font-bold flex items-center gap-1.5 ${
                    revealedCut.status === 'Exacto'
                      ? 'bg-[#DFF6DD] text-[#107C10]'
                      : revealedCut.status === 'Faltante'
                      ? 'bg-[#FDF3F4] text-[#C50F1F]'
                      : 'bg-[#FFF4CE] text-[#986F0B]'
                  }`}
                >
                  {revealedCut.status === 'Exacto' ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : revealedCut.status === 'Faltante' ? (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  ) : (
                    <TrendingUp className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {revealedCut.status.toUpperCase()} ({revealedCut.difference >= 0 ? '+' : ''}
                    {formatMXN(revealedCut.difference)})
                  </span>
                </div>
              </div>

              <div className="p-5 space-y-5">
                {/* Top 3 Cash Comparison Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 tabular-nums">
                  <div className="p-3.5 rounded-[4px] bg-[#FAF9F8] border border-[#E1DFDD]">
                    <p className="text-[11px] font-medium text-[#605E5C]">
                      Efectivo Esperado (Fondo + Ventas + Abonos)
                    </p>
                    <p className="font-mono text-2xl font-extrabold text-[#0F2744] mt-1">
                      {formatMXN(revealedCut.expectedTotalCash)}
                    </p>
                    <p className="text-[11px] text-[#605E5C] font-mono mt-1">
                      Fondo {formatMXN(revealedCut.initialFloat)} + Ventas{' '}
                      {formatMXN(revealedCut.expectedCashSales)} + Abonos{' '}
                      {formatMXN(revealedCut.expectedCashAbonos)}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-[4px] bg-[#FAF9F8] border border-[#E1DFDD]">
                    <p className="text-[11px] font-medium text-[#605E5C]">
                      Efectivo Contado Físicamente
                    </p>
                    <p className="font-mono text-2xl font-extrabold text-[#201F1E] mt-1">
                      {formatMXN(revealedCut.countedCash)}
                    </p>
                    <p className="text-[11px] text-[#605E5C] mt-1">
                      Declarado por {revealedCut.cashierName}
                    </p>
                  </div>

                  <div
                    className={`p-3.5 rounded-[4px] border ${
                      revealedCut.status === 'Exacto'
                        ? 'bg-[#DFF6DD] border-[#A7D7A7]'
                        : revealedCut.status === 'Faltante'
                        ? 'bg-[#FDF3F4] border-[#F1BBBC]'
                        : 'bg-[#FFF4CE] border-[#E0B74C]'
                    }`}
                  >
                    <p
                      className={`text-[11px] font-semibold ${
                        revealedCut.status === 'Exacto'
                          ? 'text-[#107C10]'
                          : revealedCut.status === 'Faltante'
                          ? 'text-[#C50F1F]'
                          : 'text-[#986F0B]'
                      }`}
                    >
                      Diferencia ({revealedCut.status})
                    </p>
                    <p
                      className={`font-mono text-2xl font-extrabold mt-1 ${
                        revealedCut.status === 'Exacto'
                          ? 'text-[#107C10]'
                          : revealedCut.status === 'Faltante'
                          ? 'text-[#C50F1F]'
                          : 'text-[#986F0B]'
                      }`}
                    >
                      {revealedCut.difference >= 0 ? '+' : ''}
                      {formatMXN(revealedCut.difference)}
                    </p>
                    <p className="text-[11px] text-[#605E5C] mt-1">
                      Archivado en Panel Administrativo
                    </p>
                  </div>
                </div>

                {/* Secondary Non-Cash Methods */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E1DFDD] tabular-nums">
                  <div className="p-3.5 rounded-[4px] border border-[#E1DFDD] bg-white flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <CreditCard className="w-4 h-4 text-[#0067C0]" />
                      <div>
                        <p className="text-xs font-semibold text-[#201F1E]">
                          Total Tarjeta Bancaria
                        </p>
                        <p className="text-[11px] text-[#605E5C]">
                          Ventas + Abonos con tarjeta
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-base font-bold text-[#201F1E]">
                      {formatMXN(revealedCut.totalCard)}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-[4px] border border-[#E1DFDD] bg-white flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Nfc className="w-4 h-4 text-[#0067C0]" />
                      <div>
                        <p className="text-xs font-semibold text-[#201F1E]">
                          Total Créditos Otorgados
                        </p>
                        <p className="text-[11px] text-[#605E5C]">
                          Cuentas por cobrar (separado de flujo real)
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-base font-bold text-[#201F1E]">
                      {formatMXN(revealedCut.totalCredit)}
                    </span>
                  </div>
                </div>

                <div className="no-print flex flex-wrap items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="h-8 inline-flex items-center gap-1.5 px-3 rounded-[4px] border border-[#C8C6C4] bg-white text-xs font-semibold text-[#201F1E] hover:bg-[#F3F2F1] cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Imprimir Corte</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRevealedCut(null)}
                    className="h-8 inline-flex items-center gap-1.5 px-3 rounded-[4px] border border-[#C8C6C4] bg-white text-xs font-semibold text-[#201F1E] hover:bg-[#F3F2F1] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Hacer Otro Corte de Prueba</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveView('GUI-01')}
                    className="h-8 px-3.5 rounded-[4px] bg-[#0067C0] hover:bg-[#005A9E] text-white text-xs font-semibold cursor-pointer"
                  >
                    Abrir Nuevo Turno (GUI-01)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Historical Cuts Fluent DataGrid */}
          <div className="fluent-surface rounded-[6px] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#E1DFDD] bg-[#FAF9F8] flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#201F1E]">
                Historial Reciente de Cortes Ciegos ({blindCuts.length})
              </h3>
              <span className="text-[11px] text-[#605E5C]">
                Auditoría de diferencias por turno
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#FAF9F8] border-b border-[#E1DFDD] text-[#605E5C] font-semibold">
                  <tr>
                    <th className="px-4 py-2">Folio</th>
                    <th className="px-4 py-2">Fecha / Hora</th>
                    <th className="px-4 py-2">Terminal / Cajero</th>
                    <th className="px-4 py-2 text-right">Esperado</th>
                    <th className="px-4 py-2 text-right">Contado</th>
                    <th className="px-4 py-2 text-right">Diferencia</th>
                    <th className="px-4 py-2 text-right">Tarjeta</th>
                    <th className="px-4 py-2 text-right">Créditos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDEBE9] tabular-nums">
                  {blindCuts.map((c) => (
                    <tr key={c.id} className="hover:bg-[#FAF9F8] transition-colors">
                      <td className="px-4 py-2 font-mono font-semibold text-[#0067C0]">
                        {c.folio}
                      </td>
                      <td className="px-4 py-2 font-mono text-[#605E5C]">{c.closedAt}</td>
                      <td className="px-4 py-2 text-[#201F1E]">
                        {c.terminalName} · {c.cashierName}
                      </td>
                      <td className="px-4 py-2 text-right font-mono text-[#201F1E]">
                        {formatMXN(c.expectedTotalCash)}
                      </td>
                      <td className="px-4 py-2 text-right font-mono font-semibold text-[#201F1E]">
                        {formatMXN(c.countedCash)}
                      </td>
                      <td
                        className={`px-4 py-2 text-right font-mono font-bold ${
                          c.status === 'Exacto'
                            ? 'text-[#107C10]'
                            : c.status === 'Faltante'
                            ? 'text-[#C50F1F]'
                            : 'text-[#986F0B]'
                        }`}
                      >
                        {c.status} ({c.difference >= 0 ? '+' : ''}
                        {formatMXN(c.difference)})
                      </td>
                      <td className="px-4 py-2 text-right font-mono text-[#605E5C]">
                        {formatMXN(c.totalCard)}
                      </td>
                      <td className="px-4 py-2 text-right font-mono text-[#605E5C]">
                        {formatMXN(c.totalCredit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
