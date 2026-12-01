import React, { useMemo, useState } from 'react';
import {
  Banknote,
  CreditCard,
  SplitSquareVertical,
  CheckCircle2,
  ArrowLeft,
  Info,
  Sparkles,
  UserCheck,
  AlertTriangle,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { SaleRecord } from '../../types/pos';
import { formatMXN, formatQty } from '../../utils/formatters';
import { ReceiptModal } from '../ReceiptModal';

type CheckoutTab = 'efectivo' | 'tarjeta' | 'mixto';

export const Gui03CheckoutModal: React.FC = () => {
  const {
    detailedCart,
    cartSubtotal,
    completeSale,
    setActiveView,
    loadDemoCart,
    linkedCustomerId,
    setLinkedCustomerId,
    customers,
    rules,
    pushToast,
  } = useStore();

  const [tab, setTab] = useState<CheckoutTab>('efectivo');
  const [cashReceivedStr, setCashReceivedStr] = useState<string>('');
  const [voucherNumber, setVoucherNumber] = useState<string>('');
  const [mixCashStr, setMixCashStr] = useState<string>('');
  const [mixSecondType, setMixSecondType] = useState<'tarjeta' | 'credito'>('tarjeta');
  const [mixCreditCustomerId, setMixCreditCustomerId] = useState<string>(
    linkedCustomerId ?? customers[0]?.id ?? ''
  );
  const [receiptSale, setReceiptSale] = useState<SaleRecord | null>(null);

  const linkedCustomer = useMemo(
    () => customers.find((c) => c.id === linkedCustomerId) ?? null,
    [customers, linkedCustomerId]
  );

  const estimatedPoints = useMemo(() => {
    const hardwareSub = detailedCart
      .filter((i) => i.product.area === 'Ferretería')
      .reduce((acc, i) => acc + i.subtotal, 0);
    const groceriesSub = detailedCart
      .filter((i) => i.product.area === 'Abarrotes')
      .reduce((acc, i) => acc + i.subtotal, 0);
    return Number(
      (
        (hardwareSub * rules.pointsRateHardware) / 100 +
        (groceriesSub * rules.pointsRateGroceries) / 100
      ).toFixed(1)
    );
  }, [detailedCart, rules.pointsRateGroceries, rules.pointsRateHardware]);

  const cashReceived = cashReceivedStr === '' ? cartSubtotal : Number(cashReceivedStr);
  const cashChange = Number(Math.max(0, cashReceived - cartSubtotal).toFixed(2));
  const cashSufficient = !Number.isNaN(cashReceived) && cashReceived >= cartSubtotal;

  const mixCashVal = Number(mixCashStr || 0);
  const mixSecondVal = Number(Math.max(0, cartSubtotal - mixCashVal).toFixed(2));
  const mixCreditCustomer = customers.find(
    (c) => c.id === (linkedCustomerId ?? mixCreditCustomerId)
  );
  const mixCreditAvailable = mixCreditCustomer
    ? Number((mixCreditCustomer.creditLimit - mixCreditCustomer.currentBalance).toFixed(2))
    : 0;
  const hasRestricted = detailedCart.some((i) => !i.product.creditEligible);

  const handleConfirm = () => {
    if (detailedCart.length === 0) return;

    if (tab === 'efectivo') {
      if (!cashSufficient) {
        pushToast('warning', 'Efectivo insuficiente', 'El monto recibido debe cubrir el total.');
        return;
      }
      const record = completeSale({
        paymentMethod: 'Efectivo',
        cashAmount: cartSubtotal,
        cardAmount: 0,
        creditAmount: 0,
        cashReceived,
        changeGiven: cashChange,
        customerId: linkedCustomerId ?? undefined,
      });
      if (record) {
        setReceiptSale(record);
        pushToast('success', `Venta cobrada (${record.folio})`, `Cambio: ${formatMXN(cashChange)}`);
      }
      return;
    }

    if (tab === 'tarjeta') {
      const record = completeSale({
        paymentMethod: 'Tarjeta Bancaria',
        cashAmount: 0,
        cardAmount: cartSubtotal,
        creditAmount: 0,
        voucherNumber,
        customerId: linkedCustomerId ?? undefined,
      });
      if (record) {
        setReceiptSale(record);
        pushToast(
          'success',
          `Cobro con tarjeta completado (${record.folio})`,
          voucherNumber.trim() ? `Voucher #${voucherNumber.trim()}` : 'Cerrado sin captura de voucher'
        );
      }
      return;
    }

    // Pago Mixto
    if (Number.isNaN(mixCashVal) || mixCashVal <= 0 || mixCashVal >= cartSubtotal) {
      pushToast(
        'warning',
        'Distribución inválida',
        'En pago mixto, el monto en efectivo debe ser mayor a $0 y menor al total.'
      );
      return;
    }

    if (mixSecondType === 'credito') {
      if (hasRestricted) {
        pushToast(
          'error',
          'Artículo restringido para crédito',
          'Usa GUI-04 con Tarjeta Maestra o cobra la porción restante con tarjeta bancaria.'
        );
        return;
      }
      if (!mixCreditCustomer) {
        pushToast('warning', 'Selecciona cliente NFC', 'Elige un cliente para la porción a crédito.');
        return;
      }
      if (mixSecondVal > mixCreditAvailable) {
        pushToast(
          'error',
          'Excede límite de crédito',
          `Cupo disponible de ${mixCreditCustomer.name}: ${formatMXN(mixCreditAvailable)}.`
        );
        return;
      }
    }

    const record = completeSale({
      paymentMethod: 'Pago Mixto',
      cashAmount: mixCashVal,
      cardAmount: mixSecondType === 'tarjeta' ? mixSecondVal : 0,
      creditAmount: mixSecondType === 'credito' ? mixSecondVal : 0,
      voucherNumber: mixSecondType === 'tarjeta' ? voucherNumber : undefined,
      customerId:
        mixSecondType === 'credito'
          ? mixCreditCustomer?.id
          : linkedCustomerId ?? undefined,
    });
    if (record) {
      setReceiptSale(record);
      pushToast(
        'success',
        `Pago mixto registrado (${record.folio})`,
        `Efectivo ${formatMXN(mixCashVal)} + ${
          mixSecondType === 'tarjeta' ? 'Tarjeta' : 'Crédito'
        } ${formatMXN(mixSecondVal)}`
      );
    }
  };

  return (
    <div className="h-full flex flex-col overflow-hidden bg-[#F3F2F1]">
      {/* Fluent Desktop Command Header */}
      <div className="shrink-0 bg-white border-b border-[#E1DFDD] px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-bold text-[#201F1E] leading-tight">
            Modal de Cobro Ágil
          </h1>
          <p className="text-[11px] text-[#605E5C]">
            GUI-03 · Cobro de baja fricción en efectivo, tarjeta bancaria sin voucher obligatorio o pago mixto
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveView('GUI-02')}
          className="h-8 inline-flex items-center gap-1.5 px-3 rounded-[4px] border border-[#C8C6C4] bg-white text-xs font-semibold text-[#201F1E] hover:bg-[#F3F2F1] transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Volver al Mostrador (GUI-02)</span>
        </button>
      </div>

      {/* Scrollable Workspace */}
      <div className="flex-1 overflow-y-auto p-5">
        <div className="max-w-5xl mx-auto">
          {detailedCart.length === 0 ? (
            <div className="fluent-surface rounded-[6px] p-10 text-center max-w-xl mx-auto">
              <p className="text-sm font-bold text-[#201F1E]">
                No hay artículos pendientes de cobro
              </p>
              <p className="text-xs text-[#605E5C] mt-1">
                Agrega productos desde GUI-02 o carga un ticket de prueba al instante para demostrar los métodos de pago.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => loadDemoCart(false)}
                  className="h-9 inline-flex items-center gap-2 px-4 rounded-[4px] bg-[#0067C0] text-white text-xs font-semibold hover:bg-[#005A9E] transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Cargar carrito de demostración</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('GUI-02')}
                  className="h-9 px-4 rounded-[4px] border border-[#C8C6C4] bg-white text-xs font-semibold text-[#201F1E] hover:bg-[#F3F2F1] transition-colors cursor-pointer"
                >
                  Ir al Catálogo (GUI-02)
                </button>
              </div>
            </div>
          ) : (
            <div className="fluent-surface rounded-[6px] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              {/* Left Summary Column */}
              <div className="lg:col-span-5 p-5 bg-[#FAF9F8] lg:border-r border-[#E1DFDD] flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <h2 className="text-xs font-bold text-[#201F1E]">
                      Resumen del Ticket ({detailedCart.length} partidas)
                    </h2>
                    <span className="text-[11px] font-mono text-[#605E5C]">
                      Stock en vivo
                    </span>
                  </div>
                  <div className="divide-y divide-[#EDEBE9] border-y border-[#E1DFDD] max-h-64 overflow-y-auto bg-white px-2.5 rounded-[4px]">
                    {detailedCart.map(({ product, quantity, subtotal }) => (
                      <div
                        key={product.id}
                        className="py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#201F1E] truncate">
                            {product.name}
                          </p>
                          <p className="text-[11px] text-[#605E5C] font-mono tabular-nums">
                            {formatQty(quantity, product.isFractional)} {product.unit} ×{' '}
                            {formatMXN(product.price)}
                          </p>
                        </div>
                        <span className="font-mono font-bold text-[#201F1E] tabular-nums shrink-0">
                          {formatMXN(subtotal)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Optional NFC Card for Points */}
                  <div className="mt-4 p-3 rounded-[4px] bg-white border border-[#E1DFDD]">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold text-[#201F1E] flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-[#107C10]" />
                        Tarjeta NFC para Puntos
                      </span>
                      {linkedCustomer && (
                        <button
                          type="button"
                          onClick={() => setLinkedCustomerId(null)}
                          className="text-[11px] text-[#605E5C] hover:text-[#C50F1F] cursor-pointer"
                        >
                          Quitar
                        </button>
                      )}
                    </div>
                    {linkedCustomer ? (
                      <p className="text-xs text-[#107C10] font-medium">
                        {linkedCustomer.name} ({linkedCustomer.nfcUid}) · Sumará{' '}
                        <strong className="font-mono">+{estimatedPoints} pts</strong>
                      </p>
                    ) : (
                      <p className="text-[11px] text-[#605E5C] leading-snug">
                        Opcional: acerca una tarjeta en el Simulador NFC para acumular{' '}
                        <span className="font-mono font-semibold text-[#201F1E]">
                          +{estimatedPoints} pts
                        </span>{' '}
                        ({rules.pointsRateHardware}% Ferretería / {rules.pointsRateGroceries}% Abarrotes).
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-3.5 border-t border-[#E1DFDD]">
                  <p className="text-[11px] font-semibold text-[#605E5C] uppercase tracking-wider">
                    Total a Cobrar
                  </p>
                  <p className="font-mono text-3xl font-extrabold text-[#0F2744] tabular-nums mt-0.5">
                    {formatMXN(cartSubtotal)}
                  </p>
                </div>
              </div>

              {/* Right Payment Methods Column */}
              <div className="lg:col-span-7 p-6 flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  {/* Fluent Payment Method Tabs */}
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setTab('efectivo')}
                      className={`relative h-12 px-3 rounded-[4px] border text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        tab === 'efectivo'
                          ? 'bg-[#EFF6FC] text-[#0067C0] border-[#0067C0]'
                          : 'bg-white text-[#605E5C] border-[#E1DFDD] hover:bg-[#FAF9F8] hover:text-[#201F1E]'
                      }`}
                    >
                      <Banknote className="w-4 h-4 shrink-0" />
                      <span>Efectivo</span>
                      {tab === 'efectivo' && (
                        <span className="absolute left-2 right-2 bottom-0 h-[2px] bg-[#0067C0] rounded-full" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('tarjeta')}
                      className={`relative h-12 px-3 rounded-[4px] border text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        tab === 'tarjeta'
                          ? 'bg-[#EFF6FC] text-[#0067C0] border-[#0067C0]'
                          : 'bg-white text-[#605E5C] border-[#E1DFDD] hover:bg-[#FAF9F8] hover:text-[#201F1E]'
                      }`}
                    >
                      <CreditCard className="w-4 h-4 shrink-0" />
                      <span>Tarjeta Bancaria</span>
                      {tab === 'tarjeta' && (
                        <span className="absolute left-2 right-2 bottom-0 h-[2px] bg-[#0067C0] rounded-full" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTab('mixto');
                        if (!mixCashStr) {
                          setMixCashStr(String(Number((cartSubtotal / 2).toFixed(2))));
                        }
                      }}
                      className={`relative h-12 px-3 rounded-[4px] border text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        tab === 'mixto'
                          ? 'bg-[#EFF6FC] text-[#0067C0] border-[#0067C0]'
                          : 'bg-white text-[#605E5C] border-[#E1DFDD] hover:bg-[#FAF9F8] hover:text-[#201F1E]'
                      }`}
                    >
                      <SplitSquareVertical className="w-4 h-4 shrink-0" />
                      <span>Pago Mixto</span>
                      {tab === 'mixto' && (
                        <span className="absolute left-2 right-2 bottom-0 h-[2px] bg-[#0067C0] rounded-full" />
                      )}
                    </button>
                  </div>

                  {/* Efectivo Form */}
                  {tab === 'efectivo' && (
                    <div className="space-y-4">
                      <div>
                        <label
                          htmlFor="cash-received"
                          className="block text-xs font-semibold text-[#201F1E] mb-1.5"
                        >
                          Efectivo Recibido del Cliente (MXN)
                        </label>
                        <input
                          id="cash-received"
                          type="number"
                          min="0"
                          step="0.5"
                          value={cashReceivedStr}
                          onChange={(e) => setCashReceivedStr(e.target.value)}
                          placeholder={cartSubtotal.toFixed(2)}
                          className="w-full h-12 px-3.5 rounded-[4px] border border-[#C8C6C4] font-mono text-2xl font-bold text-[#201F1E] tabular-nums focus:outline-none focus:border-[#0067C0] focus:ring-1 focus:ring-[#0067C0]"
                        />
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => setCashReceivedStr(cartSubtotal.toFixed(2))}
                            className="px-2.5 py-1 rounded-[4px] border border-[#A7D7A7] bg-[#DFF6DD] text-[#107C10] text-xs font-semibold hover:bg-[#CEEED0] cursor-pointer"
                          >
                            Exacto ({formatMXN(cartSubtotal)})
                          </button>
                          {[100, 200, 500, 1000].map((bill) => (
                            <button
                              key={bill}
                              type="button"
                              onClick={() => setCashReceivedStr(String(bill))}
                              className="px-2.5 py-1 rounded-[4px] border border-[#E1DFDD] bg-[#FAF9F8] text-[#201F1E] font-mono text-xs font-semibold hover:bg-[#F3F2F1] tabular-nums cursor-pointer"
                            >
                              ${bill}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div
                        className={`p-4 rounded-[4px] border flex items-center justify-between ${
                          cashSufficient
                            ? 'bg-[#DFF6DD] border-[#A7D7A7]'
                            : 'bg-[#FDF3F4] border-[#F1BBBC]'
                        }`}
                      >
                        <span
                          className={`text-xs font-semibold ${
                            cashSufficient ? 'text-[#107C10]' : 'text-[#C50F1F]'
                          }`}
                        >
                          {cashSufficient ? 'Cambio a devolver al cliente' : 'Faltante por cubrir'}
                        </span>
                        <span
                          className={`font-mono text-2xl font-extrabold tabular-nums ${
                            cashSufficient ? 'text-[#107C10]' : 'text-[#C50F1F]'
                          }`}
                        >
                          {cashSufficient
                            ? formatMXN(cashChange)
                            : formatMXN(Math.abs(cartSubtotal - cashReceived))}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Tarjeta Bancaria Form */}
                  {tab === 'tarjeta' && (
                    <div className="space-y-4">
                      <div>
                        <label
                          htmlFor="voucher-input"
                          className="block text-xs font-semibold text-[#201F1E] mb-1.5"
                        >
                          Número de Voucher (Opcional)
                        </label>
                        <input
                          id="voucher-input"
                          type="text"
                          value={voucherNumber}
                          onChange={(e) => setVoucherNumber(e.target.value)}
                          placeholder="Ej. 849201 (puede dejarse vacío)"
                          className="w-full h-11 px-3.5 rounded-[4px] border border-[#C8C6C4] font-mono text-sm text-[#201F1E] focus:outline-none focus:border-[#0067C0] focus:ring-1 focus:ring-[#0067C0]"
                        />
                      </div>

                      <div className="p-3.5 rounded-[4px] bg-[#EFF6FC] border border-[#B3D6F2] text-xs text-[#201F1E] flex items-start gap-2.5">
                        <Info className="w-4 h-4 text-[#0067C0] shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-[#0067C0]">
                            Cobro ágil sin bloqueo por voucher (Regla RN-02)
                          </p>
                          <p className="text-[#605E5C] mt-0.5 leading-snug">
                            Dejar el campo de Número de Voucher vacío <strong className="text-[#201F1E]">no bloquea el cobro</strong>. Confirma directamente tras la aprobación en la terminal bancaria física.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Pago Mixto Form */}
                  {tab === 'mixto' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="mix-cash"
                            className="block text-xs font-semibold text-[#201F1E] mb-1.5"
                          >
                            Monto en Efectivo (MXN)
                          </label>
                          <input
                            id="mix-cash"
                            type="number"
                            min="0"
                            max={cartSubtotal}
                            step="1"
                            value={mixCashStr}
                            onChange={(e) => setMixCashStr(e.target.value)}
                            className="w-full h-10 px-3 rounded-[4px] border border-[#C8C6C4] font-mono text-base font-bold text-[#201F1E] tabular-nums focus:outline-none focus:border-[#0067C0] focus:ring-1 focus:ring-[#0067C0]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#201F1E] mb-1.5">
                            Restante ({mixSecondType === 'tarjeta' ? 'Tarjeta' : 'Crédito NFC'})
                          </label>
                          <div className="w-full h-10 px-3 rounded-[4px] border border-[#E1DFDD] bg-[#FAF9F8] font-mono text-base font-bold text-[#0F2744] tabular-nums flex items-center">
                            {formatMXN(mixSecondVal)}
                          </div>
                        </div>
                      </div>

                      <div>
                        <span className="block text-xs font-semibold text-[#201F1E] mb-1.5">
                          Segundo Método para el Restante
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setMixSecondType('tarjeta')}
                            className={`h-9 px-3 rounded-[4px] border text-xs font-semibold transition-colors cursor-pointer ${
                              mixSecondType === 'tarjeta'
                                ? 'border-[#0067C0] bg-[#EFF6FC] text-[#0067C0]'
                                : 'border-[#E1DFDD] text-[#605E5C] hover:bg-[#FAF9F8]'
                            }`}
                          >
                            Tarjeta Bancaria (Voucher Opcional)
                          </button>
                          <button
                            type="button"
                            onClick={() => setMixSecondType('credito')}
                            className={`h-9 px-3 rounded-[4px] border text-xs font-semibold transition-colors cursor-pointer ${
                              mixSecondType === 'credito'
                                ? 'border-[#0067C0] bg-[#EFF6FC] text-[#0067C0]'
                                : 'border-[#E1DFDD] text-[#605E5C] hover:bg-[#FAF9F8]'
                            }`}
                          >
                            Crédito NFC de Cliente
                          </button>
                        </div>
                      </div>

                      {mixSecondType === 'tarjeta' ? (
                        <div>
                          <label
                            htmlFor="mix-voucher"
                            className="block text-xs font-semibold text-[#201F1E] mb-1"
                          >
                            Número de Voucher (Opcional — no bloquea el cobro)
                          </label>
                          <input
                            id="mix-voucher"
                            type="text"
                            value={voucherNumber}
                            onChange={(e) => setVoucherNumber(e.target.value)}
                            placeholder="Opcional"
                            className="w-full h-9 px-3 rounded-[4px] border border-[#C8C6C4] font-mono text-xs text-[#201F1E] focus:outline-none focus:border-[#0067C0]"
                          />
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <div>
                            <label
                              htmlFor="mix-customer"
                              className="block text-xs font-semibold text-[#201F1E] mb-1"
                            >
                              Cliente para porción a crédito ({customers.length} clientes)
                            </label>
                            <select
                              id="mix-customer"
                              value={linkedCustomerId ?? mixCreditCustomerId}
                              onChange={(e) => setMixCreditCustomerId(e.target.value)}
                              className="w-full h-9 px-3 rounded-[4px] border border-[#C8C6C4] text-xs font-semibold text-[#201F1E] bg-white focus:outline-none focus:border-[#0067C0]"
                            >
                              {customers.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name} ({c.nfcUid}) · Cupo disponible:{' '}
                                  {formatMXN(c.creditLimit - c.currentBalance)}
                                </option>
                              ))}
                            </select>
                          </div>
                          {hasRestricted && (
                            <div className="p-2.5 rounded-[4px] bg-[#FDF3F4] border border-[#F1BBBC] text-xs text-[#C50F1F] flex items-center gap-2">
                              <AlertTriangle className="w-4 h-4 shrink-0" />
                              <span>
                                Hay artículos restringidos en el carrito. Para autorizarlos con Tarjeta Maestra usa GUI-04.
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleConfirm}
                  className="w-full h-11 rounded-[4px] bg-[#107C10] hover:bg-[#0B6A0B] text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirmar Cobro y Emitir Ticket ({formatMXN(cartSubtotal)})</span>
                </button>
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
