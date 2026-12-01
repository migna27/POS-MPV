import React from 'react';
import { Printer, X, CheckCircle2, ShieldCheck } from 'lucide-react';
import { AbonoRecord, SaleRecord } from '../types/pos';
import { formatMXN, formatQty } from '../utils/formatters';

interface ReceiptModalProps {
  sale?: SaleRecord | null;
  abono?: AbonoRecord | null;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ sale, abono, onClose }) => {
  if (!sale && !abono) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Vista previa de comprobante"
    >
      <div className="fluent-dialog bg-white rounded-[6px] w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
        <div className="no-print px-4 py-3 bg-[#0F2744] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#6CCB5F]" />
            <h3 className="text-xs font-bold">
              {sale ? 'Comprobante de Venta Generado' : 'Comprobante de Abono Generado'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-[4px] hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
            aria-label="Cerrar comprobante"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto bg-[#F3F2F1]">
          {/* Thermal Ticket Sheet */}
          <div className="print-only-container bg-white border border-[#E1DFDD] rounded-[4px] p-5 font-mono text-xs text-[#201F1E] space-y-3">
            <div className="text-center border-b border-dashed border-[#C8C6C4] pb-3">
              <p className="font-bold text-sm text-[#0F2744]">
                ABARROTES EL PROFE
              </p>
              <p className="text-[11px] text-[#605E5C]">
                Ferretería y Abarrotes · Guaymas, Sonora
              </p>
              <p className="text-[11px] font-semibold text-[#201F1E] mt-1">
                FOLIO: {sale ? sale.folio : abono?.folio}
              </p>
              <p className="text-[11px] text-[#605E5C] tabular-nums">
                {sale ? sale.timestamp : abono?.timestamp}
              </p>
            </div>

            <div className="text-[11px] space-y-1 border-b border-dashed border-[#C8C6C4] pb-3">
              <div className="flex justify-between">
                <span className="text-[#605E5C]">Terminal:</span>
                <span className="font-semibold text-[#201F1E]">
                  {sale ? sale.terminalName : abono?.terminalName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#605E5C]">Atendió:</span>
                <span>{sale ? sale.cashierName : abono?.cashierName}</span>
              </div>
              {(sale?.customerName || abono?.customerName) && (
                <div className="flex justify-between">
                  <span className="text-[#605E5C]">Cliente NFC:</span>
                  <span className="font-semibold">
                    {sale ? sale.customerName : abono?.customerName} (
                    {sale ? sale.customerUid : abono?.customerUid})
                  </span>
                </div>
              )}
            </div>

            {sale && (
              <>
                <div className="space-y-1.5 border-b border-dashed border-[#C8C6C4] pb-3">
                  <div className="flex justify-between text-[10px] font-semibold text-[#605E5C] uppercase">
                    <span>Artículo</span>
                    <span>Importe</span>
                  </div>
                  {sale.items.map((item) => (
                    <div key={`${item.productId}-${item.sku}`} className="flex justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-sans font-medium text-[#201F1E] truncate">
                          {item.name}
                        </p>
                        <p className="text-[10px] text-[#605E5C] tabular-nums">
                          {formatQty(
                            item.quantity,
                            item.unit === 'm' ||
                              item.unit === 'kg' ||
                              item.unit === 'g' ||
                              item.unit === 'litro'
                          )}{' '}
                          {item.unit} × {formatMXN(item.unitPrice)}
                        </p>
                      </div>
                      <span className="font-semibold tabular-nums shrink-0">
                        {formatMXN(item.subtotal)}
                      </span>
                    </div>
                  ))}
                  {sale.penaltyFee > 0 && (
                    <div className="flex justify-between gap-2 text-[#C50F1F] pt-1">
                      <span className="font-sans font-medium">
                        Cargo por olvido de tarjeta NFC
                      </span>
                      <span className="font-semibold tabular-nums">
                        {formatMXN(sale.penaltyFee)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="space-y-1 tabular-nums">
                  <div className="flex justify-between text-sm font-bold text-[#0F2744]">
                    <span>TOTAL</span>
                    <span>{formatMXN(sale.total)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-[#605E5C] pt-1">
                    <span>Método:</span>
                    <span className="font-semibold text-[#201F1E]">{sale.paymentMethod}</span>
                  </div>
                  {sale.cashAmount > 0 && (
                    <div className="flex justify-between text-[11px] text-[#605E5C]">
                      <span>Efectivo aplicado:</span>
                      <span>{formatMXN(sale.cashAmount)}</span>
                    </div>
                  )}
                  {sale.cashReceived !== undefined && sale.cashAmount > 0 && (
                    <div className="flex justify-between text-[11px] text-[#605E5C]">
                      <span>Recibido / Cambio:</span>
                      <span>
                        {formatMXN(sale.cashReceived)} / {formatMXN(sale.changeGiven ?? 0)}
                      </span>
                    </div>
                  )}
                  {sale.cardAmount > 0 && (
                    <div className="flex justify-between text-[11px] text-[#605E5C]">
                      <span>Tarjeta bancaria:</span>
                      <span>
                        {formatMXN(sale.cardAmount)}
                        {sale.voucherNumber ? ` · Voucher #${sale.voucherNumber}` : ' · Sin voucher'}
                      </span>
                    </div>
                  )}
                  {sale.creditAmount > 0 && (
                    <div className="flex justify-between text-[11px] text-[#605E5C]">
                      <span>Cargado a crédito:</span>
                      <span className="font-semibold text-[#0F2744]">
                        {formatMXN(sale.creditAmount)}
                      </span>
                    </div>
                  )}
                  {sale.customerNewBalance !== undefined && (
                    <div className="flex justify-between text-[11px] text-[#201F1E] pt-1 border-t border-dashed border-[#E1DFDD]">
                      <span>Saldo de crédito actualizado:</span>
                      <span className="font-bold">{formatMXN(sale.customerNewBalance)}</span>
                    </div>
                  )}
                  {sale.pointsEarned > 0 && (
                    <div className="flex justify-between text-[11px] text-[#107C10] font-semibold">
                      <span>Puntos acumulados en compra:</span>
                      <span>+{sale.pointsEarned} pts</span>
                    </div>
                  )}
                </div>

                {sale.masterAuthorizedBy && (
                  <div className="p-2 rounded-[4px] bg-[#DFF6DD] border border-[#A7D7A7] text-[11px] text-[#107C10] flex items-center gap-1.5 font-sans">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>Excepción autorizada por {sale.masterAuthorizedBy}</span>
                  </div>
                )}
              </>
            )}

            {abono && (
              <div className="space-y-1.5 tabular-nums">
                <div className="flex justify-between text-[11px] text-[#605E5C]">
                  <span>Saldo anterior:</span>
                  <span>{formatMXN(abono.previousBalance)}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-[#107C10] py-1 border-y border-dashed border-[#C8C6C4]">
                  <span>ABONO APLICADO</span>
                  <span>-{formatMXN(abono.amount)}</span>
                </div>
                <div className="flex justify-between text-xs font-bold text-[#0F2744]">
                  <span>NUEVO SALDO PENDIENTE</span>
                  <span>{formatMXN(abono.newBalance)}</span>
                </div>
                <div className="flex justify-between text-[11px] text-[#605E5C] pt-1">
                  <span>Método de pago:</span>
                  <span>
                    {abono.method}
                    {abono.voucherNumber ? ` · #${abono.voucherNumber}` : ''}
                  </span>
                </div>
                {abono.changeGiven !== undefined && abono.changeGiven > 0 && (
                  <div className="flex justify-between text-[11px] text-[#605E5C]">
                    <span>Cambio devuelto:</span>
                    <span>{formatMXN(abono.changeGiven)}</span>
                  </div>
                )}
              </div>
            )}

            <p className="text-center text-[10px] text-[#8A8886] pt-2 border-t border-dashed border-[#C8C6C4]">
              Gracias por su preferencia · Red LAN Local
            </p>
          </div>
        </div>

        <div className="no-print px-4 py-3 bg-white border-t border-[#E1DFDD] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="h-8 inline-flex items-center gap-1.5 px-3 rounded-[4px] border border-[#C8C6C4] bg-white text-[#201F1E] text-xs font-semibold hover:bg-[#F3F2F1] transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimir Comprobante</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-4 rounded-[4px] bg-[#0067C0] text-white text-xs font-semibold hover:bg-[#005A9E] transition-colors cursor-pointer"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
};
