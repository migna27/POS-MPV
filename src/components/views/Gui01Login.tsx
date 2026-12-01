import React, { useState } from 'react';
import {
  Wrench,
  ShoppingBasket,
  UserCheck,
  KeyRound,
  Banknote,
  ArrowRight,
  Delete,
  CheckCircle2,
  AlertCircle,
  Monitor,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { CASHIERS } from '../../data/initialData';
import { TerminalId } from '../../types/pos';
import { formatMXN } from '../../utils/formatters';

export const Gui01Login: React.FC = () => {
  const { shift, openShift } = useStore();
  const [terminalId, setTerminalId] = useState<TerminalId>(shift.terminalId);
  const [cashierId, setCashierId] = useState<string>(shift.cashierId);
  const [pin, setPin] = useState<string>('1234');
  const [initialFloat, setInitialFloat] = useState<string>('1000');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedCashier = CASHIERS.find((c) => c.id === cashierId) ?? CASHIERS[0];

  const handleSelectCashier = (id: string) => {
    setCashierId(id);
    const found = CASHIERS.find((c) => c.id === id);
    if (found) {
      setPin(found.pin);
    }
    setErrorMsg(null);
  };

  const handleDigit = (digit: string) => {
    setErrorMsg(null);
    setPin((prev) => (prev.length < 4 ? prev + digit : prev));
  };

  const handleBackspace = () => {
    setErrorMsg(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.trim() !== selectedCashier.pin) {
      setErrorMsg('Credenciales inválidas. Verifica el PIN del cajero seleccionado.');
      return;
    }
    const parsedFloat = Number(initialFloat);
    if (Number.isNaN(parsedFloat) || parsedFloat < 0) {
      setErrorMsg('Ingresa un fondo inicial de efectivo válido ($0.00 o mayor).');
      return;
    }
    setErrorMsg(null);
    openShift(terminalId, cashierId, parsedFloat);
  };

  return (
    <div className="h-full flex flex-col overflow-hidden bg-[#F3F2F1]">
      {/* Fluent Desktop Command Header */}
      <div className="shrink-0 bg-white border-b border-[#E1DFDD] px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-bold text-[#201F1E] leading-tight">
            Acceso de Cajeros y Selección de Terminal
          </h1>
          <p className="text-[11px] text-[#605E5C]">
            GUI-01 · Control de acceso individual por PIN y apertura de fondo inicial de efectivo
          </p>
        </div>

        {shift.isOpen && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[#DFF6DD] border border-[#A7D7A7] text-[11px] font-semibold text-[#107C10]">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>
              Turno activo: {shift.cashierName} · {shift.terminalName}
            </span>
          </div>
        )}
      </div>

      {/* Scrollable Desktop Workspace */}
      <div className="flex-1 overflow-y-auto p-5">
        <div className="max-w-5xl mx-auto">
          <form
            onSubmit={handleSubmit}
            className="fluent-surface rounded-[6px] overflow-hidden grid grid-cols-1 lg:grid-cols-12"
          >
            {/* Left Column: Terminal + 4 Cashiers + Float */}
            <div className="lg:col-span-7 p-6 space-y-5 lg:border-r border-[#E1DFDD]">
              {/* 1. Terminal Selection */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-[#201F1E] flex items-center gap-1.5">
                    <Monitor className="w-3.5 h-3.5 text-[#0067C0]" />
                    <span>1. Seleccionar Terminal de Mostrador</span>
                  </label>
                  <span className="text-[11px] text-[#605E5C]">2 cajas en red LAN</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setTerminalId('T1-FERRETERIA')}
                    className={`relative p-3.5 rounded-[4px] border text-left transition-colors flex items-start gap-3 cursor-pointer ${
                      terminalId === 'T1-FERRETERIA'
                        ? 'border-[#0067C0] bg-[#EFF6FC]'
                        : 'border-[#E1DFDD] hover:border-[#C8C6C4] bg-white hover:bg-[#FAF9F8]'
                    }`}
                  >
                    {terminalId === 'T1-FERRETERIA' && (
                      <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[#0067C0]" />
                    )}
                    <div
                      className={`p-2 rounded-[4px] shrink-0 ${
                        terminalId === 'T1-FERRETERIA'
                          ? 'bg-[#0067C0] text-white'
                          : 'bg-[#F3F2F1] text-[#605E5C]'
                      }`}
                    >
                      <Wrench className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#201F1E]">
                        Terminal 1: Ferretería
                      </p>
                      <p className="text-[11px] text-[#605E5C] mt-0.5 leading-snug">
                        Filtro inicial en ferretería y venta fraccionaria (m, kg)
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTerminalId('T2-ABARROTES')}
                    className={`relative p-3.5 rounded-[4px] border text-left transition-colors flex items-start gap-3 cursor-pointer ${
                      terminalId === 'T2-ABARROTES'
                        ? 'border-[#0067C0] bg-[#EFF6FC]'
                        : 'border-[#E1DFDD] hover:border-[#C8C6C4] bg-white hover:bg-[#FAF9F8]'
                    }`}
                  >
                    {terminalId === 'T2-ABARROTES' && (
                      <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[#0067C0]" />
                    )}
                    <div
                      className={`p-2 rounded-[4px] shrink-0 ${
                        terminalId === 'T2-ABARROTES'
                          ? 'bg-[#0067C0] text-white'
                          : 'bg-[#F3F2F1] text-[#605E5C]'
                      }`}
                    >
                      <ShoppingBasket className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#201F1E]">
                        Terminal 2: Abarrotes
                      </p>
                      <p className="text-[11px] text-[#605E5C] mt-0.5 leading-snug">
                        Filtro inicial en tienda de abarrotes de alta rotación
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* 2. Cashier Selection (4 Cashiers) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-[#201F1E]">
                    2. Seleccionar Cajero Responsable
                  </label>
                  <span className="text-[11px] text-[#605E5C]">
                    {CASHIERS.length} operadores registrados
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CASHIERS.map((c) => {
                    const active = cashierId === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleSelectCashier(c.id)}
                        className={`relative px-3.5 py-2.5 rounded-[4px] border text-left transition-colors flex items-center gap-2.5 cursor-pointer ${
                          active
                            ? 'border-[#0067C0] bg-[#EFF6FC]'
                            : 'border-[#E1DFDD] hover:border-[#C8C6C4] bg-white hover:bg-[#FAF9F8]'
                        }`}
                      >
                        {active && (
                          <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#0067C0]" />
                        )}
                        <div
                          className={`w-8 h-8 rounded-[4px] flex items-center justify-center shrink-0 ${
                            active
                              ? 'bg-[#0067C0] text-white'
                              : 'bg-[#F3F2F1] text-[#605E5C]'
                          }`}
                        >
                          <UserCheck className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#201F1E] truncate">
                            {c.name} - {c.role}
                          </p>
                          <p className="text-[11px] text-[#605E5C] font-mono">
                            {c.id} · PIN {c.pin}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Initial Cash Float */}
              <div>
                <label
                  htmlFor="initial-float"
                  className="block text-xs font-bold text-[#201F1E] mb-1.5"
                >
                  3. Fondo Inicial de Efectivo en Cajón (MXN)
                </label>
                <div className="relative">
                  <Banknote className="w-4 h-4 text-[#605E5C] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="initial-float"
                    type="number"
                    min="0"
                    step="10"
                    value={initialFloat}
                    onChange={(e) => setInitialFloat(e.target.value)}
                    className="w-full h-11 pl-10 pr-16 rounded-[4px] border border-[#C8C6C4] bg-white font-mono text-lg font-bold text-[#201F1E] tabular-nums focus:outline-none focus:border-[#0067C0] focus:ring-1 focus:ring-[#0067C0]"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-[#605E5C]">
                    MXN
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                  {[500, 1000, 1500, 2000, 2500].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setInitialFloat(String(preset))}
                      className={`px-2.5 py-1 text-[11px] font-mono font-semibold rounded-[4px] border tabular-nums transition-colors cursor-pointer ${
                        Number(initialFloat) === preset
                          ? 'bg-[#EFF6FC] border-[#0067C0] text-[#0067C0]'
                          : 'bg-[#FAF9F8] border-[#E1DFDD] text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#201F1E]'
                      }`}
                    >
                      {formatMXN(preset)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: PIN Entry & Action */}
            <div className="lg:col-span-5 p-6 bg-[#FAF9F8] flex flex-col justify-between gap-5">
              <div>
                <label
                  htmlFor="cashier-pin"
                  className="flex items-center gap-1.5 text-xs font-bold text-[#201F1E] mb-2"
                >
                  <KeyRound className="w-3.5 h-3.5 text-[#0067C0]" />
                  <span>4. PIN de Acceso Individual</span>
                </label>
                <input
                  id="cashier-pin"
                  type="password"
                  maxLength={4}
                  value={pin}
                  onChange={(e) => {
                    setErrorMsg(null);
                    setPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                  }}
                  placeholder="••••"
                  className="w-full h-12 px-4 rounded-[4px] border border-[#C8C6C4] bg-white text-center font-mono text-2xl tracking-[0.5em] text-[#201F1E] focus:outline-none focus:border-[#0067C0] focus:ring-1 focus:ring-[#0067C0]"
                />
                <p className="text-[11px] text-[#605E5C] mt-1.5 text-center">
                  PIN precargado para <strong>{selectedCashier.name}</strong>:{' '}
                  <span className="font-mono font-bold text-[#0067C0]">
                    {selectedCashier.pin}
                  </span>
                </p>

                {/* Desktop / Touch Keypad */}
                <div className="grid grid-cols-3 gap-1.5 mt-4">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                    <button
                      key={digit}
                      type="button"
                      onClick={() => handleDigit(digit)}
                      className="h-11 rounded-[4px] bg-white border border-[#E1DFDD] hover:border-[#C8C6C4] font-mono text-base font-bold text-[#201F1E] hover:bg-[#F3F2F1] active:bg-[#E1DFDD] transition-colors cursor-pointer"
                    >
                      {digit}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setPin('')}
                    className="h-11 rounded-[4px] bg-white border border-[#E1DFDD] hover:border-[#C8C6C4] text-[11px] font-semibold text-[#605E5C] hover:bg-[#F3F2F1] transition-colors cursor-pointer"
                  >
                    Limpiar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDigit('0')}
                    className="h-11 rounded-[4px] bg-white border border-[#E1DFDD] hover:border-[#C8C6C4] font-mono text-base font-bold text-[#201F1E] hover:bg-[#F3F2F1] transition-colors cursor-pointer"
                  >
                    0
                  </button>
                  <button
                    type="button"
                    onClick={handleBackspace}
                    className="h-11 rounded-[4px] bg-white border border-[#E1DFDD] hover:border-[#C8C6C4] flex items-center justify-center text-[#605E5C] hover:bg-[#F3F2F1] transition-colors cursor-pointer"
                    aria-label="Borrar último dígito"
                  >
                    <Delete className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {errorMsg && (
                  <div className="p-3 rounded-[4px] bg-[#FDF3F4] border border-[#F1BBBC] text-xs font-medium text-[#C50F1F] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full h-11 rounded-[4px] bg-[#0067C0] hover:bg-[#005A9E] text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>Abrir Turno en {terminalId === 'T1-FERRETERIA' ? 'Terminal 1' : 'Terminal 2'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
