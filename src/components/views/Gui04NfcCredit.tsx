import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Nfc,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Ban,
  UserX,
  CheckCircle2,
  Trash2,
  Sparkles,
  ArrowRight,
  Star,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { MASTER_CARD_INFO } from '../../data/initialData';
import { SaleRecord } from '../../types/pos';
import { formatMXN, formatQty } from '../../utils/formatters';
import { ReceiptModal } from '../ReceiptModal';

export const Gui04NfcCredit: React.FC = () => {
  const {
    detailedCart,
    cartSubtotal,
    customers,
    rules,
    lastNfcScan,
    isUidRevoked,
    findCustomerByUid,
    removeFromCart,
    loadDemoCart,
    completeSale,
    addAuditLog,
    shift,
    setActiveView,
    pushToast,
  } = useStore();

  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [withoutCardMode, setWithoutCardMode] = useState<boolean>(false);
  const [revokedAlertUid, setRevokedAlertUid] = useState<string | null>(null);
  const [awaitingMaster, setAwaitingMaster] = useState<boolean>(false);
  const [masterAuthorized, setMasterAuthorized] = useState<boolean>(false);
  const [receiptSale, setReceiptSale] = useState<SaleRecord | null>(null);

  const lastHandledSeqRef = useRef<number>(lastNfcScan?.seq ?? 0);

  const restrictedItems = useMemo(
    () => detailedCart.filter((i) => !i.product.creditEligible),
    [detailedCart]
  );

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) ?? null,
    [customers, selectedCustomerId]
  );

  // React to live NFC Simulator taps while on GUI-04
  useEffect(() => {
    if (!lastNfcScan || lastNfcScan.seq === lastHandledSeqRef.current) return;
    if (lastNfcScan.targetView !== 'GUI-04') {
      lastHandledSeqRef.current = lastNfcScan.seq;
      return;
    }
    lastHandledSeqRef.current = lastNfcScan.seq;

    const uid = lastNfcScan.uid;

    // 1. Master card tapped
    if (lastNfcScan.kind === 'master' || uid === MASTER_CARD_INFO.uid) {
      if (restrictedItems.length > 0 && (awaitingMaster || selectedCustomer)) {
        setMasterAuthorized(true);
        setAwaitingMaster(false);
        const itemNames = restrictedItems.map((i) => i.product.name).join(', ');
        addAuditLog({
          type: 'Excepción Tarjeta Maestra',
          actor: `${MASTER_CARD_INFO.supervisorName} (${MASTER_CARD_INFO.uid})`,
          subject: `${selectedCustomer?.name ?? 'Ticket activo'} · ${itemNames}`,
          detail:
            'Desbloqueo puntual de artículo(s) restringido(s) en crédito NFC. La regla global del catálogo permanece intacta.',
          amount: restrictedItems.reduce((acc, i) => acc + i.subtotal, 0),
        });
        pushToast(
          'success',
          'Excepción autorizada con Tarjeta Maestra',
          `Liberado únicamente para este ticket por ${MASTER_CARD_INFO.supervisorName}.`
        );
      } else {
        pushToast(
          'info',
          `Tarjeta Maestra ${MASTER_CARD_INFO.uid} leída`,
          'Acerca primero la tarjeta del cliente o presiona "Autorizar excepción" cuando haya artículos bloqueados.'
        );
      }
      return;
    }

    // 2. If explicitly awaiting Master card, reject non-master cards
    if (awaitingMaster) {
      pushToast(
        'error',
        'Tarjeta sin privilegios de supervisor',
        `Se requiere Tarjeta Maestra (${MASTER_CARD_INFO.uid}) para liberar este bloqueo.`
      );
      return;
    }

    // 3. Revoked card check
    if (isUidRevoked(uid)) {
      setRevokedAlertUid(uid);
      setSelectedCustomerId(null);
      setWithoutCardMode(false);
      addAuditLog({
        type: 'Tarjeta Revocada Rechazada',
        actor: `${shift.cashierName} (${shift.cashierId})`,
        subject: `UID ${uid}`,
        detail:
          'Intento de compra a crédito con tarjeta NFC revocada permanentemente. Operación rechazada.',
      });
      pushToast('error', `Tarjeta NFC revocada (${uid})`, 'Operación rechazada por seguridad.');
      return;
    }

    // 4. Valid client card
    const customer = findCustomerByUid(uid);
    if (customer) {
      setRevokedAlertUid(null);
      setWithoutCardMode(false);
      setSelectedCustomerId(customer.id);
      setMasterAuthorized(false);
      setAwaitingMaster(false);
      pushToast(
        'success',
        `Tarjeta NFC leída: ${customer.name}`,
        `UID ${customer.nfcUid} · Cupo disponible ${formatMXN(
          customer.creditLimit - customer.currentBalance
        )}`
      );
    }
  }, [
    addAuditLog,
    awaitingMaster,
    findCustomerByUid,
    isUidRevoked,
    lastNfcScan,
    pushToast,
    restrictedItems,
    selectedCustomer,
    shift.cashierId,
    shift.cashierName,
  ]);

  const penaltyApplied = withoutCardMode ? rules.forgottenCardPenalty : 0;
  const totalWithPenalty = Number((cartSubtotal + penaltyApplied).toFixed(2));
  const availableCredit = selectedCustomer
    ? Number(Math.max(0, selectedCustomer.creditLimit - selectedCustomer.currentBalance).toFixed(2))
    : 0;
  const exceedsLimit = selectedCustomer !== null && totalWithPenalty > availableCredit;
  const isBlockedByRestricted = restrictedItems.length > 0 && !masterAuthorized;
  const isOverdue =
    selectedCustomer !== null &&
    selectedCustomer.daysOverdue >= rules.delinquencyToleranceDays;

  const canConfirmCredit =
    detailedCart.length > 0 &&
    selectedCustomer !== null &&
    !isBlockedByRestricted &&
    !exceedsLimit;

  const handleConfirmCredit = () => {
    if (!canConfirmCredit || !selectedCustomer) return;

    const record = completeSale({
      paymentMethod: 'Crédito NFC',
      cashAmount: 0,
      cardAmount: 0,
      creditAmount: totalWithPenalty,
      customerId: selectedCustomer.id,
      penaltyFee: penaltyApplied,
      masterAuthorizedBy: masterAuthorized
        ? `${MASTER_CARD_INFO.supervisorName} (${MASTER_CARD_INFO.uid})`
        : undefined,
      withoutCard: withoutCardMode,
    });

    if (record) {
      setReceiptSale(record);
      setSelectedCustomerId(null);
      setWithoutCardMode(false);
      setMasterAuthorized(false);
      setAwaitingMaster(false);
      pushToast(
        'success',
        `Venta a crédito registrada (${record.folio})`,
        `${selectedCustomer.name} · Nuevo saldo ${formatMXN(record.customerNewBalance ?? 0)}`
      );
    }
  };

  return (
    <div className="h-full flex flex-col overflow-hidden bg-[#F3F2F1]">
      {/* Fluent Desktop Command Header */}
      <div className="shrink-0 bg-white border-b border-[#E1DFDD] px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-bold text-[#201F1E] leading-tight">
            Flujo de Crédito con Tarjeta NFC
          </h1>
          <p className="text-[11px] text-[#605E5C]">
            GUI-04 · Validación NFC local, bloqueo de restringidos y excepción auditada con Tarjeta Maestra
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setWithoutCardMode((prev) => {
              const next = !prev;
              if (next) {
                setRevokedAlertUid(null);
                setAwaitingMaster(false);
                if (!selectedCustomerId && customers[0]) {
                  setSelectedCustomerId(customers[0].id);
                }
              } else {
                setSelectedCustomerId(null);
              }
              return next;
            });
          }}
          className={`h-8 px-3 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 border transition-colors whitespace-nowrap cursor-pointer ${
            withoutCardMode
              ? 'bg-[#FFF4CE] text-[#986F0B] border-[#E0B74C] hover:bg-[#FDEBA8]'
              : 'bg-white text-[#201F1E] border-[#C8C6C4] hover:bg-[#F3F2F1]'
          }`}
        >
          <UserX className="w-3.5 h-3.5 shrink-0" />
          <span>
            {withoutCardMode
              ? `Modo Sin Tarjeta Activo (+${formatMXN(rules.forgottenCardPenalty)})`
              : `Crédito sin tarjeta (aplica penalización ${formatMXN(rules.forgottenCardPenalty)})`}
          </span>
        </button>
      </div>

      {/* Scrollable Workspace */}
      <div className="flex-1 overflow-y-auto p-5">
        <div className="max-w-6xl mx-auto">
          {detailedCart.length === 0 ? (
            <div className="fluent-surface rounded-[6px] p-10 text-center max-w-xl mx-auto">
              <p className="text-sm font-bold text-[#201F1E]">
                El carrito está vacío para operar crédito NFC
              </p>
              <p className="text-xs text-[#605E5C] mt-1">
                Carga un carrito de prueba con artículos restringidos (Cajetilla de cigarros) para demostrar el bloqueo automático y el desbloqueo con Tarjeta Maestra.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => loadDemoCart(true)}
                  className="h-9 inline-flex items-center gap-2 px-4 rounded-[4px] bg-[#0067C0] text-white text-xs font-semibold hover:bg-[#005A9E] transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Cargar carrito con Cigarros (Demo bloqueo)</span>
                </button>
                <button
                  type="button"
                  onClick={() => loadDemoCart(false)}
                  className="h-9 px-4 rounded-[4px] border border-[#C8C6C4] bg-white text-xs font-semibold text-[#201F1E] hover:bg-[#F3F2F1] transition-colors cursor-pointer"
                >
                  Cargar carrito apto crédito
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Left Column: Active Cart & Restrictions Summary */}
              <div className="lg:col-span-5 fluent-surface rounded-[6px] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold text-[#201F1E]">
                    Artículos del Ticket ({detailedCart.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveView('GUI-02')}
                    className="text-xs font-semibold text-[#0067C0] hover:underline cursor-pointer"
                  >
                    Editar carrito
                  </button>
                </div>

                <div className="divide-y divide-[#EDEBE9] border-y border-[#E1DFDD]">
                  {detailedCart.map(({ product, quantity, subtotal }) => (
                    <div
                      key={product.id}
                      className={`py-2.5 flex items-center justify-between gap-2 text-xs ${
                        !product.creditEligible ? 'bg-[#FDF3F4] -mx-2 px-2 rounded-[4px]' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#201F1E] truncate">
                          {product.name}
                        </p>
                        <p className="text-[11px] text-[#605E5C] font-mono tabular-nums">
                          {formatQty(quantity, product.isFractional)} {product.unit} ×{' '}
                          {formatMXN(product.price)}
                        </p>
                        {!product.creditEligible && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#C50F1F] mt-0.5">
                            <Ban className="w-3 h-3" />
                            NO APTO PARA CRÉDITO
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono font-bold text-[#201F1E] tabular-nums">
                          {formatMXN(subtotal)}
                        </span>
                        {!product.creditEligible && !masterAuthorized && (
                          <button
                            type="button"
                            onClick={() => removeFromCart(product.id)}
                            className="p-1 text-[#C50F1F] hover:bg-[#FDE7E9] rounded-[4px] cursor-pointer"
                            title="Retirar artículo restringido"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}

                  {withoutCardMode && (
                    <div className="py-2.5 flex items-center justify-between gap-2 text-xs bg-[#FFF4CE] -mx-2 px-2 rounded-[4px]">
                      <div>
                        <p className="font-bold text-[#986F0B]">
                          Cargo por olvido de tarjeta NFC
                        </p>
                        <p className="text-[11px] text-[#986F0B]">
                          Regla global configurable (GUI-09)
                        </p>
                      </div>
                      <span className="font-mono font-bold text-[#986F0B] tabular-nums">
                        +{formatMXN(penaltyApplied)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="space-y-1 text-xs tabular-nums">
                  <div className="flex justify-between text-[#605E5C]">
                    <span>Subtotal mercancía</span>
                    <span className="font-mono">{formatMXN(cartSubtotal)}</span>
                  </div>
                  {penaltyApplied > 0 && (
                    <div className="flex justify-between text-[#986F0B] font-semibold">
                      <span>Penalización olvido tarjeta</span>
                      <span className="font-mono">+{formatMXN(penaltyApplied)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-baseline pt-2 border-t border-[#E1DFDD]">
                    <span className="font-bold text-[#201F1E] uppercase">
                      Total a Crédito
                    </span>
                    <span className="font-mono text-2xl font-extrabold text-[#0F2744]">
                      {formatMXN(totalWithPenalty)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Column: NFC Identification, Restricted Alert & Master Override */}
              <div className="lg:col-span-7 space-y-4">
                {/* Revoked Card Security Alert */}
                {revokedAlertUid && (
                  <div className="p-4 rounded-[6px] bg-[#FDF3F4] border border-[#F1BBBC] space-y-1.5">
                    <div className="flex items-center gap-2 text-[#C50F1F]">
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                      <h3 className="text-xs font-bold">
                        Tarjeta NFC Revocada — Acceso Rechazado ({revokedAlertUid})
                      </h3>
                    </div>
                    <p className="text-xs text-[#A4262C] leading-relaxed">
                      El identificador <span className="font-mono font-bold">{revokedAlertUid}</span> se encuentra bloqueado permanentemente por extravío o reposición. El intento fue registrado en la bitácora de auditoría.
                    </p>
                  </div>
                )}

                {/* Without-Card Manual Customer Selector */}
                {withoutCardMode && (
                  <div className="fluent-surface rounded-[6px] border-[#E0B74C] p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold text-[#986F0B]">
                        Búsqueda Manual — Crédito sin Tarjeta NFC ({customers.length} clientes)
                      </h3>
                      <span className="font-mono text-xs font-bold text-[#986F0B]">
                        Penalización: +{formatMXN(rules.forgottenCardPenalty)}
                      </span>
                    </div>
                    <select
                      value={selectedCustomerId ?? ''}
                      onChange={(e) => {
                        setSelectedCustomerId(e.target.value);
                        setMasterAuthorized(false);
                        setAwaitingMaster(false);
                      }}
                      aria-label="Seleccionar cliente manualmente"
                      className="w-full h-9 px-3 rounded-[4px] border border-[#C8C6C4] text-xs font-semibold text-[#201F1E] bg-white focus:outline-none focus:border-[#0067C0]"
                    >
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} · UID {c.nfcUid} · Cupo disponible{' '}
                          {formatMXN(c.creditLimit - c.currentBalance)}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-[#986F0B]">
                      Se sumará automáticamente el cargo disuasorio vigente ({formatMXN(rules.forgottenCardPenalty)}) al ticket y a la cuenta del cliente.
                    </p>
                  </div>
                )}

                {/* Waiting for NFC Card State */}
                {!selectedCustomer && !withoutCardMode && (
                  <div className="fluent-surface rounded-[6px] p-8 text-center space-y-3">
                    <div className="w-14 h-14 rounded-[6px] bg-[#EFF6FC] border border-[#B3D6F2] mx-auto flex items-center justify-center text-[#0067C0]">
                      <Nfc className="w-7 h-7" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-[#201F1E]">
                        Esperando lectura de Tarjeta NFC del Cliente
                      </h2>
                      <p className="text-xs text-[#605E5C] mt-1 max-w-md mx-auto leading-relaxed">
                        Acerca la tarjeta NFC del cliente usando el panel{' '}
                        <strong className="text-[#201F1E]">Simulador Lector NFC USB</strong> (derecha). El chip almacena únicamente el UID; los saldos se consultan en la base local.
                      </p>
                    </div>
                  </div>
                )}

                {/* Client Minimalist Profile (ONLY allowed fields) */}
                {selectedCustomer && (
                  <div className="fluent-surface rounded-[6px] p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#EDEBE9]">
                      <div>
                        <p className="font-mono text-[11px] font-semibold text-[#605E5C]">
                          UID: {selectedCustomer.nfcUid}
                        </p>
                        <h2 className="text-base font-bold text-[#201F1E]">
                          {selectedCustomer.name}
                        </h2>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-[#107C10] bg-[#DFF6DD] border border-[#A7D7A7] px-2.5 py-1 rounded-[4px]">
                        <Star className="w-3.5 h-3.5 shrink-0" />
                        <span>{selectedCustomer.points} pts</span>
                      </div>
                    </div>

                    {/* Delinquency Alert */}
                    {isOverdue && (
                      <div className="p-3 rounded-[4px] bg-[#FDF3F4] border border-[#F1BBBC] text-xs text-[#C50F1F] flex items-start gap-2.5">
                        <AlertTriangle className="w-4 h-4 text-[#C50F1F] shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold">
                            Alerta de Morosidad Activa ({selectedCustomer.daysOverdue} días de atraso)
                          </p>
                          <p className="mt-0.5 text-[#A4262C]">
                            Supera la tolerancia configurada de {rules.delinquencyToleranceDays} días (GUI-09). {selectedCustomer.dueDateLabel}.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Financial Metrics Grid */}
                    <div className="grid grid-cols-3 gap-2.5 tabular-nums">
                      <div className="p-3 rounded-[4px] bg-[#FAF9F8] border border-[#E1DFDD]">
                        <p className="text-[11px] font-medium text-[#605E5C]">
                          Límite de crédito
                        </p>
                        <p className="font-mono text-base font-bold text-[#201F1E] mt-0.5">
                          {formatMXN(selectedCustomer.creditLimit)}
                        </p>
                      </div>
                      <div className="p-3 rounded-[4px] bg-[#FAF9F8] border border-[#E1DFDD]">
                        <p className="text-[11px] font-medium text-[#605E5C]">
                          Saldo actual
                        </p>
                        <p
                          className={`font-mono text-base font-bold mt-0.5 ${
                            isOverdue ? 'text-[#C50F1F]' : 'text-[#201F1E]'
                          }`}
                        >
                          {formatMXN(selectedCustomer.currentBalance)}
                        </p>
                      </div>
                      <div className="p-3 rounded-[4px] bg-[#FAF9F8] border border-[#E1DFDD]">
                        <p className="text-[11px] font-medium text-[#605E5C]">
                          Cupo disponible
                        </p>
                        <p
                          className={`font-mono text-base font-bold mt-0.5 ${
                            exceedsLimit ? 'text-[#C50F1F]' : 'text-[#107C10]'
                          }`}
                        >
                          {formatMXN(availableCredit)}
                        </p>
                      </div>
                    </div>

                    {/* Credit Limit Block */}
                    {exceedsLimit && (
                      <div className="p-3.5 rounded-[4px] bg-[#FDF3F4] border border-[#F1BBBC] space-y-2">
                        <p className="text-xs font-bold text-[#C50F1F] flex items-center gap-1.5">
                          <Ban className="w-4 h-4 shrink-0" />
                          <span>
                            Límite de crédito excedido por{' '}
                            {formatMXN(totalWithPenalty - availableCredit)}
                          </span>
                        </p>
                        <p className="text-xs text-[#A4262C]">
                          El monto del ticket supera el cupo disponible del cliente (Regla RN-03). Puede cubrir la diferencia de contado mediante Pago Mixto.
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveView('GUI-03')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-white border border-[#F1BBBC] text-xs font-semibold text-[#C50F1F] hover:bg-[#FDE7E9] cursor-pointer"
                        >
                          <span>Ir a Pago Mixto (GUI-03)</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {/* Restricted Items Block & Master Card Exception */}
                    {isBlockedByRestricted && (
                      <div className="p-4 rounded-[4px] bg-[#FDF3F4] border border-[#F1BBBC] space-y-3">
                        <div className="flex items-start gap-2.5">
                          <ShieldAlert className="w-5 h-5 text-[#C50F1F] shrink-0 mt-0.5" />
                          <div>
                            <h3 className="text-xs font-bold text-[#C50F1F]">
                              Cobro a Crédito Bloqueado — Artículo Restringido
                            </h3>
                            <p className="text-xs text-[#A4262C] mt-0.5">
                              Los siguientes artículos están marcados como <strong>No aptos para crédito</strong>:
                            </p>
                            <ul className="mt-1.5 space-y-1 text-xs font-semibold text-[#C50F1F] list-disc list-inside">
                              {restrictedItems.map((item) => (
                                <li key={item.product.id}>
                                  {item.product.name} ({formatMXN(item.subtotal)})
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        {awaitingMaster ? (
                          <div className="p-3.5 rounded-[4px] bg-[#0F2744] text-white space-y-1">
                            <p className="text-xs font-bold flex items-center gap-2">
                              <Nfc className="w-4 h-4 text-[#6CCB5F] shrink-0" />
                              <span>
                                Esperando Tarjeta Maestra Supervisor (UID: {MASTER_CARD_INFO.uid})
                              </span>
                            </p>
                            <p className="text-[11px] text-slate-300">
                              Haz clic en <strong>"Acercar Tarjeta Maestra Supervisor"</strong> en el Simulador Lector NFC USB para liberar únicamente este ticket y registrar la auditoría.
                            </p>
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setAwaitingMaster(true)}
                              className="h-9 px-3.5 rounded-[4px] bg-[#0F2744] hover:bg-[#16365C] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <ShieldCheck className="w-4 h-4 text-[#6CCB5F]" />
                              <span>Autorizar excepción con Tarjeta Maestra</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                restrictedItems.forEach((i) => removeFromCart(i.product.id));
                              }}
                              className="h-9 px-3 rounded-[4px] bg-white border border-[#F1BBBC] text-[#C50F1F] text-xs font-semibold hover:bg-[#FDE7E9] transition-colors cursor-pointer"
                            >
                              Retirar restringidos del ticket
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Master Card Override Granted */}
                    {masterAuthorized && restrictedItems.length > 0 && (
                      <div className="p-3.5 rounded-[4px] bg-[#DFF6DD] border border-[#A7D7A7] text-xs text-[#107C10] flex items-start gap-2.5">
                        <ShieldCheck className="w-4 h-4 text-[#107C10] shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold">
                            Excepción Liberada por Tarjeta Maestra ({MASTER_CARD_INFO.uid})
                          </p>
                          <p className="mt-0.5">
                            Autorizado por <strong>{MASTER_CARD_INFO.supervisorName}</strong> solo para este ticket. Evento grabado en la Bitácora Inmutable (GUI-07).
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Final Confirm Button */}
                    <button
                      type="button"
                      disabled={!canConfirmCredit}
                      onClick={handleConfirmCredit}
                      className="w-full h-11 rounded-[4px] bg-[#107C10] hover:bg-[#0B6A0B] disabled:bg-[#E1DFDD] disabled:text-[#A19F9D] text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        Confirmar Venta a Crédito ({formatMXN(totalWithPenalty)})
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <ReceiptModal
        sale={receiptSale}
        onClose={() => {
          setReceiptSale(null);
          setActiveView('GUI-02');
        }}
      />
    </div>
  );
};
