import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import {
  AbonoRecord,
  AreaType,
  AuditEventType,
  AuditLogEntry,
  BlindCutRecord,
  BusinessRules,
  CartItem,
  Customer,
  InventoryMovementRecord,
  InventoryMovementType,
  NfcCardKind,
  NfcScanEvent,
  PaymentMethodType,
  Product,
  SaleItemSnapshot,
  SaleRecord,
  ShiftSession,
  TerminalId,
  ToastMessage,
  ViewId,
} from '../types/pos';
import {
  CASHIERS,
  INITIAL_ABONOS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BLIND_CUTS,
  INITIAL_CART,
  INITIAL_CUSTOMERS,
  INITIAL_INVENTORY_MOVEMENTS,
  INITIAL_PRODUCTS,
  INITIAL_REVOKED_UIDS,
  INITIAL_RULES,
  INITIAL_SALES,
  INITIAL_SHIFT,
  MASTER_CARD_INFO,
} from '../data/initialData';
import { formatDateTimeNow, generateFolio } from '../utils/formatters';

export interface DetailedCartItem {
  product: Product;
  quantity: number;
  subtotal: number;
}

interface CheckoutPayload {
  paymentMethod: PaymentMethodType;
  cashAmount: number;
  cardAmount: number;
  creditAmount: number;
  voucherNumber?: string;
  cashReceived?: number;
  changeGiven?: number;
  customerId?: string;
  penaltyFee?: number;
  masterAuthorizedBy?: string;
  withoutCard?: boolean;
}

interface StoreContextValue {
  activeView: ViewId;
  setActiveView: (view: ViewId) => void;
  nfcPanelOpen: boolean;
  setNfcPanelOpen: React.Dispatch<React.SetStateAction<boolean>>;
  navRailCollapsed: boolean;
  setNavRailCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  shift: ShiftSession;
  posAreaFilter: 'Todos' | AreaType;
  setPosAreaFilter: (area: 'Todos' | AreaType) => void;
  products: Product[];
  customers: Customer[];
  revokedUids: string[];
  rules: BusinessRules;
  cart: CartItem[];
  detailedCart: DetailedCartItem[];
  cartSubtotal: number;
  linkedCustomerId: string | null;
  setLinkedCustomerId: (id: string | null) => void;
  sales: SaleRecord[];
  liveSales: SaleRecord[];
  abonos: AbonoRecord[];
  liveAbonos: AbonoRecord[];
  blindCuts: BlindCutRecord[];
  auditLogs: AuditLogEntry[];
  inventoryMovements: InventoryMovementRecord[];
  lastNfcScan: NfcScanEvent | null;
  toasts: ToastMessage[];
  dismissToast: (id: number) => void;
  pushToast: (tone: ToastMessage['tone'], title: string, detail?: string) => void;
  openShift: (terminalId: TerminalId, cashierId: string, initialFloat: number) => void;
  addToCart: (productId: string, qty?: number) => void;
  updateCartQuantity: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  loadDemoCart: (includeRestricted?: boolean) => void;
  triggerNfcScan: (uid: string, kind: NfcCardKind, label: string) => void;
  isUidRevoked: (uid: string) => boolean;
  findCustomerByUid: (uid: string) => Customer | undefined;
  addAuditLog: (entry: {
    type: AuditEventType;
    terminal?: string;
    actor: string;
    subject: string;
    detail: string;
    amount?: number;
  }) => void;
  completeSale: (payload: CheckoutPayload) => SaleRecord | null;
  registerAbono: (params: {
    customerId: string;
    amount: number;
    method: 'Efectivo' | 'Tarjeta Bancaria';
    voucherNumber?: string;
    cashReceived?: number;
  }) => AbonoRecord | null;
  replaceNfcCard: (params: {
    customerId: string;
    newUid: string;
    chargeMode: 'Efectivo' | 'Tarjeta Bancaria' | 'Cargo a Crédito';
  }) => { oldUid: string; newUid: string; fee: number } | null;
  confirmBlindCut: (countedCash: number) => BlindCutRecord;
  upsertProduct: (product: Omit<Product, 'id'> & { id?: string }) => void;
  recordInventoryMovement: (params: {
    productId: string;
    type: InventoryMovementType;
    quantity: number;
    reason: string;
  }) => void;
  updateRules: (nextRules: BusinessRules) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeView, setActiveView] = useState<ViewId>('GUI-02');
  const [nfcPanelOpen, setNfcPanelOpen] = useState<boolean>(true);
  const [navRailCollapsed, setNavRailCollapsed] = useState<boolean>(false);
  const [shift, setShift] = useState<ShiftSession>(INITIAL_SHIFT);
  const [posAreaFilter, setPosAreaFilter] = useState<'Todos' | AreaType>('Todos');
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [customers, setCustomers] = useState<Customer[]>(INITIAL_CUSTOMERS);
  const [revokedUids, setRevokedUids] = useState<string[]>(INITIAL_REVOKED_UIDS);
  const [rules, setRules] = useState<BusinessRules>(INITIAL_RULES);
  const [cart, setCart] = useState<CartItem[]>(INITIAL_CART);
  const [linkedCustomerId, setLinkedCustomerId] = useState<string | null>(null);
  const [sales, setSales] = useState<SaleRecord[]>(INITIAL_SALES);
  const [liveSales, setLiveSales] = useState<SaleRecord[]>([]);
  const [abonos, setAbonos] = useState<AbonoRecord[]>(INITIAL_ABONOS);
  const [liveAbonos, setLiveAbonos] = useState<AbonoRecord[]>([]);
  const [blindCuts, setBlindCuts] = useState<BlindCutRecord[]>(INITIAL_BLIND_CUTS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [inventoryMovements, setInventoryMovements] = useState<InventoryMovementRecord[]>(
    INITIAL_INVENTORY_MOVEMENTS
  );
  const [lastNfcScan, setLastNfcScan] = useState<NfcScanEvent | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toastSeqRef = useRef(1);
  const scanSeqRef = useRef(1);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (tone: ToastMessage['tone'], title: string, detail?: string) => {
      const id = toastSeqRef.current++;
      setToasts((prev) => [...prev.slice(-3), { id, tone, title, detail }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const detailedCart = useMemo<DetailedCartItem[]>(() => {
    return cart
      .map((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (!product) return null;
        return {
          product,
          quantity: item.quantity,
          subtotal: Number((product.price * item.quantity).toFixed(2)),
        };
      })
      .filter((x): x is DetailedCartItem => x !== null);
  }, [cart, products]);

  const cartSubtotal = useMemo(
    () => Number(detailedCart.reduce((acc, item) => acc + item.subtotal, 0).toFixed(2)),
    [detailedCart]
  );

  const addAuditLog = useCallback(
    (entry: {
      type: AuditEventType;
      terminal?: string;
      actor: string;
      subject: string;
      detail: string;
      amount?: number;
    }) => {
      const newEntry: AuditLogEntry = {
        id: `AUD-${Math.floor(200 + Math.random() * 799)}`,
        timestamp: formatDateTimeNow(),
        type: entry.type,
        terminal: entry.terminal ?? shift.terminalName,
        actor: entry.actor,
        subject: entry.subject,
        detail: entry.detail,
        amount: entry.amount,
      };
      setAuditLogs((prev) => [newEntry, ...prev]);
    },
    [shift.terminalName]
  );

  const isUidRevoked = useCallback(
    (uid: string) => revokedUids.includes(uid.toUpperCase()),
    [revokedUids]
  );

  const findCustomerByUid = useCallback(
    (uid: string) => customers.find((c) => c.nfcUid.toUpperCase() === uid.toUpperCase()),
    [customers]
  );

  const openShift = useCallback(
    (terminalId: TerminalId, cashierId: string, initialFloat: number) => {
      const cashier = CASHIERS.find((c) => c.id === cashierId) ?? CASHIERS[0];
      const isFerreteria = terminalId === 'T1-FERRETERIA';
      const terminalName = isFerreteria ? 'Terminal 1: Ferretería' : 'Terminal 2: Abarrotes';
      const defaultArea: AreaType = isFerreteria ? 'Ferretería' : 'Abarrotes';

      setShift({
        isOpen: true,
        terminalId,
        terminalName,
        defaultArea,
        cashierId: cashier.id,
        cashierName: cashier.name,
        openedAt: formatDateTimeNow(),
        initialFloat: Math.max(0, initialFloat),
        cashSales: 0,
        cashAbonos: 0,
        cardSales: 0,
        cardAbonos: 0,
        creditSales: 0,
        salesCount: 0,
        abonosCount: 0,
      });
      setPosAreaFilter(defaultArea);
      setActiveView('GUI-02');
      pushToast(
        'success',
        `Turno abierto en ${terminalName}`,
        `${cashier.name} · Fondo inicial $${initialFloat.toFixed(2)} MXN`
      );
    },
    [pushToast]
  );

  const addToCart = useCallback(
    (productId: string, qty?: number) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return;
      if (product.stock <= 0) {
        pushToast('error', 'Sin existencias disponibles', `${product.name} tiene stock 0.`);
        return;
      }
      const step = qty ?? (product.isFractional ? 0.5 : 1);
      setCart((prev) => {
        const existing = prev.find((i) => i.productId === productId);
        if (existing) {
          const nextQty = Number((existing.quantity + step).toFixed(3));
          if (nextQty > product.stock) {
            pushToast(
              'warning',
              'Tope de stock alcanzado',
              `Solo hay ${product.stock} ${product.unit} disponibles de ${product.name}.`
            );
            return prev.map((i) =>
              i.productId === productId ? { ...i, quantity: product.stock } : i
            );
          }
          return prev.map((i) => (i.productId === productId ? { ...i, quantity: nextQty } : i));
        }
        const initialQty = Math.min(step, product.stock);
        return [...prev, { productId, quantity: initialQty }];
      });
    },
    [products, pushToast]
  );

  const updateCartQuantity = useCallback(
    (productId: string, qty: number) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return;
      if (qty <= 0) {
        setCart((prev) => prev.filter((i) => i.productId !== productId));
        return;
      }
      const normalized = product.isFractional ? Number(qty.toFixed(3)) : Math.max(1, Math.round(qty));
      const clamped = Math.min(normalized, product.stock);
      if (normalized > product.stock) {
        pushToast(
          'warning',
          'Ajustado al stock disponible',
          `Existencia máxima: ${product.stock} ${product.unit}.`
        );
      }
      setCart((prev) =>
        prev.map((i) => (i.productId === productId ? { ...i, quantity: clamped } : i))
      );
    },
    [products, pushToast]
  );

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setLinkedCustomerId(null);
  }, []);

  const loadDemoCart = useCallback((includeRestricted = true) => {
    if (includeRestricted) {
      setCart([
        { productId: 'PRD-001', quantity: 2.5 },
        { productId: 'PRD-006', quantity: 2 },
        { productId: 'PRD-005', quantity: 1 },
      ]);
    } else {
      setCart([
        { productId: 'PRD-001', quantity: 3.5 },
        { productId: 'PRD-007', quantity: 0.75 },
        { productId: 'PRD-006', quantity: 1 },
      ]);
    }
  }, []);

  const triggerNfcScan = useCallback(
    (uid: string, kind: NfcCardKind, label: string) => {
      const event: NfcScanEvent = {
        seq: scanSeqRef.current++,
        uid: uid.toUpperCase(),
        label,
        kind,
        timestamp: formatDateTimeNow(),
        targetView: activeView,
      };
      setLastNfcScan(event);

      // Handle contextual immediate feedback for GUI-02 & GUI-03 & general views
      if (activeView === 'GUI-02' || activeView === 'GUI-03') {
        if (isUidRevoked(uid)) {
          addAuditLog({
            type: 'Tarjeta Revocada Rechazada',
            actor: `${shift.cashierName} (${shift.cashierId})`,
            subject: `UID ${uid}`,
            detail: `Intento de lectura de tarjeta revocada en ${activeView}. Acceso denegado.`,
          });
          pushToast('error', `Tarjeta revocada (${uid})`, 'Esta tarjeta fue inhabilitada permanentemente.');
        } else if (kind === 'master') {
          pushToast(
            'info',
            `Tarjeta Maestra detectada (${MASTER_CARD_INFO.uid})`,
            'Úsala en GUI-04 para autorizar excepciones de artículos restringidos.'
          );
        } else {
          const customer = findCustomerByUid(uid);
          if (customer) {
            setLinkedCustomerId(customer.id);
            pushToast(
              'success',
              `Cliente vinculado: ${customer.name}`,
              `UID ${customer.nfcUid} · ${customer.points} pts acumulados`
            );
          }
        }
      } else if (activeView !== 'GUI-04' && activeView !== 'GUI-05') {
        if (isUidRevoked(uid)) {
          addAuditLog({
            type: 'Tarjeta Revocada Rechazada',
            actor: `${shift.cashierName} (${shift.cashierId})`,
            subject: `UID ${uid}`,
            detail: `Lectura de tarjeta revocada detectada desde ${activeView}.`,
          });
          pushToast('error', `Tarjeta revocada (${uid})`, 'UID bloqueado en base de datos central.');
        } else {
          pushToast(
            'info',
            `Lectura NFC recibida: ${uid}`,
            'Abre GUI-04 (Crédito NFC) o GUI-05 (Abonos) para operar esta tarjeta.'
          );
        }
      }
    },
    [activeView, addAuditLog, findCustomerByUid, isUidRevoked, pushToast, shift.cashierId, shift.cashierName]
  );

  const completeSale = useCallback(
    (payload: CheckoutPayload): SaleRecord | null => {
      if (detailedCart.length === 0) {
        pushToast('warning', 'El carrito está vacío', 'Agrega al menos un producto para cobrar.');
        return null;
      }

      // Stock validation
      for (const line of detailedCart) {
        if (line.quantity > line.product.stock) {
          pushToast(
            'error',
            'Stock insuficiente',
            `${line.product.name} solo cuenta con ${line.product.stock} ${line.product.unit}.`
          );
          return null;
        }
      }

      const penaltyFee = payload.penaltyFee ?? 0;
      const subtotal = cartSubtotal;
      const total = Number((subtotal + penaltyFee).toFixed(2));
      const targetCustomerId = payload.customerId ?? linkedCustomerId ?? undefined;
      const customer = targetCustomerId
        ? customers.find((c) => c.id === targetCustomerId)
        : undefined;

      // Calculate points based on live area rules (GUI-09) if a customer card is linked and NOT without-card
      let pointsEarned = 0;
      if (customer && !payload.withoutCard) {
        const hardwareSub = detailedCart
          .filter((i) => i.product.area === 'Ferretería')
          .reduce((acc, i) => acc + i.subtotal, 0);
        const groceriesSub = detailedCart
          .filter((i) => i.product.area === 'Abarrotes')
          .reduce((acc, i) => acc + i.subtotal, 0);
        const rawPoints =
          (hardwareSub * rules.pointsRateHardware) / 100 +
          (groceriesSub * rules.pointsRateGroceries) / 100;
        pointsEarned = Number(rawPoints.toFixed(1));
      }

      // Atomic stock deduction
      setProducts((prev) =>
        prev.map((prod) => {
          const line = detailedCart.find((i) => i.product.id === prod.id);
          if (!line) return prod;
          const nextStock = Number(Math.max(0, prod.stock - line.quantity).toFixed(3));
          return { ...prod, stock: nextStock };
        })
      );

      // Customer balance & points update
      let customerNewBalance: number | undefined = undefined;
      if (customer) {
        const nextBalance = Number((customer.currentBalance + payload.creditAmount).toFixed(2));
        customerNewBalance = nextBalance;
        setCustomers((prev) =>
          prev.map((c) =>
            c.id === customer.id
              ? {
                  ...c,
                  currentBalance: nextBalance,
                  points: Number((c.points + pointsEarned).toFixed(1)),
                }
              : c
          )
        );
      }

      // Shift totals update (RN-09: credit sales go to creditSales, NOT cash flow)
      setShift((prev) => ({
        ...prev,
        cashSales: Number((prev.cashSales + payload.cashAmount).toFixed(2)),
        cardSales: Number((prev.cardSales + payload.cardAmount).toFixed(2)),
        creditSales: Number((prev.creditSales + payload.creditAmount).toFixed(2)),
        salesCount: prev.salesCount + 1,
      }));

      const itemsSnapshot: SaleItemSnapshot[] = detailedCart.map((line) => ({
        productId: line.product.id,
        sku: line.product.sku,
        name: line.product.name,
        area: line.product.area,
        unit: line.product.unit,
        quantity: line.quantity,
        unitPrice: line.product.price,
        subtotal: line.subtotal,
        creditEligible: line.product.creditEligible,
      }));

      const saleRecord: SaleRecord = {
        id: `SAL-${Date.now()}`,
        folio: generateFolio('VTA'),
        timestamp: formatDateTimeNow(),
        terminalName: shift.terminalName,
        cashierName: shift.cashierName,
        items: itemsSnapshot,
        subtotal,
        penaltyFee,
        total,
        paymentMethod: payload.paymentMethod,
        cashAmount: payload.cashAmount,
        cardAmount: payload.cardAmount,
        creditAmount: payload.creditAmount,
        voucherNumber: payload.voucherNumber?.trim() || undefined,
        cashReceived: payload.cashReceived,
        changeGiven: payload.changeGiven,
        customerId: customer?.id,
        customerName: customer?.name,
        customerUid: customer?.nfcUid,
        customerNewBalance,
        pointsEarned,
        masterAuthorizedBy: payload.masterAuthorizedBy,
        withoutCard: payload.withoutCard,
      };

      setSales((prev) => [saleRecord, ...prev]);
      setLiveSales((prev) => [saleRecord, ...prev]);

      if (payload.withoutCard && penaltyFee > 0 && customer) {
        addAuditLog({
          type: 'Penalización Olvido NFC',
          actor: `${shift.cashierName} (${shift.cashierId})`,
          subject: customer.name,
          detail: `Venta a crédito sin tarjeta física (${saleRecord.folio}). Cargo aplicado según regla vigente.`,
          amount: penaltyFee,
        });
      }

      setCart([]);
      setLinkedCustomerId(null);
      return saleRecord;
    },
    [
      addAuditLog,
      cartSubtotal,
      customers,
      detailedCart,
      linkedCustomerId,
      pushToast,
      rules.pointsRateGroceries,
      rules.pointsRateHardware,
      shift.cashierId,
      shift.cashierName,
      shift.terminalName,
    ]
  );

  const registerAbono = useCallback(
    (params: {
      customerId: string;
      amount: number;
      method: 'Efectivo' | 'Tarjeta Bancaria';
      voucherNumber?: string;
      cashReceived?: number;
    }): AbonoRecord | null => {
      const customer = customers.find((c) => c.id === params.customerId);
      if (!customer) return null;
      if (params.amount <= 0) {
        pushToast('warning', 'Monto inválido', 'Ingresa un abono mayor a $0.00 MXN.');
        return null;
      }

      const appliedAmount = Number(Math.min(params.amount, customer.currentBalance).toFixed(2));
      if (appliedAmount <= 0) {
        pushToast('info', 'Cuenta sin adeudo', `${customer.name} tiene saldo $0.00 MXN.`);
        return null;
      }

      const newBalance = Number(Math.max(0, customer.currentBalance - appliedAmount).toFixed(2));
      const changeGiven =
        params.method === 'Efectivo' && params.cashReceived !== undefined
          ? Number(Math.max(0, params.cashReceived - appliedAmount).toFixed(2))
          : undefined;

      setCustomers((prev) =>
        prev.map((c) =>
          c.id === customer.id
            ? {
                ...c,
                currentBalance: newBalance,
                daysOverdue: newBalance === 0 ? 0 : c.daysOverdue,
                dueDateLabel:
                  newBalance === 0
                    ? 'Liquidado · Sin adeudo'
                    : c.daysOverdue > 0
                    ? `Abono parcial · Restan $${newBalance.toFixed(2)}`
                    : c.dueDateLabel,
              }
            : c
        )
      );

      setShift((prev) => ({
        ...prev,
        cashAbonos:
          params.method === 'Efectivo'
            ? Number((prev.cashAbonos + appliedAmount).toFixed(2))
            : prev.cashAbonos,
        cardAbonos:
          params.method === 'Tarjeta Bancaria'
            ? Number((prev.cardAbonos + appliedAmount).toFixed(2))
            : prev.cardAbonos,
        abonosCount: prev.abonosCount + 1,
      }));

      const record: AbonoRecord = {
        id: `ABN-${Date.now()}`,
        folio: generateFolio('ABN'),
        timestamp: formatDateTimeNow(),
        terminalName: shift.terminalName,
        cashierName: shift.cashierName,
        customerId: customer.id,
        customerName: customer.name,
        customerUid: customer.nfcUid,
        amount: appliedAmount,
        method: params.method,
        voucherNumber: params.voucherNumber?.trim() || undefined,
        previousBalance: customer.currentBalance,
        newBalance,
        cashReceived: params.cashReceived,
        changeGiven,
      };

      setAbonos((prev) => [record, ...prev]);
      setLiveAbonos((prev) => [record, ...prev]);
      pushToast(
        'success',
        `Abono registrado (${record.folio})`,
        `${customer.name} · Nuevo saldo $${newBalance.toFixed(2)} MXN`
      );
      return record;
    },
    [customers, pushToast, shift.cashierName, shift.terminalName]
  );

  const replaceNfcCard = useCallback(
    (params: {
      customerId: string;
      newUid: string;
      chargeMode: 'Efectivo' | 'Tarjeta Bancaria' | 'Cargo a Crédito';
    }) => {
      const customer = customers.find((c) => c.id === params.customerId);
      if (!customer) return null;
      const cleanUid = params.newUid.trim().toUpperCase();
      if (!cleanUid) return null;

      // Prevent duplicate active UID
      const duplicate = customers.find((c) => c.nfcUid.toUpperCase() === cleanUid);
      if (duplicate) {
        pushToast('error', 'UID duplicado', `El UID ${cleanUid} ya está asignado a ${duplicate.name}.`);
        return null;
      }

      const oldUid = customer.nfcUid;
      const fee = rules.cardReplacementFee;

      setRevokedUids((prev) => (prev.includes(oldUid) ? prev : [...prev, oldUid]));
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === customer.id
            ? {
                ...c,
                nfcUid: cleanUid,
                revokedUids: [...c.revokedUids, oldUid],
                currentBalance:
                  params.chargeMode === 'Cargo a Crédito'
                    ? Number((c.currentBalance + fee).toFixed(2))
                    : c.currentBalance,
              }
            : c
        )
      );

      if (params.chargeMode === 'Efectivo') {
        setShift((prev) => ({
          ...prev,
          cashSales: Number((prev.cashSales + fee).toFixed(2)),
        }));
      } else if (params.chargeMode === 'Tarjeta Bancaria') {
        setShift((prev) => ({
          ...prev,
          cardSales: Number((prev.cardSales + fee).toFixed(2)),
        }));
      } else {
        setShift((prev) => ({
          ...prev,
          creditSales: Number((prev.creditSales + fee).toFixed(2)),
        }));
      }

      addAuditLog({
        type: 'Reposición NFC',
        actor: `${shift.cashierName} (${shift.cashierId})`,
        subject: customer.name,
        detail: `UID ${oldUid} revocado permanentemente. Nuevo UID activo: ${cleanUid}. Saldo y ${customer.points} pts conservados. Cobro: ${params.chargeMode}.`,
        amount: fee,
      });

      pushToast(
        'success',
        'Tarjeta NFC repuesta exitosamente',
        `UID ${oldUid} revocado · Nuevo UID ${cleanUid} activo`
      );
      return { oldUid, newUid: cleanUid, fee };
    },
    [addAuditLog, customers, pushToast, rules.cardReplacementFee, shift.cashierId, shift.cashierName]
  );

  const confirmBlindCut = useCallback(
    (countedCash: number): BlindCutRecord => {
      const expectedTotalCash = Number(
        (shift.initialFloat + shift.cashSales + shift.cashAbonos).toFixed(2)
      );
      const difference = Number((countedCash - expectedTotalCash).toFixed(2));
      const status: BlindCutRecord['status'] =
        Math.abs(difference) < 0.01 ? 'Exacto' : difference < 0 ? 'Faltante' : 'Sobrante';

      const record: BlindCutRecord = {
        id: `CRT-${Date.now()}`,
        folio: generateFolio('CRT'),
        closedAt: formatDateTimeNow(),
        terminalName: shift.terminalName,
        cashierName: shift.cashierName,
        initialFloat: shift.initialFloat,
        expectedCashSales: shift.cashSales,
        expectedCashAbonos: shift.cashAbonos,
        expectedTotalCash,
        countedCash: Number(countedCash.toFixed(2)),
        difference,
        status,
        totalCard: Number((shift.cardSales + shift.cardAbonos).toFixed(2)),
        totalCredit: shift.creditSales,
      };

      setBlindCuts((prev) => [record, ...prev]);
      setShift((prev) => ({ ...prev, isOpen: false }));
      pushToast(
        status === 'Faltante' ? 'warning' : 'success',
        `Corte ciego registrado (${record.folio})`,
        `Resultado: ${status} (${difference >= 0 ? '+' : ''}$${difference.toFixed(2)} MXN)`
      );
      return record;
    },
    [pushToast, shift]
  );

  const upsertProduct = useCallback(
    (data: Omit<Product, 'id'> & { id?: string }) => {
      if (data.id) {
        setProducts((prev) =>
          prev.map((p) => (p.id === data.id ? { ...data, id: data.id } : p))
        );
        pushToast('success', 'Producto actualizado', `${data.name} sincronizado en ambas terminales.`);
      } else {
        const newProd: Product = {
          ...data,
          id: `PRD-${Math.floor(100 + Math.random() * 899)}`,
        };
        setProducts((prev) => [newProd, ...prev]);
        pushToast('success', 'Producto dado de alta', `${newProd.name} disponible en catálogo POS.`);
      }
    },
    [pushToast]
  );

  const recordInventoryMovement = useCallback(
    (params: {
      productId: string;
      type: InventoryMovementType;
      quantity: number;
      reason: string;
    }) => {
      const product = products.find((p) => p.id === params.productId);
      if (!product) return;

      const delta =
        params.type === 'Entrada'
          ? Math.abs(params.quantity)
          : params.type === 'Merma'
          ? -Math.abs(params.quantity)
          : params.quantity; // Ajuste can be positive or negative

      const nextStock = Number(Math.max(0, product.stock + delta).toFixed(3));
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, stock: nextStock } : p))
      );

      const move: InventoryMovementRecord = {
        id: `MOV-${Date.now()}`,
        timestamp: formatDateTimeNow(),
        productId: product.id,
        productName: product.name,
        type: params.type,
        quantityDelta: delta,
        previousStock: product.stock,
        newStock: nextStock,
        reason: params.reason.trim() || `${params.type} registrado desde Panel Administrativo`,
        actor: 'Francisco Javier García (Admin)',
      };
      setInventoryMovements((prev) => [move, ...prev]);
      addAuditLog({
        type: 'Movimiento Inventario',
        terminal: 'Panel Administrativo',
        actor: 'Francisco Javier García',
        subject: `${product.name} (${params.type})`,
        detail: `${delta >= 0 ? '+' : ''}${delta} ${product.unit} · Stock: ${product.stock} → ${nextStock}. Motivo: ${move.reason}`,
      });
      pushToast(
        'success',
        `${params.type} aplicada en inventario`,
        `${product.name}: nuevo stock ${nextStock} ${product.unit}`
      );
    },
    [addAuditLog, products, pushToast]
  );

  const updateRules = useCallback(
    (nextRules: BusinessRules) => {
      setRules(nextRules);
      addAuditLog({
        type: 'Cambio de Reglas',
        terminal: 'Panel Administrativo',
        actor: 'Francisco Javier García',
        subject: 'Parámetros Globales POS',
        detail: `Olvido NFC: $${nextRules.forgottenCardPenalty} · Reposición: $${nextRules.cardReplacementFee} · Tolerancia: ${nextRules.delinquencyToleranceDays}d · Puntos: ${nextRules.pointsRateHardware}% Ferretería / ${nextRules.pointsRateGroceries}% Abarrotes.`,
      });
      pushToast(
        'success',
        'Reglas globales guardadas y activas',
        'Los nuevos montos ya aplican en vivo en GUI-03, GUI-04 y GUI-05.'
      );
    },
    [addAuditLog, pushToast]
  );

  const value: StoreContextValue = {
    activeView,
    setActiveView,
    nfcPanelOpen,
    setNfcPanelOpen,
    navRailCollapsed,
    setNavRailCollapsed,
    shift,
    posAreaFilter,
    setPosAreaFilter,
    products,
    customers,
    revokedUids,
    rules,
    cart,
    detailedCart,
    cartSubtotal,
    linkedCustomerId,
    setLinkedCustomerId,
    sales,
    liveSales,
    abonos,
    liveAbonos,
    blindCuts,
    auditLogs,
    inventoryMovements,
    lastNfcScan,
    toasts,
    dismissToast,
    pushToast,
    openShift,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    loadDemoCart,
    triggerNfcScan,
    isUidRevoked,
    findCustomerByUid,
    addAuditLog,
    completeSale,
    registerAbono,
    replaceNfcCard,
    confirmBlindCut,
    upsertProduct,
    recordInventoryMovement,
    updateRules,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore debe usarse dentro de StoreProvider');
  }
  return ctx;
}
