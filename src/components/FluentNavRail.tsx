import React from 'react';
import {
  LogIn,
  ShoppingCart,
  CreditCard,
  Nfc,
  Wallet,
  Lock,
  LayoutDashboard,
  Package,
  Sliders,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ViewId } from '../types/pos';

interface NavItem {
  id: ViewId;
  shortCode: string;
  label: string;
  shortcut: string;
  icon: React.ComponentType<{ className?: string }>;
}

const POS_ITEMS: NavItem[] = [
  { id: 'GUI-01', shortCode: 'GUI-01', label: 'Login POS', shortcut: 'Alt+1', icon: LogIn },
  { id: 'GUI-02', shortCode: 'GUI-02', label: 'POS Venta Ágil', shortcut: 'Alt+2', icon: ShoppingCart },
  { id: 'GUI-03', shortCode: 'GUI-03', label: 'Modal Cobro', shortcut: 'Alt+3', icon: CreditCard },
  { id: 'GUI-04', shortCode: 'GUI-04', label: 'Crédito NFC', shortcut: 'Alt+4', icon: Nfc },
  { id: 'GUI-05', shortCode: 'GUI-05', label: 'Abonos y NFC', shortcut: 'Alt+5', icon: Wallet },
  { id: 'GUI-06', shortCode: 'GUI-06', label: 'Corte Ciego', shortcut: 'Alt+6', icon: Lock },
];

const ADMIN_ITEMS: NavItem[] = [
  { id: 'GUI-07', shortCode: 'GUI-07', label: 'Dashboard Admin', shortcut: 'Alt+7', icon: LayoutDashboard },
  { id: 'GUI-08', shortCode: 'GUI-08', label: 'Inventario', shortcut: 'Alt+8', icon: Package },
  { id: 'GUI-09', shortCode: 'GUI-09', label: 'Reglas Globales', shortcut: 'Alt+9', icon: Sliders },
];

export const FluentNavRail: React.FC = () => {
  const {
    activeView,
    setActiveView,
    navRailCollapsed,
    setNavRailCollapsed,
    products,
    detailedCart,
    shift,
  } = useStore();

  const lowStockCount = products.filter((p) => p.stock <= p.minStock).length;

  const renderItem = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = activeView === item.id;

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => setActiveView(item.id)}
        title={`${item.shortCode} — ${item.label} (${item.shortcut})`}
        className={`relative w-full h-9 rounded-[4px] flex items-center gap-2.5 transition-colors cursor-pointer ${
          navRailCollapsed ? 'justify-center px-0' : 'px-3'
        } ${
          isActive
            ? 'bg-white text-[#0F2744] font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.06)] border border-[#E1DFDD]'
            : 'text-[#323130] hover:bg-[#EAE8E6] border border-transparent'
        }`}
      >
        {/* Microsoft Fluent 3px vertical pill indicator on active item */}
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute left-0.5 top-2 bottom-2 w-[3px] rounded-full bg-[#0067C0]"
          />
        )}
        <Icon
          className={`w-4 h-4 shrink-0 ${
            isActive ? 'text-[#0067C0]' : 'text-[#605E5C]'
          }`}
        />
        {!navRailCollapsed && (
          <>
            <span className="text-[12.5px] truncate flex-1 text-left">
              {item.label}
            </span>
            {item.id === 'GUI-02' && detailedCart.length > 0 && (
              <span className="font-mono text-[10px] font-bold text-[#0067C0] tabular-nums">
                {detailedCart.length}
              </span>
            )}
            {item.id === 'GUI-08' && lowStockCount > 0 && (
              <span className="font-mono text-[10px] font-bold text-[#C50F1F] tabular-nums">
                {lowStockCount}
              </span>
            )}
          </>
        )}
      </button>
    );
  };

  return (
    <aside
      aria-label="Navegación de módulos"
      className={`no-print hidden xl:flex flex-col shrink-0 bg-[#F3F2F1] border-r border-[#E1DFDD] transition-all duration-150 ${
        navRailCollapsed ? 'w-[54px]' : 'w-[216px]'
      }`}
    >
      <div className="px-2.5 pt-2.5 pb-1.5 flex items-center justify-between">
        {!navRailCollapsed && (
          <span className="text-[11px] font-semibold text-[#605E5C] pl-1.5">
            Operación de Mostrador
          </span>
        )}
        <button
          type="button"
          onClick={() => setNavRailCollapsed((prev) => !prev)}
          className="p-1.5 rounded-[4px] text-[#605E5C] hover:bg-[#E1DFDD]/70 hover:text-[#201F1E] transition-colors mx-auto xl:mx-0"
          title={navRailCollapsed ? 'Expandir panel de navegación' : 'Contraer panel de navegación'}
          aria-label="Alternar barra lateral de navegación"
        >
          {navRailCollapsed ? (
            <PanelLeftOpen className="w-4 h-4" />
          ) : (
            <PanelLeftClose className="w-4 h-4" />
          )}
        </button>
      </div>

      <nav className="px-2 space-y-0.5 flex-1 overflow-y-auto thin-scrollbar">
        {POS_ITEMS.map(renderItem)}

        <div className="my-3 border-t border-[#E1DFDD]" />

        {!navRailCollapsed && (
          <p className="text-[11px] font-semibold text-[#605E5C] px-2 pb-1">
            Panel Administrativo
          </p>
        )}
        {ADMIN_ITEMS.map(renderItem)}
      </nav>

      {/* Bottom Desktop Shift Context Card */}
      {!navRailCollapsed && (
        <div className="p-2.5 border-t border-[#E1DFDD] bg-[#FAF9F8] text-[11px]">
          <p className="font-semibold text-[#0F2744] truncate">{shift.terminalName}</p>
          <p className="text-[#605E5C] truncate">
            {shift.cashierName} · {shift.isOpen ? 'Turno abierto' : 'Turno cerrado'}
          </p>
          <p className="text-[10px] text-[#797775] font-mono mt-1">
            Atajos: Alt+1 a Alt+9
          </p>
        </div>
      )}
    </aside>
  );
};
