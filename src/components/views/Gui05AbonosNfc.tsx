import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Wallet,
  RefreshCw,
  Nfc,
  CheckCircle2,
  Ban,
  ShieldAlert,
  CreditCard,
  Banknote,
  Star,
  Search,
  AlertTriangle,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { AbonoRecord } from '../../types/pos';
import { formatMXN } from '../../utils/formatters';
import { ReceiptModal } from '../ReceiptModal';

type ModuleTab = 'abono' | 'reposicion';

export const Gui05AbonosNfc: React.FC = () => {
  const {
    customers,
    rules,
    abonos,
    lastNfcScan,
    isUidRevoked,
    findCustomerByUid,
    registerAbono,
    replaceNfcCard,
    addAuditLog,
    shift,
    pushToast,
  } = useStore();

  const [tab, setTab] = useState<ModuleTab>('abono');
  const [clientSearch, setClientSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(
    customers[1]?.id ?? customers[0]?.id ?? ''
  );
  const [abonoAmountStr, setAbonoAmountStr] = useState<string>('250');
  const [abonoMethod, setAbonoMethod] = useState<'Efectivo' | 'Tarjeta Bancaria'>('Efectivo');
  const [abonoVoucher, setAbonoVoucher] = useState<string>('');
  const [abonoCashReceivedStr, setAbonoCashReceivedStr] = useState<string>('');
  const [receiptAbono, setReceiptAbono] = useState<AbonoRecord | null>(null);
  const [revokedNoticeUid, setRevokedNoticeUid] = useState<string | null>(null);

  const [newUidInput, setNewUidInput] = useState<string>('');
  const [chargeMode, setChargeMode] = useState<'Efectivo' | 'Tarjeta Bancaria' | 'Cargo a Crédito'>(
    'Efectivo'
  );
  const [lastReplacementSummary, setLastReplacementSummary] = useState<{
    customerName: string;
    oldUid: string;
    newUid: string;
    fee: number;
  } | null>(null);

  const lastHandledSeqRef = useRef<number>(lastNfcScan?.seq ?? 0);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) ?? customers[0],
    [customers, selectedCustomerId]
  );

  const filteredCustomers = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.nfcUid.toLowerCase().includes(q) ||
        c.phone.includes(q)
    );
  }, [clientSearch, customers]);

  useEffect(() => {
    if (!lastNfcScan || lastNfcScan.seq === lastHandledSeqRef.current) return;
    if (lastNfcScan.targetView !== 'GUI-05') {
      lastHandledSeqRef.current = lastNfcScan.seq;
      return;
    }
    lastHandledSeqRef.current = lastNfcScan.seq;

    if (isUidRevoked(lastNfcScan.uid)) {
      setRevokedNoticeUid(lastNfcScan.uid);
      addAuditLog({
        type: 'Tarjeta Revocada Rechazada',
        actor: `${shift.cashierName} (${shift.cashierId})`,
        subject: `UID ${lastNfcScan.uid}`,
        detail: 'Intento de lectura de tarjeta revocada en módulo de Abonos/Reposición.',
      });
      pushToast('error', `Tarjeta revocada (${lastNfcScan.uid})`, 'UID inhabilitado permanentemente.');
      return;
    }

    const found = findCustomerByUid(lastNfcScan.uid);
    if (found) {
      setRevokedNoticeUid(null);
      setSelectedCustomerId(found.id);
      pushToast(
        'success',
        `Cliente identificado por NFC: ${found.name}`,
        `Deuda actual ${formatMXN(found.currentBalance)}`
      );
    }
  }, [
    addAuditLog,
    findCustomerByUid,
    isUidRevoked,
    lastNfcScan,
    pushToast,
    shift.cashierId,
    shift.cashierName,
  ]);

  const handleConfirmAbono = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    const amount = Number(abonoAmountStr);
    const cashRec = abonoCashReceivedStr ? Number(abonoCashReceivedStr) : undefined;
    const record = registerAbono({
      customerId: selectedCustomer.id,
      amount,
      method: abonoMethod,
      voucherNumber: abonoMethod === 'Tarjeta Bancaria' ? abonoVoucher : undefined,
      cashReceived: abonoMethod === 'Efectivo' ? cashRec : undefined,
    });
    if (record) {
      setReceiptAbono(record);
      setAbonoVoucher('');
      setAbonoCashReceivedStr('');
    }
  };

  const generateVirginUid = () => {
    const hex = () =>
      Math.floor(0x1000 + Math.random() * 0xefff)
        .toString(16)
        .toUpperCase();
    setNewUidInput(`04${hex().slice(0, 2)}-${hex()}`);
  };

  const handleConfirmReplacement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    if (!newUidInput.trim()) {
      pushToast('warning', 'Falta nuevo UID', 'Genera o acerca una tarjeta NFC virgen para vincular.');
      return;
    }
    const res = replaceNfcCard({
      customerId: selectedCustomer.id,
      newUid: newUidInput,
      chargeMode,
    });
    if (res) {
      setLastReplacementSummary({
        customerName: selectedCustomer.name,
        oldUid: res.oldUid,
        newUid: res.newUid,
        fee: res.fee,
      });
      setNewUidInput('');
    }
  };

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Fluent Command Header */}
      <div className="px-5 py-2.5 bg-white border-b border-[#E1DFDD] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          <h1 className="text-[16px] font-bold text-[#0F2744] leading-tight">
            Módulo de Abonos y Gestión de Tarjetas NFC
          </h1>
          <p className="text-[11px] text-[#605E5C]">
            GUI-05 · {customers.length} clientes registrados · Acerca una tarjeta NFC o selecciona en el directorio
          </p>
        </div>

        {/* Fluent Pivot Tabs */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setTab('abono')}
            className={`relative h-8 px-3.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              tab === 'abono'
                ? 'bg-[#EFF6FC] text-[#0067C0]'
                : 'text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#201F1E]'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>Registrar Abono</span>
            {tab === 'abono' && (
              <span className="absolute left-2 right-2 bottom-0 h-[2px] bg-[#0067C0] rounded-full" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab('reposicion')}
            className={`relative h-8 px-3.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              tab === 'reposicion'
                ? 'bg-[#EFF6FC] text-[#0067C0]'
                : 'text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#201F1E]'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reposición de Tarjeta NFC</span>
            {tab === 'reposicion' && (
              <span className="absolute left-2 right-2 bottom-0 h-[2px] bg-[#0067C0] rounded-full" />
            )}
          </button>
        </div>
      </div>

      {/* Desktop Master-Detail Split Body */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* Left Master Pane: Searchable Client Directory (10 customers) */}
        <div className="w-full lg:w-[320px] xl:w-[350px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-[#E1DFDD] flex flex-col min-h-0">
          <div className="p-3 border-b border-[#E1DFDD] bg-[#FAF9F8]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#605E5C] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={clientSearch}
                onChange={(e) => setClientSearch(e.target.value)}
                placeholder="Buscar cliente o UID NFC..."
                className="w-full h-8 pl-8 pr-3 bg-white border border-[#C8C6C4] rounded-[4px] text-xs focus:outline-none focus:border-[#0067C0]"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto thin-scrollbar divide-y divide-[#F3F2F1]">
            {filteredCustomers.map((c) => {
              const isSelected = c.id === selectedCustomer?.id;
              const isOverdue =
                c.currentBalance > 0 && c.daysOverdue >= rules.delinquencyToleranceDays;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedCustomerId(c.id);
                    setLastReplacementSummary(null);
                  }}
                  className={`w-full text-left px-3.5 py-2.5 transition-colors cursor-pointer relative ${
                    isSelected ? 'bg-[#EFF6FC]' : 'hover:bg-[#FAF9F8]'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] bg-[#0067C0] rounded-r-full" />
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#0F2744] truncate">
                      {c.name}
                    </span>
                    <span
                      className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                        isOverdue
                          ? 'text-[#C50F1F]'
                          : c.currentBalance > 0
                          ? 'text-[#201F1E]'
                          : 'text-[#107C10]'
                      }`}
                    >
                      {formatMXN(c.currentBalance)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5 text-[10.5px]">
                    <span className="font-mono text-[#605E5C]">{c.nfcUid}</span>
                    {isOverdue ? (
                      <span className="text-[#C50F1F] font-semibold inline-flex items-center gap-0.5">
                        <AlertTriangle className="w-3 h-3" />
                        {c.daysOverdue}d vencido
                      </span>
                    ) : (
                      <span className="text-[#605E5C] font-mono tabular-nums">
                        {c.points} pts
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Detail Workspace */}
        <div className="flex-1 overflow-y-auto thin-scrollbar p-5 space-y-4">
          {revokedNoticeUid && (
            <div className="p-3.5 rounded-[6px] bg-[#FDF3F4] border border-[#F1BBBC] text-xs text-[#A4262C] flex items-center gap-2.5">
              <ShieldAlert className="w-4 h-4 text-[#C50F1F] shrink-0" />
              <span>
                Tarjeta <strong className="font-mono">{revokedNoticeUid}</strong> revocada permanentemente y rechazada. Selecciona al cliente en el directorio o acerca su tarjeta activa.
              </span>
            </div>
          )}

          {selectedCustomer && (
            <>
              {/* Selected Client KPI Strip */}
              <div className="fluent-surface rounded-[6px] p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-[#0F2744]">
                      {selectedCustomer.name}
                    </h2>
                    <span className="font-mono text-xs text-[#605E5C]">
                      · UID {selectedCustomer.nfcUid} · Tel. {selectedCustomer.phone}
                    </span>
                  </div>
                  <p className="text-xs text-[#605E5C] mt-0.5">
                    {selectedCustomer.dueDateLabel}
                  </p>
                </div>

                <div className="flex items-center gap-6 tabular-nums">
                  <div>
                    <p className="text-[10.5px] text-[#605E5C]">Deuda Actual</p>
                    <p
                      className={`font-mono text-lg font-bold ${
                        selectedCustomer.currentBalance > 0 ? 'text-[#C50F1F]' : 'text-[#107C10]'
                      }`}
                    >
                      {formatMXN(selectedCustomer.currentBalance)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10.5px] text-[#605E5C]">Cupo Disponible</p>
                    <p className="font-mono text-lg font-bold text-[#0F2744]">
                      {formatMXN(selectedCustomer.creditLimit - selectedCustomer.currentBalance)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10.5px] text-[#605E5C]">Puntos</p>
                    <p className="font-mono text-lg font-bold text-[#107C10] flex items-center gap-1">
                      <Star className="w-4 h-4" />
                      {selectedCustomer.points}
                    </p>
                  </div>
                </div>
              </div>

              {/* TAB 1: REGISTRAR ABONO */}
              {tab === 'abono' && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
                  <form
                    onSubmit={handleConfirmAbono}
                    className="xl:col-span-7 fluent-surface rounded-[6px] p-5 space-y-4"
                  >
                    <h3 className="text-sm font-bold text-[#0F2744] border-b border-[#F3F2F1] pb-2.5">
                      Captura de Abono Parcial o Liquidación Total
                    </h3>

                    <div>
                      <label
                        htmlFor="abono-amount"
                        className="block text-xs font-semibold text-[#323130] mb-1.5"
                      >
                        Monto a Abonar (MXN)
                      </label>
                      <input
                        id="abono-amount"
                        type="number"
                        min="1"
                        step="0.5"
                        max={
                          selectedCustomer.currentBalance > 0
                            ? selectedCustomer.currentBalance
                            : undefined
                        }
                        value={abonoAmountStr}
                        onChange={(e) => setAbonoAmountStr(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-[4px] border border-[#C8C6C4] border-b-[#605E5C] font-mono text-xl font-bold text-[#0F2744] tabular-nums focus:outline-none focus:border-[#0067C0] focus:border-b-2"
                      />
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {[100, 250, 500].map((val) => (
                          <button
                            key={val}
                            type="button"
                            disabled={selectedCustomer.currentBalance <= 0}
                            onClick={() =>
                              setAbonoAmountStr(
                                String(Math.min(val, selectedCustomer.currentBalance))
                              )
                            }
                            className="h-7 px-2.5 rounded-[4px] border border-[#D2D0CE] bg-[#FAF9F8] text-xs font-mono font-semibold text-[#323130] hover:bg-[#EDEBE9] disabled:opacity-40 cursor-pointer"
                          >
                            ${val}
                          </button>
                        ))}
                        <button
                          type="button"
                          disabled={selectedCustomer.currentBalance <= 0}
                          onClick={() =>
                            setAbonoAmountStr(selectedCustomer.currentBalance.toFixed(2))
                          }
                          className="h-7 px-3 rounded-[4px] border border-[#107C10]/40 bg-[#F3FAF3] text-xs font-semibold text-[#107C10] hover:bg-[#E6F4E6] disabled:opacity-40 cursor-pointer"
                        >
                          Liquidar Total ({formatMXN(selectedCustomer.currentBalance)})
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setAbonoMethod('Efectivo')}
                        className={`h-10 rounded-[4px] border text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                          abonoMethod === 'Efectivo'
                            ? 'bg-[#0067C0] text-white border-[#0067C0]'
                            : 'bg-white text-[#323130] border-[#C8C6C4] hover:bg-[#F3F2F1]'
                        }`}
                      >
                        <Banknote className="w-4 h-4" />
                        <span>Efectivo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setAbonoMethod('Tarjeta Bancaria')}
                        className={`h-10 rounded-[4px] border text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                          abonoMethod === 'Tarjeta Bancaria'
                            ? 'bg-[#0067C0] text-white border-[#0067C0]'
                            : 'bg-white text-[#323130] border-[#C8C6C4] hover:bg-[#F3F2F1]'
                        }`}
                      >
                        <CreditCard className="w-4 h-4" />
                        <span>Tarjeta Bancaria</span>
                      </button>
                    </div>

                    {abonoMethod === 'Efectivo' ? (
                      <div>
                        <label
                          htmlFor="abono-received"
                          className="block text-xs font-semibold text-[#323130] mb-1"
                        >
                          Efectivo Recibido (opcional para cambio)
                        </label>
                        <input
                          id="abono-received"
                          type="number"
                          min="0"
                          step="1"
                          value={abonoCashReceivedStr}
                          onChange={(e) => setAbonoCashReceivedStr(e.target.value)}
                          placeholder="Exacto"
                          className="w-full h-9 px-3 rounded-[4px] border border-[#C8C6C4] font-mono text-xs text-[#0F2744]"
                        />
                      </div>
                    ) : (
                      <div>
                        <label
                          htmlFor="abono-voucher"
                          className="block text-xs font-semibold text-[#323130] mb-1"
                        >
                          Número de Voucher (Opcional — nunca bloquea el abono)
                        </label>
                        <input
                          id="abono-voucher"
                          type="text"
                          value={abonoVoucher}
                          onChange={(e) => setAbonoVoucher(e.target.value)}
                          placeholder="Opcional"
                          className="w-full h-9 px-3 rounded-[4px] border border-[#C8C6C4] font-mono text-xs text-[#0F2744]"
                        />
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={selectedCustomer.currentBalance <= 0}
                      className="w-full h-11 rounded-[4px] bg-[#107C10] hover:bg-[#0E6A0E] disabled:bg-[#C8C6C4] text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Registrar Abono y Emitir Comprobante</span>
                    </button>
                  </form>

                  {/* Preloaded + Live Abonos History */}
                  <div className="xl:col-span-5 fluent-surface rounded-[6px] overflow-hidden">
                    <div className="px-4 py-3 bg-[#FAF9F8] border-b border-[#E1DFDD]">
                      <h3 className="text-xs font-bold text-[#0F2744]">
                        Historial de Abonos Recientes ({abonos.length})
                      </h3>
                    </div>
                    <div className="divide-y divide-[#F3F2F1] max-h-[360px] overflow-y-auto thin-scrollbar">
                      {abonos.map((ab) => (
                        <div
                          key={ab.id}
                          className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs hover:bg-[#FAF9F8]"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-[#201F1E] truncate">
                              {ab.customerName}
                            </p>
                            <p className="text-[10.5px] text-[#605E5C] font-mono">
                              {ab.folio} · {ab.method}
                            </p>
                          </div>
                          <div className="text-right font-mono tabular-nums shrink-0">
                            <p className="font-bold text-[#107C10]">
                              +{formatMXN(ab.amount)}
                            </p>
                            <p className="text-[10.5px] text-[#605E5C]">
                              Resta {formatMXN(ab.newBalance)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: REPOSICIÓN DE TARJETA NFC */}
              {tab === 'reposicion' && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
                  <form
                    onSubmit={handleConfirmReplacement}
                    className="xl:col-span-7 fluent-surface rounded-[6px] p-5 space-y-4"
                  >
                    <h3 className="text-sm font-bold text-[#0F2744] border-b border-[#F3F2F1] pb-2.5">
                      Revocación de UID Extraviado y Vinculación de Tarjeta Nueva
                    </h3>

                    <div className="p-3.5 rounded-[4px] bg-[#FDF3F4] border border-[#F1BBBC] flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-[#A4262C] flex items-center gap-1.5">
                          <Ban className="w-4 h-4 text-[#C50F1F]" />
                          <span>UID Actual a Revocar Permanentemente</span>
                        </p>
                        <p className="text-[11px] text-[#750B1C] mt-0.5">
                          Deuda ({formatMXN(selectedCustomer.currentBalance)}) y puntos ({selectedCustomer.points} pts) se conservan intactos.
                        </p>
                      </div>
                      <span className="font-mono text-sm font-bold text-[#A4262C] bg-white px-2.5 py-1 rounded-[4px] border border-[#F1BBBC] shrink-0">
                        {selectedCustomer.nfcUid}
                      </span>
                    </div>

                    <div>
                      <label
                        htmlFor="new-uid"
                        className="block text-xs font-semibold text-[#323130] mb-1.5"
                      >
                        Nuevo UID de Tarjeta NFC Virgen
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="new-uid"
                          type="text"
                          value={newUidInput}
                          onChange={(e) => setNewUidInput(e.target.value.toUpperCase())}
                          placeholder="Ej. 04D8-77F1"
                          className="flex-1 h-9 px-3 rounded-[4px] border border-[#C8C6C4] font-mono text-xs font-bold text-[#0F2744] uppercase focus:outline-none focus:border-[#0067C0]"
                        />
                        <button
                          type="button"
                          onClick={generateVirginUid}
                          className="h-9 px-3.5 rounded-[4px] bg-[#0F2744] hover:bg-[#16365C] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <Nfc className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Simular Tarjeta Virgen</span>
                        </button>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-[4px] bg-[#FAF9F8] border border-[#E1DFDD] space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#323130]">
                          Costo de Reposición Vigente (GUI-09)
                        </span>
                        <span className="font-mono text-base font-bold text-[#0F2744] tabular-nums">
                          {formatMXN(rules.cardReplacementFee)}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {(['Efectivo', 'Tarjeta Bancaria', 'Cargo a Crédito'] as const).map(
                          (mode) => (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => setChargeMode(mode)}
                              className={`h-8 px-2 rounded-[4px] border text-[11.5px] font-semibold transition-colors cursor-pointer ${
                                chargeMode === mode
                                  ? 'bg-[#0067C0] text-white border-[#0067C0]'
                                  : 'bg-white text-[#323130] border-[#C8C6C4] hover:bg-[#EDEBE9]'
                              }`}
                            >
                              {mode}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full h-11 rounded-[4px] bg-[#C50F1F] hover:bg-[#A4262C] text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>
                        Revocar UID Anterior y Activar Nueva Tarjeta ({formatMXN(rules.cardReplacementFee)})
                      </span>
                    </button>
                  </form>

                  <div className="xl:col-span-5 fluent-surface rounded-[6px] p-4 space-y-3">
                    <h3 className="text-xs font-bold text-[#0F2744]">
                      Ciclo de Vida de Tarjetas — {selectedCustomer.name}
                    </h3>
                    <div className="p-3 rounded-[4px] bg-[#F3FAF3] border border-[#107C10]/30 flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#107C10]">UID Activo</span>
                      <span className="font-mono font-bold text-[#107C10]">
                        {selectedCustomer.nfcUid}
                      </span>
                    </div>
                    <div className="p-3 rounded-[4px] bg-[#FAF9F8] border border-[#E1DFDD] text-xs">
                      <p className="font-semibold text-[#323130] mb-1.5">
                        UIDs Revocados ({selectedCustomer.revokedUids.length})
                      </p>
                      {selectedCustomer.revokedUids.length === 0 ? (
                        <p className="text-[#605E5C]">Sin revocaciones previas.</p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {selectedCustomer.revokedUids.map((uid) => (
                            <span
                              key={uid}
                              className="font-mono text-[11px] font-semibold text-[#A4262C] bg-[#FDF3F4] border border-[#F1BBBC] px-2 py-0.5 rounded-[3px]"
                            >
                              {uid} · Revocada
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {lastReplacementSummary && (
                      <div className="p-3 rounded-[4px] bg-[#F3FAF3] border border-[#107C10]/40 text-xs text-[#107C10] space-y-1">
                        <p className="font-bold flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Reposición completada</span>
                        </p>
                        <p className="font-mono text-[11px] text-[#201F1E]">
                          {lastReplacementSummary.oldUid} (Revocado) → {lastReplacementSummary.newUid} (Activo)
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <ReceiptModal abono={receiptAbono} onClose={() => setReceiptAbono(null)} />
    </div>
  );
};
