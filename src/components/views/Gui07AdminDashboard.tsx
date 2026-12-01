import React, { useMemo, useState } from 'react';
import {
  FileText,
  FileSpreadsheet,
  Banknote,
  CreditCard,
  Nfc,
  Wallet,
  AlertTriangle,
  ShieldCheck,
  Download,
  Printer,
  X,
  Users,
  Receipt,
  Lock,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { HISTORICAL_BASE_METRICS } from '../../data/initialData';
import { PeriodFilter } from '../../types/pos';
import {
  downloadCSVFile,
  downloadHtmlReportFile,
  formatDateTimeNow,
  formatMXN,
} from '../../utils/formatters';

const PERIODS: PeriodFilter[] = ['Diario', 'Semanal', 'Mensual', 'Anual'];
type DetailTab = 'auditoria' | 'cartera' | 'ventas' | 'cortes';

export const Gui07AdminDashboard: React.FC = () => {
  const { sales, liveSales, liveAbonos, customers, rules, auditLogs, blindCuts, pushToast } =
    useStore();
  const [period, setPeriod] = useState<PeriodFilter>('Diario');
  const [detailTab, setDetailTab] = useState<DetailTab>('auditoria');
  const [exportModal, setExportModal] = useState<'pdf' | 'excel' | null>(null);

  // Add ONLY live session increments onto the historical baseline for each period
  const metrics = useMemo(() => {
    const base = HISTORICAL_BASE_METRICS[period];

    const liveCashSales = liveSales.reduce((acc, s) => acc + s.cashAmount, 0);
    const liveCardSales = liveSales.reduce((acc, s) => acc + s.cardAmount, 0);
    const liveCreditSales = liveSales.reduce((acc, s) => acc + s.creditAmount, 0);
    const liveCashAbonos = liveAbonos
      .filter((a) => a.method === 'Efectivo')
      .reduce((acc, a) => acc + a.amount, 0);
    const liveCardAbonos = liveAbonos
      .filter((a) => a.method === 'Tarjeta Bancaria')
      .reduce((acc, a) => acc + a.amount, 0);
    const liveTotalAbonos = liveCashAbonos + liveCardAbonos;

    const liveHardware = liveSales.reduce(
      (acc, s) =>
        acc +
        s.items
          .filter((i) => i.area === 'Ferretería')
          .reduce((sum, i) => sum + i.subtotal, 0),
      0
    );
    const liveGroceries = liveSales.reduce(
      (acc, s) =>
        acc +
        s.items
          .filter((i) => i.area === 'Abarrotes')
          .reduce((sum, i) => sum + i.subtotal, 0),
      0
    );

    const overdueCustomers = customers.filter(
      (c) => c.currentBalance > 0 && c.daysOverdue >= rules.delinquencyToleranceDays
    );
    const overduePortfolio = overdueCustomers.reduce((acc, c) => acc + c.currentBalance, 0);

    return {
      cashInDrawer: Number((base.cash + liveCashSales + liveCashAbonos).toFixed(2)),
      cardTotal: Number((base.card + liveCardSales + liveCardAbonos).toFixed(2)),
      creditIssued: Number((base.creditIssued + liveCreditSales).toFixed(2)),
      abonosReceived: Number((base.abonos + liveTotalAbonos).toFixed(2)),
      overduePortfolio: Number(overduePortfolio.toFixed(2)),
      overdueCount: overdueCustomers.length,
      hardwareSales: Number((base.hardwareSales + liveHardware).toFixed(2)),
      groceriesSales: Number((base.groceriesSales + liveGroceries).toFixed(2)),
      totalOps: base.salesCount + liveSales.length + liveAbonos.length,
    };
  }, [customers, liveAbonos, liveSales, period, rules.delinquencyToleranceDays]);

  const areaTotal = Math.max(1, metrics.hardwareSales + metrics.groceriesSales);
  const hardwarePct = Math.round((metrics.hardwareSales / areaTotal) * 100);
  const groceriesPct = 100 - hardwarePct;
  const maxArea = Math.max(metrics.hardwareSales, metrics.groceriesSales, 1);

  const methodSegments = useMemo(() => {
    const items = [
      { label: 'Efectivo', value: metrics.cashInDrawer, color: '#107C10' },
      { label: 'Tarjeta Bancaria', value: metrics.cardTotal, color: '#0067C0' },
      { label: 'Créditos Otorgados', value: metrics.creditIssued, color: '#C19C00' },
      { label: 'Abonos Recibidos', value: metrics.abonosReceived, color: '#0F2744' },
    ];
    const sum = items.reduce((acc, i) => acc + i.value, 0) || 1;
    let offset = 0;
    return items.map((item) => {
      const pct = (item.value / sum) * 100;
      const seg = { ...item, pct, offset };
      offset += pct;
      return seg;
    });
  }, [metrics]);

  const excelRows = useMemo(
    () => [
      ['Efectivo en caja (Ventas + Abonos)', period, metrics.cashInDrawer],
      ['Cobros con tarjeta bancaria', period, metrics.cardTotal],
      ['Créditos otorgados', period, metrics.creditIssued],
      ['Abonos recibidos', period, metrics.abonosReceived],
      ['Cartera vencida total', period, metrics.overduePortfolio],
      ['Ventas Área Ferretería', period, metrics.hardwareSales],
      ['Ventas Área Abarrotes', period, metrics.groceriesSales],
    ],
    [metrics, period]
  );

  const handleDownloadExcel = () => {
    downloadCSVFile(
      `Reporte_Abarrotes_el_Profe_${period}.csv`,
      ['Concepto Financiero', 'Periodo', 'Monto (MXN)'],
      [
        ...excelRows,
        ['', '', ''],
        ['CARTERA DE CLIENTES NFC', 'UID / Estatus', 'Saldo Deudor (MXN)'],
        ...customers.map((c) => [c.name, `${c.nfcUid} (${c.dueDateLabel})`, c.currentBalance]),
        ['', '', ''],
        ['BITACORA INMUTABLE DE AUDITORIA', 'Responsable', 'Detalle'],
        ...auditLogs.map((log) => [
          `${log.timestamp} - ${log.type}`,
          log.actor,
          `${log.subject}: ${log.detail}`,
        ]),
      ]
    );
    pushToast(
      'success',
      'Archivo Excel (.csv) descargado',
      `Reporte_Abarrotes_el_Profe_${period}.csv listo para Microsoft Excel.`
    );
  };

  const handleDownloadHtmlPdf = () => {
    const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>Reporte Ejecutivo - Abarrotes el Profe (${period})</title>
<style>body{font-family:"Segoe UI",system-ui,sans-serif;padding:32px;color:#201f1e;max-width:900px;margin:0 auto;}h1{color:#0F2744;margin-bottom:4px;}table{width:100%;border-collapse:collapse;margin-top:14px;}th,td{border:1px solid #d2d0ce;padding:7px 10px;text-align:left;font-size:12px;}th{background:#f3f2f1;}td.num{text-align:right;font-family:monospace;}</style>
</head><body>
<h1>Abarrotes el Profe — Reporte Financiero Ejecutivo (${period})</h1>
<p>Generado el ${formatDateTimeNow()} · Comercio Mixto Ferretería y Abarrotes · Guaymas, Sonora</p>
<table><thead><tr><th>Indicador</th><th>Periodo</th><th style="text-align:right">Monto (MXN)</th></tr></thead><tbody>
${excelRows
  .map(
    (r) =>
      `<tr><td>${r[0]}</td><td>${r[1]}</td><td class="num">${formatMXN(Number(r[2]))}</td></tr>`
  )
  .join('')}
</tbody></table>
<h2 style="margin-top:24px;color:#0F2744;">Bitácora Inmutable de Auditoría</h2>
<table><thead><tr><th>Fecha/Hora</th><th>Evento</th><th>Responsable</th><th>Detalle</th></tr></thead><tbody>
${auditLogs
  .map(
    (l) =>
      `<tr><td>${l.timestamp}</td><td>${l.type}</td><td>${l.actor}</td><td>${l.subject} — ${l.detail}</td></tr>`
  )
  .join('')}
</tbody></table></body></html>`;
    downloadHtmlReportFile(`Reporte_Ejecutivo_Abarrotes_el_Profe_${period}.html`, html);
    pushToast('success', 'Reporte descargado', 'Listo para imprimir o guardar como PDF.');
  };

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Microsoft Fluent Command Bar */}
      <div className="px-5 py-2.5 bg-white border-b border-[#E1DFDD] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          <h1 className="text-[16px] font-bold text-[#0F2744] leading-tight">
            Panel Administrativo Externo y Reportes Financieros
          </h1>
          <p className="text-[11px] text-[#605E5C]">
            GUI-07 · Visibilidad consolidada de Ferretería y Abarrotes · {customers.length} clientes · {sales.length} tickets recientes
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Fluent Period Pivot */}
          <div className="inline-flex bg-[#F3F2F1] p-0.5 rounded-[4px] border border-[#E1DFDD]">
            {PERIODS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`h-7 px-3 rounded-[3px] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  period === p
                    ? 'bg-white text-[#0067C0] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                    : 'text-[#605E5C] hover:text-[#201F1E]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setExportModal('pdf')}
            className="h-8 px-3 rounded-[4px] bg-[#0067C0] hover:bg-[#005A9E] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Exportar PDF</span>
          </button>
          <button
            type="button"
            onClick={() => setExportModal('excel')}
            className="h-8 px-3 rounded-[4px] bg-[#107C10] hover:bg-[#0E6A0E] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Exportar Excel (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* Scrollable Executive Dashboard Canvas */}
      <div className="flex-1 overflow-y-auto thin-scrollbar p-5 space-y-5">
        {/* 5 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3 tabular-nums">
          <div className="fluent-surface rounded-[6px] p-4">
            <div className="flex items-center justify-between text-[#605E5C] mb-1.5">
              <span className="text-[11.5px] font-semibold">Efectivo en caja</span>
              <Banknote className="w-4 h-4 text-[#107C10]" />
            </div>
            <p className="font-mono text-xl font-bold text-[#0F2744]">
              {formatMXN(metrics.cashInDrawer)}
            </p>
            <p className="text-[11px] text-[#605E5C] mt-1">
              Periodo {period} · Ventas + Abonos
            </p>
          </div>

          <div className="fluent-surface rounded-[6px] p-4">
            <div className="flex items-center justify-between text-[#605E5C] mb-1.5">
              <span className="text-[11.5px] font-semibold">Cobros con tarjeta</span>
              <CreditCard className="w-4 h-4 text-[#0067C0]" />
            </div>
            <p className="font-mono text-xl font-bold text-[#0F2744]">
              {formatMXN(metrics.cardTotal)}
            </p>
            <p className="text-[11px] text-[#605E5C] mt-1">
              Terminales 1 y 2 consolidadas
            </p>
          </div>

          <div className="fluent-surface rounded-[6px] p-4">
            <div className="flex items-center justify-between text-[#605E5C] mb-1.5">
              <span className="text-[11.5px] font-semibold">Créditos otorgados</span>
              <Nfc className="w-4 h-4 text-[#C19C00]" />
            </div>
            <p className="font-mono text-xl font-bold text-[#0F2744]">
              {formatMXN(metrics.creditIssued)}
            </p>
            <p className="text-[11px] text-[#605E5C] mt-1">
              Cuentas por cobrar ({period})
            </p>
          </div>

          <div className="fluent-surface rounded-[6px] p-4">
            <div className="flex items-center justify-between text-[#605E5C] mb-1.5">
              <span className="text-[11.5px] font-semibold">Abonos recibidos</span>
              <Wallet className="w-4 h-4 text-[#0067C0]" />
            </div>
            <p className="font-mono text-xl font-bold text-[#107C10]">
              {formatMXN(metrics.abonosReceived)}
            </p>
            <p className="text-[11px] text-[#605E5C] mt-1">
              Recuperación real de cartera
            </p>
          </div>

          <div
            className={`rounded-[6px] p-4 border shadow-[0_1.6px_3.6px_rgba(0,0,0,0.06)] ${
              metrics.overduePortfolio > 0
                ? 'bg-[#FDF3F4] border-[#F1BBBC]'
                : 'bg-white border-[#E1DFDD]'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span
                className={`text-[11.5px] font-semibold ${
                  metrics.overduePortfolio > 0 ? 'text-[#A4262C]' : 'text-[#605E5C]'
                }`}
              >
                Cartera vencida total
              </span>
              <AlertTriangle
                className={`w-4 h-4 ${
                  metrics.overduePortfolio > 0 ? 'text-[#C50F1F]' : 'text-[#107C10]'
                }`}
              />
            </div>
            <p
              className={`font-mono text-xl font-bold ${
                metrics.overduePortfolio > 0 ? 'text-[#C50F1F]' : 'text-[#107C10]'
              }`}
            >
              {formatMXN(metrics.overduePortfolio)}
            </p>
            <p className="text-[11px] text-[#605E5C] mt-1">
              {metrics.overdueCount} clientes &gt; {rules.delinquencyToleranceDays} días
            </p>
          </div>
        </div>

        {/* Visual Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Chart 1: Ferretería vs Abarrotes */}
          <div className="lg:col-span-6 fluent-surface rounded-[6px] p-4 flex flex-col justify-between">
            <div className="mb-3">
              <h2 className="text-sm font-bold text-[#0F2744]">
                Comparativa Ferretería vs. Abarrotes ({period})
              </h2>
              <p className="text-[11px] text-[#605E5C]">
                Ingresos consolidados por unidad comercial
              </p>
            </div>

            <div className="grid grid-cols-2 gap-8 items-end h-44 pt-4 px-6 border-b border-[#E1DFDD]">
              <div className="flex flex-col items-center h-full justify-end">
                <span className="font-mono text-xs font-bold text-[#0F2744] tabular-nums mb-1">
                  {formatMXN(metrics.hardwareSales)}
                </span>
                <div
                  className="w-full max-w-[110px] rounded-t-[4px] bg-[#0067C0] transition-all duration-300 flex items-start justify-center pt-2"
                  style={{
                    height: `${Math.max(20, Math.round((metrics.hardwareSales / maxArea) * 124))}px`,
                  }}
                >
                  <span className="font-mono text-xs font-bold text-white">{hardwarePct}%</span>
                </div>
              </div>

              <div className="flex flex-col items-center h-full justify-end">
                <span className="font-mono text-xs font-bold text-[#107C10] tabular-nums mb-1">
                  {formatMXN(metrics.groceriesSales)}
                </span>
                <div
                  className="w-full max-w-[110px] rounded-t-[4px] bg-[#107C10] transition-all duration-300 flex items-start justify-center pt-2"
                  style={{
                    height: `${Math.max(20, Math.round((metrics.groceriesSales / maxArea) * 124))}px`,
                  }}
                >
                  <span className="font-mono text-xs font-bold text-white">{groceriesPct}%</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 text-center pt-2.5 text-xs font-semibold text-[#323130]">
              <span>Ferretería (Terminal 1)</span>
              <span>Abarrotes (Terminal 2)</span>
            </div>
          </div>

          {/* Chart 2: Payment Methods Donut */}
          <div className="lg:col-span-6 fluent-surface rounded-[6px] p-4 flex flex-col justify-between">
            <div className="mb-3">
              <h2 className="text-sm font-bold text-[#0F2744]">
                Distribución por Método de Pago ({period})
              </h2>
              <p className="text-[11px] text-[#605E5C]">
                Flujo de efectivo, tarjeta bancaria, créditos y abonos
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="relative w-40 h-40 shrink-0">
                <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                  <circle cx="18" cy="18" r="14" fill="none" stroke="#EDEBE9" strokeWidth="4.5" />
                  {methodSegments.map((seg) => (
                    <circle
                      key={seg.label}
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="4.5"
                      strokeDasharray={`${(seg.pct * 87.96) / 100} 87.96`}
                      strokeDashoffset={`${-(seg.offset * 87.96) / 100}`}
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                  <span className="text-[10px] font-semibold text-[#605E5C] uppercase">
                    Operaciones
                  </span>
                  <span className="font-mono text-lg font-bold text-[#0F2744] tabular-nums">
                    {metrics.totalOps}
                  </span>
                </div>
              </div>

              <div className="flex-1 w-full space-y-2 tabular-nums">
                {methodSegments.map((seg) => (
                  <div key={seg.label} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="font-medium text-[#323130] truncate">{seg.label}</span>
                    </div>
                    <div className="text-right font-mono shrink-0">
                      <span className="font-bold text-[#0F2744]">{formatMXN(seg.value)}</span>
                      <span className="text-[#797775] ml-2">{Math.round(seg.pct)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Multi-Table Microsoft Fluent Pivot Workspace */}
        <div className="fluent-surface rounded-[6px] overflow-hidden">
          <div className="px-4 pt-2 bg-[#FAF9F8] border-b border-[#E1DFDD] flex flex-wrap items-center gap-1">
            {(
              [
                {
                  id: 'auditoria',
                  label: `Bitácora de Auditoría (${auditLogs.length})`,
                  icon: ShieldCheck,
                },
                {
                  id: 'cartera',
                  label: `Cartera de Clientes NFC (${customers.length})`,
                  icon: Users,
                },
                {
                  id: 'ventas',
                  label: `Ventas Recientes (${sales.length})`,
                  icon: Receipt,
                },
                {
                  id: 'cortes',
                  label: `Cortes Ciegos (${blindCuts.length})`,
                  icon: Lock,
                },
              ] as {
                id: DetailTab;
                label: string;
                icon: React.ComponentType<{ className?: string }>;
              }[]
            ).map((t) => {
              const Icon = t.icon;
              const active = detailTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDetailTab(t.id)}
                  className={`relative h-9 px-3 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                    active ? 'text-[#0067C0]' : 'text-[#605E5C] hover:text-[#201F1E]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                  {active && (
                    <span className="absolute left-1 right-1 bottom-0 h-[2px] bg-[#0067C0]" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="overflow-x-auto">
            {detailTab === 'auditoria' && (
              <table className="w-full text-xs text-left">
                <thead className="bg-[#FAF9F8] border-b border-[#E1DFDD] text-[#605E5C] font-semibold">
                  <tr>
                    <th className="px-4 py-2.5">Fecha / Hora</th>
                    <th className="px-4 py-2.5">Evento</th>
                    <th className="px-4 py-2.5">Responsable / Terminal</th>
                    <th className="px-4 py-2.5">Cliente / Concepto</th>
                    <th className="px-4 py-2.5">Detalle</th>
                    <th className="px-4 py-2.5 text-right">Monto</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F2F1] tabular-nums">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#FAF9F8]">
                      <td className="px-4 py-2.5 font-mono text-[#605E5C] whitespace-nowrap">
                        {log.timestamp}
                      </td>
                      <td
                        className={`px-4 py-2.5 whitespace-nowrap font-semibold ${
                          log.type === 'Excepción Tarjeta Maestra'
                            ? 'text-[#0067C0]'
                            : log.type === 'Tarjeta Revocada Rechazada'
                            ? 'text-[#C50F1F]'
                            : log.type === 'Penalización Olvido NFC'
                            ? 'text-[#986F0B]'
                            : 'text-[#201F1E]'
                        }`}
                      >
                        {log.type}
                      </td>
                      <td className="px-4 py-2.5">
                        <p className="font-semibold text-[#201F1E]">{log.actor}</p>
                        <p className="text-[10.5px] text-[#605E5C]">{log.terminal}</p>
                      </td>
                      <td className="px-4 py-2.5 font-medium text-[#0F2744]">{log.subject}</td>
                      <td className="px-4 py-2.5 text-[#605E5C] max-w-md">{log.detail}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-[#0F2744] whitespace-nowrap">
                        {log.amount !== undefined ? formatMXN(log.amount) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {detailTab === 'cartera' && (
              <table className="w-full text-xs text-left">
                <thead className="bg-[#FAF9F8] border-b border-[#E1DFDD] text-[#605E5C] font-semibold">
                  <tr>
                    <th className="px-4 py-2.5">Cliente</th>
                    <th className="px-4 py-2.5">UID Activo</th>
                    <th className="px-4 py-2.5">Estatus / Morosidad</th>
                    <th className="px-4 py-2.5 text-right">Límite</th>
                    <th className="px-4 py-2.5 text-right">Saldo Actual</th>
                    <th className="px-4 py-2.5 text-right">Cupo Disponible</th>
                    <th className="px-4 py-2.5 text-right">Puntos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F2F1] tabular-nums">
                  {customers.map((c) => {
                    const isOverdue =
                      c.currentBalance > 0 && c.daysOverdue >= rules.delinquencyToleranceDays;
                    return (
                      <tr
                        key={c.id}
                        className={isOverdue ? 'bg-[#FDF3F4]/60 hover:bg-[#FDF3F4]' : 'hover:bg-[#FAF9F8]'}
                      >
                        <td className="px-4 py-2.5 font-semibold text-[#0F2744]">
                          {c.name}
                          <span className="block text-[10.5px] font-normal text-[#605E5C]">
                            Tel. {c.phone}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[#323130]">{c.nfcUid}</td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`font-semibold ${
                              isOverdue ? 'text-[#C50F1F]' : 'text-[#107C10]'
                            }`}
                          >
                            {c.dueDateLabel}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono">
                          {formatMXN(c.creditLimit)}
                        </td>
                        <td
                          className={`px-4 py-2.5 text-right font-mono font-bold ${
                            isOverdue ? 'text-[#C50F1F]' : 'text-[#201F1E]'
                          }`}
                        >
                          {formatMXN(c.currentBalance)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-[#107C10] font-semibold">
                          {formatMXN(c.creditLimit - c.currentBalance)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-semibold text-[#0067C0]">
                          {c.points} pts
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            {detailTab === 'ventas' && (
              <table className="w-full text-xs text-left">
                <thead className="bg-[#FAF9F8] border-b border-[#E1DFDD] text-[#605E5C] font-semibold">
                  <tr>
                    <th className="px-4 py-2.5">Folio</th>
                    <th className="px-4 py-2.5">Fecha / Hora</th>
                    <th className="px-4 py-2.5">Terminal / Cajero</th>
                    <th className="px-4 py-2.5">Método</th>
                    <th className="px-4 py-2.5">Cliente / Notas</th>
                    <th className="px-4 py-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F2F1] tabular-nums">
                  {sales.map((s) => (
                    <tr key={s.id} className="hover:bg-[#FAF9F8]">
                      <td className="px-4 py-2.5 font-mono font-semibold text-[#0067C0]">
                        {s.folio}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[#605E5C] whitespace-nowrap">
                        {s.timestamp}
                      </td>
                      <td className="px-4 py-2.5 text-[#323130]">
                        {s.terminalName} · {s.cashierName}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-[#0F2744]">
                        {s.paymentMethod}
                      </td>
                      <td className="px-4 py-2.5 text-[#605E5C]">
                        {s.customerName ? `${s.customerName} (${s.customerUid})` : 'Público general'}
                        {s.masterAuthorizedBy && (
                          <span className="ml-2 text-[#0067C0] font-semibold">
                            · Excepción Maestra
                          </span>
                        )}
                        {s.withoutCard && (
                          <span className="ml-2 text-[#986F0B] font-semibold">
                            · Sin tarjeta (+{formatMXN(s.penaltyFee)})
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-[#0F2744]">
                        {formatMXN(s.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {detailTab === 'cortes' && (
              <table className="w-full text-xs text-left">
                <thead className="bg-[#FAF9F8] border-b border-[#E1DFDD] text-[#605E5C] font-semibold">
                  <tr>
                    <th className="px-4 py-2.5">Folio</th>
                    <th className="px-4 py-2.5">Cierre</th>
                    <th className="px-4 py-2.5">Terminal / Cajero</th>
                    <th className="px-4 py-2.5 text-right">Esperado</th>
                    <th className="px-4 py-2.5 text-right">Contado</th>
                    <th className="px-4 py-2.5 text-right">Diferencia</th>
                    <th className="px-4 py-2.5 text-right">Tarjeta</th>
                    <th className="px-4 py-2.5 text-right">Créditos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F2F1] tabular-nums">
                  {blindCuts.map((c) => (
                    <tr key={c.id} className="hover:bg-[#FAF9F8]">
                      <td className="px-4 py-2.5 font-mono font-semibold text-[#0067C0]">
                        {c.folio}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[#605E5C]">{c.closedAt}</td>
                      <td className="px-4 py-2.5">
                        {c.terminalName} · {c.cashierName}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono">
                        {formatMXN(c.expectedTotalCash)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold">
                        {formatMXN(c.countedCash)}
                      </td>
                      <td
                        className={`px-4 py-2.5 text-right font-mono font-bold ${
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
                      <td className="px-4 py-2.5 text-right font-mono">
                        {formatMXN(c.totalCard)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono">
                        {formatMXN(c.totalCredit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Executive Export Preview Modal (PDF & Excel) */}
      {exportModal && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Vista previa de exportación"
        >
          <div className="fluent-dialog rounded-[8px] w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="no-print px-5 py-3.5 bg-[#0F2744] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                {exportModal === 'pdf' ? (
                  <FileText className="w-4 h-4 text-emerald-400" />
                ) : (
                  <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                )}
                <h3 className="text-sm font-bold">
                  Vista Previa Ejecutiva —{' '}
                  {exportModal === 'pdf'
                    ? `Reporte PDF (${period})`
                    : `Hoja de Cálculo Excel (${period})`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setExportModal(null)}
                className="p-1 rounded hover:bg-white/10 text-slate-300 hover:text-white"
                aria-label="Cerrar vista previa"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 bg-[#F3F2F1]">
              <div className="print-only-container bg-white border border-[#E1DFDD] rounded-[6px] p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E1DFDD] pb-3">
                  <div>
                    <h4 className="font-display text-base font-bold text-[#0F2744]">
                      Abarrotes el Profe — Reporte Consolidado ({period})
                    </h4>
                    <p className="text-xs text-[#605E5C]">
                      Ferretería y Abarrotes · Guaymas, Sonora · Generado el {formatDateTimeNow()}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#605E5C]">
                    {exportModal === 'pdf' ? 'PDF / Imprimible' : 'Excel (.xlsx / .csv)'}
                  </span>
                </div>

                <table className="w-full text-xs border border-[#E1DFDD]">
                  <thead className="bg-[#FAF9F8] text-[#323130] font-semibold">
                    <tr>
                      <th className="px-3 py-2 text-left border-b border-[#E1DFDD]">Concepto</th>
                      <th className="px-3 py-2 text-left border-b border-[#E1DFDD]">Periodo</th>
                      <th className="px-3 py-2 text-right border-b border-[#E1DFDD]">
                        Monto (MXN)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F2F1] tabular-nums">
                    {excelRows.map((row) => (
                      <tr key={String(row[0])}>
                        <td className="px-3 py-2 text-[#201F1E]">{row[0]}</td>
                        <td className="px-3 py-2 text-[#605E5C]">{row[1]}</td>
                        <td className="px-3 py-2 text-right font-mono font-bold text-[#0F2744]">
                          {formatMXN(Number(row[2]))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div>
                  <p className="text-xs font-bold text-[#0F2744] mb-1.5">
                    Bitácora de Auditoría Reciente ({Math.min(5, auditLogs.length)} de{' '}
                    {auditLogs.length})
                  </p>
                  <div className="divide-y divide-[#F3F2F1] border border-[#E1DFDD] rounded-[4px]">
                    {auditLogs.slice(0, 5).map((log) => (
                      <div key={log.id} className="px-3 py-2 text-[11px] flex justify-between gap-3">
                        <div className="min-w-0">
                          <span className="font-bold text-[#0F2744]">{log.type}</span>
                          <span className="text-[#A19F9D]"> · </span>
                          <span className="text-[#323130]">{log.subject}</span>
                          <p className="text-[#605E5C] truncate">{log.detail}</p>
                        </div>
                        <span className="font-mono text-[#605E5C] shrink-0">{log.timestamp}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="no-print px-5 py-3 bg-white border-t border-[#E1DFDD] flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setExportModal(null)}
                className="h-8 px-4 rounded-[4px] border border-[#C8C6C4] text-xs font-semibold text-[#323130] hover:bg-[#F3F2F1] cursor-pointer"
              >
                Cerrar
              </button>
              {exportModal === 'pdf' ? (
                <>
                  <button
                    type="button"
                    onClick={handleDownloadHtmlPdf}
                    className="h-8 inline-flex items-center gap-1.5 px-4 rounded-[4px] border border-[#0067C0] text-[#0067C0] text-xs font-semibold hover:bg-[#EFF6FC] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Descargar Archivo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="h-8 inline-flex items-center gap-1.5 px-4 rounded-[4px] bg-[#0067C0] text-white text-xs font-semibold hover:bg-[#005A9E] cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Imprimir / Guardar PDF</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleDownloadExcel}
                  className="h-8 inline-flex items-center gap-1.5 px-4 rounded-[4px] bg-[#107C10] text-white text-xs font-semibold hover:bg-[#0E6A0E] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar Excel (.csv UTF-8)</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
