import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Edit3,
  ArrowUpDown,
  AlertTriangle,
  X,
  CheckCircle2,
  Ban,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  AreaType,
  InventoryMovementType,
  Product,
  UnitOfMeasure,
} from '../../types/pos';
import { formatMXN, formatQty } from '../../utils/formatters';

const UNITS: UnitOfMeasure[] = ['pza', 'kg', 'g', 'm', 'litro', 'bulto', 'caja', 'paquete'];

const EMPTY_PRODUCT_FORM: Omit<Product, 'id'> = {
  sku: '',
  name: '',
  area: 'Ferretería',
  price: 0,
  cost: 0,
  unit: 'pza',
  isFractional: false,
  stock: 10,
  minStock: 5,
  creditEligible: true,
};

export const Gui08Inventory: React.FC = () => {
  const {
    products,
    inventoryMovements,
    upsertProduct,
    recordInventoryMovement,
    pushToast,
  } = useStore();

  const [search, setSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState<'Todos' | AreaType>('Todos');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [form, setForm] = useState<Omit<Product, 'id'>>(EMPTY_PRODUCT_FORM);

  const [movementProduct, setMovementProduct] = useState<Product | null>(null);
  const [movementType, setMovementType] = useState<InventoryMovementType>('Entrada');
  const [movementQty, setMovementQty] = useState<string>('10');
  const [movementReason, setMovementReason] = useState<string>('');

  const lowStockCount = useMemo(
    () => products.filter((p) => p.stock <= p.minStock).length,
    [products]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchArea = areaFilter === 'Todos' || p.area === areaFilter;
      const matchLow = !onlyLowStock || p.stock <= p.minStock;
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.unit.toLowerCase().includes(q);
      return matchArea && matchLow && matchSearch;
    });
  }, [areaFilter, onlyLowStock, products, search]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_PRODUCT_FORM,
      sku: `PRD-${Math.floor(200 + Math.random() * 799)}`,
    });
    setProductModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingId(product.id);
    const { id: _id, ...rest } = product;
    setForm(rest);
    setProductModalOpen(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.sku.trim()) {
      pushToast('warning', 'Datos incompletos', 'Nombre y código SKU son obligatorios.');
      return;
    }
    if (form.price <= 0 || form.cost < 0 || form.minStock < 0) {
      pushToast('warning', 'Valores inválidos', 'Verifica precio, costo y stock mínimo.');
      return;
    }
    upsertProduct(editingId ? { ...form, id: editingId } : form);
    setProductModalOpen(false);
  };

  const handleSaveMovement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!movementProduct) return;
    const qty = Number(movementQty);
    if (Number.isNaN(qty) || qty === 0) {
      pushToast('warning', 'Cantidad inválida', 'Ingresa una cantidad distinta de cero.');
      return;
    }
    recordInventoryMovement({
      productId: movementProduct.id,
      type: movementType,
      quantity: qty,
      reason: movementReason,
    });
    setMovementProduct(null);
    setMovementReason('');
  };

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Fluent Command Bar */}
      <div className="px-5 py-2.5 bg-white border-b border-[#E1DFDD] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          <h1 className="text-[16px] font-bold text-[#0F2744] leading-tight">
            Gestión de Inventario Multi-Unidad
          </h1>
          <p className="text-[11px] text-[#605E5C]">
            GUI-08 · {products.length} productos sincronizados en LAN · {lowStockCount} en alerta de stock mínimo
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56">
            <Search className="w-3.5 h-3.5 text-[#605E5C] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar SKU o nombre..."
              className="w-full h-8 pl-8 pr-3 bg-[#FAF9F8] border border-[#C8C6C4] rounded-[4px] text-xs focus:bg-white focus:outline-none focus:border-[#0067C0]"
            />
          </div>

          <div className="inline-flex bg-[#F3F2F1] p-0.5 rounded-[4px] border border-[#E1DFDD]">
            {(['Todos', 'Ferretería', 'Abarrotes'] as ('Todos' | AreaType)[]).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAreaFilter(a)}
                className={`h-7 px-2.5 rounded-[3px] text-xs font-semibold transition-colors cursor-pointer ${
                  areaFilter === a
                    ? 'bg-white text-[#0067C0] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                    : 'text-[#605E5C] hover:text-[#201F1E]'
                }`}
              >
                {a}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setOnlyLowStock((prev) => !prev)}
            className={`h-8 px-3 rounded-[4px] border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              onlyLowStock
                ? 'bg-[#C50F1F] text-white border-[#C50F1F]'
                : 'bg-white text-[#A4262C] border-[#F1BBBC] hover:bg-[#FDF3F4]'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Stock bajo ({lowStockCount})</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="h-8 px-3.5 rounded-[4px] bg-[#0067C0] hover:bg-[#005A9E] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nuevo Producto</span>
          </button>
        </div>
      </div>

      {/* Scrollable DataGrid & Movements */}
      <div className="flex-1 overflow-y-auto thin-scrollbar p-5 space-y-4">
        <div className="fluent-surface rounded-[6px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#FAF9F8] border-b border-[#E1DFDD] text-[#605E5C] font-semibold sticky top-0">
                <tr>
                  <th className="px-3.5 py-2.5">SKU</th>
                  <th className="px-3.5 py-2.5">Producto</th>
                  <th className="px-3.5 py-2.5">Área · Unidad</th>
                  <th className="px-3.5 py-2.5 text-right">Costo</th>
                  <th className="px-3.5 py-2.5 text-right">Precio</th>
                  <th className="px-3.5 py-2.5 text-right">Margen</th>
                  <th className="px-3.5 py-2.5 text-right">Existencia</th>
                  <th className="px-3.5 py-2.5 text-right">Mínimo</th>
                  <th className="px-3.5 py-2.5">Crédito</th>
                  <th className="px-3.5 py-2.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F2F1] tabular-nums">
                {filtered.map((p) => {
                  const isLow = p.stock <= p.minStock;
                  const marginPct = p.price > 0 ? Math.round(((p.price - p.cost) / p.price) * 100) : 0;
                  return (
                    <tr
                      key={p.id}
                      className={
                        isLow ? 'bg-[#FDF3F4]/55 hover:bg-[#FDF3F4]' : 'hover:bg-[#FAF9F8]'
                      }
                    >
                      <td className="px-3.5 py-2.5 font-mono font-semibold text-[#605E5C]">
                        {p.sku}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <p className="font-semibold text-[#0F2744]">{p.name}</p>
                        <p className="text-[10.5px] text-[#605E5C]">
                          {p.isFractional ? 'Fraccionario' : 'Entero'}
                        </p>
                      </td>
                      <td className="px-3.5 py-2.5 text-[#323130]">
                        {p.area} · <span className="font-mono">{p.unit}</span>
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono text-[#605E5C]">
                        {formatMXN(p.cost)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono font-bold text-[#0F2744]">
                        {formatMXN(p.price)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono text-[#605E5C]">
                        {marginPct}%
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono">
                        <span
                          className={`font-bold ${
                            isLow ? 'text-[#C50F1F]' : 'text-[#107C10]'
                          }`}
                        >
                          {formatQty(p.stock, p.isFractional)} {p.unit}
                        </span>
                        {isLow && (
                          <span className="block text-[10px] font-sans font-bold text-[#C50F1F]">
                            Stock mínimo
                          </span>
                        )}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono text-[#605E5C]">
                        {formatQty(p.minStock, p.isFractional)} {p.unit}
                      </td>
                      <td className="px-3.5 py-2.5">
                        {p.creditEligible ? (
                          <span className="inline-flex items-center gap-1 text-[#107C10] font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Apto
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#C50F1F] font-bold">
                            <Ban className="w-3.5 h-3.5" />
                            No apto
                          </span>
                        )}
                      </td>
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            className="h-7 px-2.5 rounded-[4px] border border-[#C8C6C4] bg-white hover:bg-[#F3F2F1] text-[#323130] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setMovementProduct(p);
                              setMovementType('Entrada');
                              setMovementQty(p.isFractional ? '5' : '10');
                              setMovementReason('');
                            }}
                            className="h-7 px-2.5 rounded-[4px] bg-[#EFF6FC] border border-[#0067C0]/30 hover:bg-[#0067C0] hover:text-white text-[#0067C0] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <ArrowUpDown className="w-3 h-3" />
                            <span>Movimiento</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Inventory Movements Log */}
        <div className="fluent-surface rounded-[6px] overflow-hidden">
          <div className="px-4 py-2.5 bg-[#FAF9F8] border-b border-[#E1DFDD]">
            <h2 className="text-xs font-bold text-[#0F2744]">
              Bitácora de Entradas, Ajustes y Mermas ({inventoryMovements.length})
            </h2>
          </div>
          <div className="divide-y divide-[#F3F2F1] text-xs">
            {inventoryMovements.map((m) => (
              <div
                key={m.id}
                className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 hover:bg-[#FAF9F8]"
              >
                <div className="min-w-0">
                  <span
                    className={`font-bold ${
                      m.type === 'Entrada'
                        ? 'text-[#107C10]'
                        : m.type === 'Merma'
                        ? 'text-[#C50F1F]'
                        : 'text-[#0067C0]'
                    }`}
                  >
                    {m.type}
                  </span>
                  <span className="text-[#A19F9D]"> · </span>
                  <span className="font-semibold text-[#0F2744]">{m.productName}</span>
                  <span className="text-[#A19F9D]"> · </span>
                  <span className="text-[#605E5C]">{m.reason}</span>
                </div>
                <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                  <span className="text-[11px] text-[#797775]">{m.timestamp}</span>
                  <span className="font-semibold text-[#201F1E]">
                    {m.previousStock} → {m.newStock} ({m.quantityDelta >= 0 ? '+' : ''}
                    {m.quantityDelta})
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal 1: Add / Edit Product */}
      {productModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveProduct}
            className="fluent-dialog rounded-[8px] w-full max-w-lg overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-[#0F2744] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {editingId ? 'Editar Producto del Catálogo' : 'Alta de Nuevo Producto'}
              </h3>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="p-1 rounded hover:bg-white/10 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#323130] mb-1">SKU</label>
                  <input
                    type="text"
                    required
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                    className="w-full h-9 px-3 rounded-[4px] border border-[#C8C6C4] font-mono"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-semibold text-[#323130] mb-1">
                    Nombre del Producto
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full h-9 px-3 rounded-[4px] border border-[#C8C6C4]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#323130] mb-1">Área</label>
                  <select
                    value={form.area}
                    onChange={(e) => setForm({ ...form, area: e.target.value as AreaType })}
                    className="w-full h-9 px-3 rounded-[4px] border border-[#C8C6C4] bg-white"
                  >
                    <option value="Ferretería">Ferretería</option>
                    <option value="Abarrotes">Abarrotes</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#323130] mb-1">
                    Unidad de Medida
                  </label>
                  <select
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value as UnitOfMeasure })}
                    className="w-full h-9 px-3 rounded-[4px] border border-[#C8C6C4] bg-white font-mono"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-[#323130] mb-1">Costo (MXN)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    required
                    value={form.cost}
                    onChange={(e) => setForm({ ...form, cost: Number(e.target.value) })}
                    className="w-full h-9 px-3 rounded-[4px] border border-[#C8C6C4] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#323130] mb-1">Precio (MXN)</label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                    className="w-full h-9 px-3 rounded-[4px] border border-[#C8C6C4] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#323130] mb-1">Stock Actual</label>
                  <input
                    type="number"
                    min="0"
                    step={form.isFractional ? '0.1' : '1'}
                    required
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
                    className="w-full h-9 px-3 rounded-[4px] border border-[#C8C6C4] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#323130] mb-1">Stock Mínimo</label>
                  <input
                    type="number"
                    min="0"
                    step={form.isFractional ? '0.1' : '1'}
                    required
                    value={form.minStock}
                    onChange={(e) => setForm({ ...form, minStock: Number(e.target.value) })}
                    className="w-full h-9 px-3 rounded-[4px] border border-[#C8C6C4] font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="flex items-center justify-between p-3 rounded-[4px] border border-[#E1DFDD] bg-[#FAF9F8] cursor-pointer">
                  <div>
                    <p className="font-semibold text-[#201F1E]">Soporte fraccionario</p>
                    <p className="text-[11px] text-[#605E5C]">Permite decimales (kg, m)</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.isFractional}
                    onChange={(e) => setForm({ ...form, isFractional: e.target.checked })}
                    className="w-4 h-4 accent-[#0067C0]"
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded-[4px] border border-[#E1DFDD] bg-[#FAF9F8] cursor-pointer">
                  <div>
                    <p className="font-semibold text-[#201F1E]">Apto para crédito</p>
                    <p className="text-[11px] text-[#605E5C]">Desactivar bloquea crédito</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.creditEligible}
                    onChange={(e) => setForm({ ...form, creditEligible: e.target.checked })}
                    className="w-4 h-4 accent-[#107C10]"
                  />
                </label>
              </div>
            </div>

            <div className="px-5 py-3 bg-[#FAF9F8] border-t border-[#E1DFDD] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="h-8 px-4 rounded-[4px] border border-[#C8C6C4] bg-white text-xs font-semibold text-[#323130]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="h-8 px-4 rounded-[4px] bg-[#0067C0] text-white text-xs font-semibold hover:bg-[#005A9E]"
              >
                Guardar Producto
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 2: Quick Stock Movement */}
      {movementProduct && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveMovement}
            className="fluent-dialog rounded-[8px] w-full max-w-md overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-[#0F2744] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">Registrar Movimiento de Inventario</h3>
              <button
                type="button"
                onClick={() => setMovementProduct(null)}
                className="p-1 rounded hover:bg-white/10 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 rounded-[4px] bg-[#FAF9F8] border border-[#E1DFDD]">
                <p className="font-bold text-[#0F2744]">{movementProduct.name}</p>
                <p className="font-mono text-[#605E5C] mt-0.5 tabular-nums">
                  Existencia actual:{' '}
                  <strong>
                    {formatQty(movementProduct.stock, movementProduct.isFractional)}{' '}
                    {movementProduct.unit}
                  </strong>
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['Entrada', 'Ajuste', 'Merma'] as InventoryMovementType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setMovementType(t)}
                    className={`h-9 rounded-[4px] border font-semibold transition-colors cursor-pointer ${
                      movementType === t
                        ? t === 'Merma'
                          ? 'bg-[#C50F1F] text-white border-[#C50F1F]'
                          : t === 'Entrada'
                          ? 'bg-[#107C10] text-white border-[#107C10]'
                          : 'bg-[#0067C0] text-white border-[#0067C0]'
                        : 'bg-white text-[#323130] border-[#C8C6C4] hover:bg-[#F3F2F1]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div>
                <label className="block font-semibold text-[#323130] mb-1">
                  Cantidad ({movementProduct.unit}){' '}
                  {movementType === 'Ajuste' ? '(usa negativo para restar)' : ''}
                </label>
                <input
                  type="number"
                  step={movementProduct.isFractional ? '0.1' : '1'}
                  value={movementQty}
                  onChange={(e) => setMovementQty(e.target.value)}
                  className="w-full h-9 px-3 rounded-[4px] border border-[#C8C6C4] font-mono text-sm font-bold text-[#0F2744]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#323130] mb-1">
                  Motivo / Referencia
                </label>
                <input
                  type="text"
                  value={movementReason}
                  onChange={(e) => setMovementReason(e.target.value)}
                  placeholder="Factura de proveedor, conteo físico o merma"
                  className="w-full h-9 px-3 rounded-[4px] border border-[#C8C6C4]"
                />
              </div>
            </div>

            <div className="px-5 py-3 bg-[#FAF9F8] border-t border-[#E1DFDD] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMovementProduct(null)}
                className="h-8 px-4 rounded-[4px] border border-[#C8C6C4] bg-white text-xs font-semibold text-[#323130]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="h-8 px-4 rounded-[4px] bg-[#0067C0] text-white text-xs font-semibold hover:bg-[#005A9E]"
              >
                Aplicar {movementType}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
