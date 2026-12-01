import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Nfc,
  Wallet,
  Lock,
  ShoppingCart,
  Ban,
  UserCheck,
  X,
  Sparkles,
  LayoutGrid,
  List,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { AreaType } from '../../types/pos';
import { formatMXN, formatQty } from '../../utils/formatters';

export const Gui02PosTerminal: React.FC = () => {
  const {
    shift,
    posAreaFilter,
    setPosAreaFilter,
    products,
    detailedCart,
    cartSubtotal,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    loadDemoCart,
    setActiveView,
    linkedCustomerId,
    setLinkedCustomerId,
    customers,
  } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Desktop counter keyboard shortcuts (F2 Search, F8 Checkout, F9 NFC Credit)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'F8' && detailedCart.length > 0) {
        e.preventDefault();
        setActiveView('GUI-03');
      } else if (e.key === 'F9' && detailedCart.length > 0) {
        e.preventDefault();
        setActiveView('GUI-04');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [detailedCart.length, setActiveView]);

  const linkedCustomer = useMemo(
    () => customers.find((c) => c.id === linkedCustomerId) ?? null,
    [customers, linkedCustomerId]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchArea = posAreaFilter === 'Todos' || p.area === posAreaFilter;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.area.toLowerCase().includes(q) ||
        p.unit.toLowerCase().includes(q);
      return matchArea && matchQuery;
    });
  }, [products, posAreaFilter, searchQuery]);

  const counts = useMemo(
    () => ({
      all: products.length,
      hw: products.filter((p) => p.area === 'Ferretería').length,
      gr: products.filter((p) => p.area === 'Abarrotes').length,
    }),
    [products]
  );

  const hasRestrictedItems = detailedCart.some((i) => !i.product.creditEligible);

  return (
    <div className="h-full flex flex-col lg:flex-row overflow-hidden">
      {/* Left Pane: Fluent Command Bar + Desktop Catalog */}
      <section className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* Microsoft Fluent Command Bar */}
        <div className="px-4 py-2.5 bg-white border-b border-[#E1DFDD] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-4 min-w-0">
            <div>
              <h1 className="text-[15px] font-bold text-[#0F2744] leading-tight">
                Terminal POS de Venta Ágil
              </h1>
              <p className="text-[11px] text-[#605E5C]">
                {shift.terminalName} · {shift.cashierName} · {filteredProducts.length} artículos visibles
              </p>
            </div>

            {/* Fluent Pivot Tabs */}
            <div className="flex items-center gap-1 border-l border-[#E1DFDD] pl-3">
              {(
                [
                  { id: 'Todos', label: `Todos (${counts.all})` },
                  { id: 'Ferretería', label: `Ferretería (${counts.hw})` },
                  { id: 'Abarrotes', label: `Abarrotes (${counts.gr})` },
                ] as { id: 'Todos' | AreaType; label: string }[]
              ).map((tab) => {
                const active = posAreaFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPosAreaFilter(tab.id)}
                    className={`relative h-8 px-3 rounded-[4px] text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'text-[#0067C0] font-semibold bg-[#EFF6FC]'
                        : 'text-[#605E5C] hover:text-[#201F1E] hover:bg-[#F3F2F1] font-medium'
                    }`}
                  >
                    {tab.label}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute left-2 right-2 bottom-0 h-[2px] bg-[#0067C0] rounded-full"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
            <div className="relative w-full sm:w-64 xl:w-72">
              <Search className="w-3.5 h-3.5 text-[#605E5C] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar SKU o producto (F2)..."
                className="w-full h-8 pl-8 pr-7 bg-[#FAF9F8] border border-[#C8C6C4] border-b-[#605E5C] rounded-[4px] text-xs text-[#201F1E] placeholder:text-[#797775] focus:bg-white focus:outline-none focus:border-[#0067C0] focus:border-b-2"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#605E5C] hover:text-[#201F1E]"
                  aria-label="Limpiar búsqueda"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* View Toggle: Grid vs Compact Desktop List */}
            <div className="inline-flex border border-[#D2D0CE] rounded-[4px] overflow-hidden bg-white shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`h-8 w-8 flex items-center justify-center transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[#0F2744] text-white'
                    : 'text-[#605E5C] hover:bg-[#F3F2F1]'
                }`}
                title="Vista en cuadrícula"
                aria-label="Vista en cuadrícula"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`h-8 w-8 flex items-center justify-center transition-colors cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-[#0F2744] text-white'
                    : 'text-[#605E5C] hover:bg-[#F3F2F1]'
                }`}
                title="Vista de lista compacta de escritorio"
                aria-label="Vista de lista compacta"
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Product Catalog Body */}
        <div className="flex-1 overflow-y-auto thin-scrollbar p-4">
          {filteredProducts.length === 0 ? (
            <div className="fluent-surface rounded-[6px] p-10 text-center flex flex-col items-center justify-center">
              <p className="text-sm font-semibold text-[#201F1E]">
                No se encontraron productos con "{searchQuery}"
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setPosAreaFilter('Todos');
                }}
                className="mt-3 h-8 px-4 text-xs font-semibold rounded-[4px] bg-[#0067C0] text-white hover:bg-[#005A9E]"
              >
                Mostrar todo el catálogo ({products.length})
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-2.5">
              {filteredProducts.map((product) => {
                const isLowStock = product.stock <= product.minStock;
                const isOutOfStock = product.stock <= 0;
                return (
                  <div
                    key={product.id}
                    className="fluent-surface rounded-[6px] p-3 flex flex-col justify-between gap-2.5 hover:border-[#0067C0]/60 transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1.5 text-[10.5px] text-[#605E5C]">
                        <span className="font-mono">
                          {product.sku} · {product.area}
                        </span>
                        <span className="font-mono">
                          {product.isFractional ? 'Fracc.' : 'Entero'}
                        </span>
                      </div>

                      <h3 className="text-[13px] font-semibold text-[#0F2744] mt-1 leading-snug line-clamp-2">
                        {product.name}
                      </h3>

                      {!product.creditEligible && (
                        <div className="mt-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] bg-[#C50F1F] text-white text-[9.5px] font-bold tracking-wide">
                          <Ban className="w-2.5 h-2.5 shrink-0" />
                          <span>NO APTO PARA CRÉDITO</span>
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-[#F3F2F1]">
                      <div className="flex items-baseline justify-between gap-1.5 mb-2">
                        <p className="font-mono text-[14px] font-bold text-[#0F2744] tabular-nums">
                          {formatMXN(product.price)}
                          <span className="text-[11px] font-normal text-[#605E5C]">
                            /{product.unit}
                          </span>
                        </p>
                        <span
                          className={`font-mono text-[11px] font-semibold tabular-nums ${
                            isOutOfStock
                              ? 'text-[#C50F1F]'
                              : isLowStock
                              ? 'text-[#986F0B]'
                              : 'text-[#107C10]'
                          }`}
                        >
                          {formatQty(product.stock, product.isFractional)} {product.unit}
                        </span>
                      </div>

                      {product.isFractional ? (
                        <div className="grid grid-cols-3 gap-1">
                          {[0.25, 0.5, 1].map((qty) => (
                            <button
                              key={qty}
                              type="button"
                              disabled={isOutOfStock}
                              onClick={() => addToCart(product.id, qty)}
                              className="h-7 rounded-[4px] border border-[#D2D0CE] bg-[#FAF9F8] hover:bg-[#0067C0] hover:text-white hover:border-[#0067C0] disabled:opacity-40 font-mono text-[11px] font-semibold text-[#201F1E] transition-colors cursor-pointer"
                            >
                              +{qty}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isOutOfStock}
                          onClick={() => addToCart(product.id, 1)}
                          className="w-full h-7 rounded-[4px] bg-[#0F2744] hover:bg-[#0067C0] disabled:bg-[#C8C6C4] text-white text-[11.5px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Agregar 1 {product.unit}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* High-Density Microsoft Desktop DataGrid List View */
            <div className="fluent-surface rounded-[6px] overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#FAF9F8] border-b border-[#E1DFDD] text-[#605E5C] font-semibold sticky top-0">
                  <tr>
                    <th className="px-3 py-2">SKU</th>
                    <th className="px-3 py-2">Producto</th>
                    <th className="px-3 py-2">Área</th>
                    <th className="px-3 py-2 text-right">Precio</th>
                    <th className="px-3 py-2 text-right">Stock</th>
                    <th className="px-3 py-2 text-right">Acción Rápida</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F2F1] tabular-nums">
                  {filteredProducts.map((product) => {
                    const isLowStock = product.stock <= product.minStock;
                    const isOutOfStock = product.stock <= 0;
                    return (
                      <tr key={product.id} className="hover:bg-[#F3F2F1]/80">
                        <td className="px-3 py-2 font-mono text-[11px] text-[#605E5C]">
                          {product.sku}
                        </td>
                        <td className="px-3 py-2">
                          <span className="font-semibold text-[#0F2744]">
                            {product.name}
                          </span>
                          {!product.creditEligible && (
                            <span className="ml-2 px-1.5 py-0.5 rounded-[3px] bg-[#C50F1F] text-white text-[9.5px] font-bold">
                              NO APTO CRÉDITO
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-[#605E5C]">{product.area}</td>
                        <td className="px-3 py-2 text-right font-mono font-bold text-[#0F2744]">
                          {formatMXN(product.price)}/{product.unit}
                        </td>
                        <td
                          className={`px-3 py-2 text-right font-mono font-semibold ${
                            isOutOfStock
                              ? 'text-[#C50F1F]'
                              : isLowStock
                              ? 'text-[#986F0B]'
                              : 'text-[#107C10]'
                          }`}
                        >
                          {formatQty(product.stock, product.isFractional)} {product.unit}
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          {product.isFractional ? (
                            <div className="inline-flex gap-1">
                              {[0.5, 1].map((qty) => (
                                <button
                                  key={qty}
                                  type="button"
                                  disabled={isOutOfStock}
                                  onClick={() => addToCart(product.id, qty)}
                                  className="h-6 px-2 rounded-[3px] border border-[#D2D0CE] bg-white hover:bg-[#0067C0] hover:text-white font-mono text-[11px] font-semibold cursor-pointer"
                                >
                                  +{qty} {product.unit}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isOutOfStock}
                              onClick={() => addToCart(product.id, 1)}
                              className="h-6 px-2.5 rounded-[3px] bg-[#0F2744] hover:bg-[#0067C0] text-white text-[11px] font-semibold cursor-pointer"
                            >
                              +1 {product.unit}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Right Pane: Desktop Active Ticket */}
      <aside className="w-full lg:w-[375px] xl:w-[405px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-[#E1DFDD] flex flex-col min-h-0">
        <div className="px-4 py-2.5 bg-[#FAF9F8] border-b border-[#E1DFDD] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-[#0067C0]" />
            <h2 className="text-[13px] font-bold text-[#0F2744]">
              Ticket Activo ({detailedCart.length})
            </h2>
          </div>
          {detailedCart.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-[11.5px] font-semibold text-[#C50F1F] hover:underline cursor-pointer"
            >
              Vaciar ticket
            </button>
          )}
        </div>

        {/* Linked NFC Client Strip */}
        {linkedCustomer && (
          <div className="mx-3 mt-2.5 px-3 py-2 rounded-[4px] bg-[#F3FAF3] border border-[#107C10]/30 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <UserCheck className="w-4 h-4 text-[#107C10] shrink-0" />
              <div className="min-w-0">
                <p className="text-[11.5px] font-semibold text-[#107C10] truncate">
                  {linkedCustomer.name} ·{' '}
                  <span className="font-mono">{linkedCustomer.nfcUid}</span>
                </p>
                <p className="text-[10.5px] text-[#323130] font-mono tabular-nums">
                  {linkedCustomer.points} pts · Acumulará puntos al cobrar
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLinkedCustomerId(null)}
              className="p-1 text-[#605E5C] hover:text-[#201F1E]"
              aria-label="Desvincular tarjeta cliente"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Scrollable Ticket Lines */}
        <div className="flex-1 overflow-y-auto thin-scrollbar p-3 space-y-2">
          {detailedCart.length === 0 ? (
            <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center px-4">
              <ShoppingCart className="w-8 h-8 text-[#C8C6C4] mb-2" />
              <p className="text-xs font-semibold text-[#323130]">
                Ticket sin artículos
              </p>
              <p className="text-[11px] text-[#605E5C] mt-1 max-w-xs">
                Haz clic en productos del catálogo o carga un carrito de demostración.
              </p>
              <button
                type="button"
                onClick={() => loadDemoCart(true)}
                className="mt-3 h-8 inline-flex items-center gap-1.5 px-3 rounded-[4px] border border-[#C8C6C4] bg-white text-xs font-semibold text-[#0F2744] hover:bg-[#F3F2F1] cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#0067C0]" />
                <span>Cargar carrito demo</span>
              </button>
            </div>
          ) : (
            detailedCart.map(({ product, quantity, subtotal }) => {
              const step = product.isFractional ? 0.25 : 1;
              return (
                <div
                  key={product.id}
                  className="p-2.5 rounded-[4px] border border-[#E1DFDD] bg-[#FAF9F8] space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F2744] truncate">
                        {product.name}
                      </p>
                      <p className="text-[10.5px] text-[#605E5C] font-mono tabular-nums">
                        {formatMXN(product.price)}/{product.unit} · {product.area}
                      </p>
                      {!product.creditEligible && (
                        <p className="text-[10px] font-bold text-[#C50F1F] mt-0.5">
                          NO APTO PARA CRÉDITO
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(product.id)}
                      className="p-1 text-[#797775] hover:text-[#C50F1F]"
                      aria-label={`Quitar ${product.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(product.id, quantity - step)}
                        className="w-7 h-7 rounded-[4px] border border-[#C8C6C4] bg-white flex items-center justify-center text-[#323130] hover:bg-[#EDEBE9] cursor-pointer"
                        aria-label="Disminuir cantidad"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <input
                        type="number"
                        step={product.isFractional ? '0.05' : '1'}
                        min={product.isFractional ? '0.05' : '1'}
                        max={product.stock}
                        value={quantity}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          if (!Number.isNaN(val)) {
                            updateCartQuantity(product.id, val);
                          }
                        }}
                        aria-label={`Cantidad de ${product.name}`}
                        className="w-18 h-7 px-1.5 text-center rounded-[4px] border border-[#C8C6C4] bg-white font-mono text-xs font-semibold text-[#0F2744] tabular-nums focus:outline-none focus:border-[#0067C0]"
                      />
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(product.id, quantity + step)}
                        className="w-7 h-7 rounded-[4px] border border-[#C8C6C4] bg-white flex items-center justify-center text-[#323130] hover:bg-[#EDEBE9] cursor-pointer"
                        aria-label="Aumentar cantidad"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <span className="text-[10.5px] font-mono text-[#605E5C] ml-0.5">
                        {product.unit}
                      </span>
                    </div>

                    <span className="font-mono text-[13px] font-bold text-[#0F2744] tabular-nums">
                      {formatMXN(subtotal)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Sticky Desktop Footer Totals & Actions */}
        <div className="p-3.5 border-t border-[#E1DFDD] bg-white space-y-2.5 shrink-0">
          {hasRestrictedItems && (
            <div className="px-2.5 py-1.5 rounded-[4px] bg-[#FDF3F4] border border-[#F1BBBC] text-[11px] text-[#A4262C] font-medium flex items-center gap-1.5">
              <Ban className="w-3.5 h-3.5 shrink-0 text-[#C50F1F]" />
              <span>
                Incluye artículos <strong>no aptos para crédito</strong> (requiere Tarjeta Maestra en GUI-04).
              </span>
            </div>
          )}

          <div className="flex items-baseline justify-between">
            <span className="text-[11px] font-semibold text-[#605E5C] uppercase tracking-wider">
              Total Ticket
            </span>
            <span className="font-mono text-2xl font-bold text-[#0F2744] tabular-nums">
              {formatMXN(cartSubtotal)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setActiveView('GUI-03')}
              disabled={detailedCart.length === 0}
              className="h-10 px-3 rounded-[4px] bg-[#107C10] hover:bg-[#0E6A0E] disabled:bg-[#C8C6C4] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <CreditCard className="w-4 h-4 shrink-0" />
              <span>Cobrar (F8)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('GUI-04')}
              disabled={detailedCart.length === 0}
              className="h-10 px-3 rounded-[4px] bg-[#0067C0] hover:bg-[#005A9E] disabled:bg-[#C8C6C4] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Nfc className="w-4 h-4 shrink-0" />
              <span>Crédito NFC (F9)</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setActiveView('GUI-05')}
              className="h-9 px-3 rounded-[4px] border border-[#C8C6C4] bg-white hover:bg-[#F3F2F1] text-[#201F1E] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5 text-[#0F2744] shrink-0" />
              <span>Abonos (GUI-05)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('GUI-06')}
              className="h-9 px-3 rounded-[4px] border border-[#C8C6C4] bg-white hover:bg-[#F3F2F1] text-[#201F1E] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 text-[#0F2744] shrink-0" />
              <span>Corte Ciego (GUI-06)</span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
