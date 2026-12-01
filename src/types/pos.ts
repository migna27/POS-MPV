export type ViewId =
  | 'GUI-01'
  | 'GUI-02'
  | 'GUI-03'
  | 'GUI-04'
  | 'GUI-05'
  | 'GUI-06'
  | 'GUI-07'
  | 'GUI-08'
  | 'GUI-09';

export type AreaType = 'Ferretería' | 'Abarrotes';

export type TerminalId = 'T1-FERRETERIA' | 'T2-ABARROTES';

export type UnitOfMeasure = 'm' | 'bulto' | 'kg' | 'g' | 'pza' | 'litro' | 'caja' | 'paquete';

export interface CashierProfile {
  id: string;
  name: string;
  role: string;
  pin: string;
}

export interface ShiftSession {
  isOpen: boolean;
  terminalId: TerminalId;
  terminalName: string;
  defaultArea: AreaType;
  cashierId: string;
  cashierName: string;
  openedAt: string;
  initialFloat: number;
  cashSales: number;
  cashAbonos: number;
  cardSales: number;
  cardAbonos: number;
  creditSales: number;
  salesCount: number;
  abonosCount: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  area: AreaType;
  price: number;
  cost: number;
  unit: UnitOfMeasure;
  isFractional: boolean;
  stock: number;
  minStock: number;
  creditEligible: boolean;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface Customer {
  id: string;
  name: string;
  nfcUid: string;
  revokedUids: string[];
  creditLimit: number;
  currentBalance: number;
  daysOverdue: number;
  dueDateLabel: string;
  points: number;
  phone: string;
}

export interface SaleItemSnapshot {
  productId: string;
  sku: string;
  name: string;
  area: AreaType;
  unit: UnitOfMeasure;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  creditEligible: boolean;
}

export type PaymentMethodType = 'Efectivo' | 'Tarjeta Bancaria' | 'Crédito NFC' | 'Pago Mixto';

export interface SaleRecord {
  id: string;
  folio: string;
  timestamp: string;
  terminalName: string;
  cashierName: string;
  items: SaleItemSnapshot[];
  subtotal: number;
  penaltyFee: number;
  total: number;
  paymentMethod: PaymentMethodType;
  cashAmount: number;
  cardAmount: number;
  creditAmount: number;
  voucherNumber?: string;
  cashReceived?: number;
  changeGiven?: number;
  customerId?: string;
  customerName?: string;
  customerUid?: string;
  customerNewBalance?: number;
  pointsEarned: number;
  masterAuthorizedBy?: string;
  withoutCard?: boolean;
}

export interface AbonoRecord {
  id: string;
  folio: string;
  timestamp: string;
  terminalName: string;
  cashierName: string;
  customerId: string;
  customerName: string;
  customerUid: string;
  amount: number;
  method: 'Efectivo' | 'Tarjeta Bancaria';
  voucherNumber?: string;
  previousBalance: number;
  newBalance: number;
  cashReceived?: number;
  changeGiven?: number;
}

export interface BlindCutRecord {
  id: string;
  folio: string;
  closedAt: string;
  terminalName: string;
  cashierName: string;
  initialFloat: number;
  expectedCashSales: number;
  expectedCashAbonos: number;
  expectedTotalCash: number;
  countedCash: number;
  difference: number;
  status: 'Exacto' | 'Faltante' | 'Sobrante';
  totalCard: number;
  totalCredit: number;
}

export type AuditEventType =
  | 'Excepción Tarjeta Maestra'
  | 'Penalización Olvido NFC'
  | 'Reposición NFC'
  | 'Tarjeta Revocada Rechazada'
  | 'Cambio de Reglas'
  | 'Movimiento Inventario';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  type: AuditEventType;
  terminal: string;
  actor: string;
  subject: string;
  detail: string;
  amount?: number;
}

export interface BusinessRules {
  forgottenCardPenalty: number;
  cardReplacementFee: number;
  delinquencyToleranceDays: number;
  pointsRateHardware: number; // %
  pointsRateGroceries: number; // %
}

export type NfcCardKind = 'client-ok' | 'client-overdue' | 'master' | 'revoked';

export interface NfcScanEvent {
  seq: number;
  uid: string;
  label: string;
  kind: NfcCardKind;
  timestamp: string;
  targetView: ViewId;
}

export type PeriodFilter = 'Diario' | 'Semanal' | 'Mensual' | 'Anual';

export type InventoryMovementType = 'Entrada' | 'Ajuste' | 'Merma';

export interface InventoryMovementRecord {
  id: string;
  timestamp: string;
  productId: string;
  productName: string;
  type: InventoryMovementType;
  quantityDelta: number;
  previousStock: number;
  newStock: number;
  reason: string;
  actor: string;
}

export interface ToastMessage {
  id: number;
  tone: 'success' | 'error' | 'warning' | 'info';
  title: string;
  detail?: string;
}
