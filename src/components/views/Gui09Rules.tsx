import React, { useEffect, useState } from 'react';
import {
  Save,
  RotateCcw,
  ShieldAlert,
  Clock,
  Star,
  CheckCircle2,
  ArrowRight,
  SlidersHorizontal,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { INITIAL_RULES } from '../../data/initialData';
import { formatMXN } from '../../utils/formatters';

export const Gui09Rules: React.FC = () => {
  const { rules, updateRules, setActiveView, pushToast } = useStore();

  const [forgottenCardPenalty, setForgottenCardPenalty] = useState(
    String(rules.forgottenCardPenalty)
  );
  const [cardReplacementFee, setCardReplacementFee] = useState(
    String(rules.cardReplacementFee)
  );
  const [delinquencyToleranceDays, setDelinquencyToleranceDays] = useState(
    String(rules.delinquencyToleranceDays)
  );
  const [pointsRateHardware, setPointsRateHardware] = useState(
    String(rules.pointsRateHardware)
  );
  const [pointsRateGroceries, setPointsRateGroceries] = useState(
    String(rules.pointsRateGroceries)
  );
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    setForgottenCardPenalty(String(rules.forgottenCardPenalty));
    setCardReplacementFee(String(rules.cardReplacementFee));
    setDelinquencyToleranceDays(String(rules.delinquencyToleranceDays));
    setPointsRateHardware(String(rules.pointsRateHardware));
    setPointsRateGroceries(String(rules.pointsRateGroceries));
  }, [rules]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const fp = Number(forgottenCardPenalty);
    const cr = Number(cardReplacementFee);
    const dt = Number(delinquencyToleranceDays);
    const ph = Number(pointsRateHardware);
    const pg = Number(pointsRateGroceries);

    if (
      [fp, cr, dt, ph, pg].some((v) => Number.isNaN(v) || v < 0) ||
      dt < 1 ||
      ph > 25 ||
      pg > 25
    ) {
      pushToast(
        'error',
        'Parámetros fuera de rango',
        'Verifica que todos los montos sean positivos, tolerancia ≥ 1 día y puntos entre 0% y 25%.'
      );
      return;
    }

    updateRules({
      forgottenCardPenalty: fp,
      cardReplacementFee: cr,
      delinquencyToleranceDays: Math.round(dt),
      pointsRateHardware: ph,
      pointsRateGroceries: pg,
    });
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 4500);
  };

  const handleReset = () => {
    updateRules(INITIAL_RULES);
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 3500);
  };

  return (
    <div className="h-full flex flex-col overflow-hidden bg-[#F3F2F1]">
      {/* Fluent Desktop Command Header */}
      <div className="shrink-0 bg-white border-b border-[#E1DFDD] px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-bold text-[#201F1E] leading-tight">
            Configuración Global de Reglas y Penalizaciones
          </h1>
          <p className="text-[11px] text-[#605E5C]">
            GUI-09 · Parametrización dinámica conectada en vivo a ambas terminales POS (RF-16 / RNF-09)
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="h-8 inline-flex items-center gap-1.5 px-3 rounded-[4px] border border-[#C8C6C4] bg-white text-xs font-semibold text-[#201F1E] hover:bg-[#F3F2F1] transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Restaurar valores iniciales</span>
        </button>
      </div>

      {/* Scrollable Windows Settings Workspace */}
      <div className="flex-1 overflow-y-auto p-5">
        <div className="max-w-5xl mx-auto space-y-4">
          {savedBanner && (
            <div className="p-3.5 rounded-[4px] bg-[#DFF6DD] border border-[#A7D7A7] text-xs text-[#107C10] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Cambios guardados y sincronizados en tiempo real con ambas terminales POS.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveView('GUI-04')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] bg-white border border-[#A7D7A7] text-[#107C10] font-semibold hover:bg-[#F3FBF2] cursor-pointer"
                >
                  <span>Probar en GUI-04</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('GUI-05')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] bg-white border border-[#A7D7A7] text-[#107C10] font-semibold hover:bg-[#F3FBF2] cursor-pointer"
                >
                  <span>Probar en GUI-05</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-8 space-y-3.5">
              {/* Section 1: NFC Penalties & Replacement */}
              <div className="fluent-surface rounded-[6px] p-5 space-y-4">
                <div className="flex items-center gap-2 border-b border-[#EDEBE9] pb-2.5">
                  <ShieldAlert className="w-4 h-4 text-[#0067C0]" />
                  <h2 className="text-xs font-bold text-[#201F1E]">
                    Penalizaciones y Reposición de Tarjetas NFC
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="rule-forgotten"
                      className="block text-xs font-semibold text-[#201F1E] mb-1.5"
                    >
                      Penalización por olvido de tarjeta NFC (MXN)
                    </label>
                    <input
                      id="rule-forgotten"
                      type="number"
                      min="0"
                      step="1"
                      value={forgottenCardPenalty}
                      onChange={(e) => setForgottenCardPenalty(e.target.value)}
                      className="w-full h-10 px-3 rounded-[4px] border border-[#C8C6C4] font-mono text-base font-bold text-[#201F1E] tabular-nums focus:outline-none focus:border-[#0067C0] focus:ring-1 focus:ring-[#0067C0]"
                    />
                    <p className="text-[11px] text-[#605E5C] mt-1">
                      Se aplica automáticamente en GUI-04 al usar "Crédito sin tarjeta".
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="rule-replacement"
                      className="block text-xs font-semibold text-[#201F1E] mb-1.5"
                    >
                      Costo de reposición de tarjeta NFC (MXN)
                    </label>
                    <input
                      id="rule-replacement"
                      type="number"
                      min="0"
                      step="1"
                      value={cardReplacementFee}
                      onChange={(e) => setCardReplacementFee(e.target.value)}
                      className="w-full h-10 px-3 rounded-[4px] border border-[#C8C6C4] font-mono text-base font-bold text-[#201F1E] tabular-nums focus:outline-none focus:border-[#0067C0] focus:ring-1 focus:ring-[#0067C0]"
                    />
                    <p className="text-[11px] text-[#605E5C] mt-1">
                      Se aplica en GUI-05 al revocar UID extraviado y asignar nueva tarjeta.
                    </p>
                  </div>
                </div>
              </div>

              {/* Section 2: Delinquency Tolerance */}
              <div className="fluent-surface rounded-[6px] p-5 space-y-4">
                <div className="flex items-center gap-2 border-b border-[#EDEBE9] pb-2.5">
                  <Clock className="w-4 h-4 text-[#0067C0]" />
                  <h2 className="text-xs font-bold text-[#201F1E]">
                    Política de Morosidad y Cartera Vencida
                  </h2>
                </div>

                <div className="max-w-xs">
                  <label
                    htmlFor="rule-tolerance"
                    className="block text-xs font-semibold text-[#201F1E] mb-1.5"
                  >
                    Días de tolerancia para alerta de morosidad
                  </label>
                  <div className="relative">
                    <input
                      id="rule-tolerance"
                      type="number"
                      min="1"
                      max="90"
                      step="1"
                      value={delinquencyToleranceDays}
                      onChange={(e) => setDelinquencyToleranceDays(e.target.value)}
                      className="w-full h-10 px-3 pr-14 rounded-[4px] border border-[#C8C6C4] font-mono text-base font-bold text-[#201F1E] tabular-nums focus:outline-none focus:border-[#0067C0] focus:ring-1 focus:ring-[#0067C0]"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#605E5C]">
                      días
                    </span>
                  </div>
                  <p className="text-[11px] text-[#605E5C] mt-1">
                    Cuentas con atraso igual o mayor activan alerta roja en GUI-04 y suman a Cartera Vencida en GUI-07.
                  </p>
                </div>
              </div>

              {/* Section 3: Loyalty Points Rates */}
              <div className="fluent-surface rounded-[6px] p-5 space-y-4">
                <div className="flex items-center gap-2 border-b border-[#EDEBE9] pb-2.5">
                  <Star className="w-4 h-4 text-[#107C10]" />
                  <h2 className="text-xs font-bold text-[#201F1E]">
                    Programa Unificado de Puntos de Fidelidad
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="rule-pts-hw"
                      className="block text-xs font-semibold text-[#201F1E] mb-1.5"
                    >
                      Acumulación de puntos en Ferretería (%)
                    </label>
                    <div className="relative">
                      <input
                        id="rule-pts-hw"
                        type="number"
                        min="0"
                        max="25"
                        step="0.5"
                        value={pointsRateHardware}
                        onChange={(e) => setPointsRateHardware(e.target.value)}
                        className="w-full h-10 px-3 pr-9 rounded-[4px] border border-[#C8C6C4] font-mono text-base font-bold text-[#201F1E] tabular-nums focus:outline-none focus:border-[#0067C0] focus:ring-1 focus:ring-[#0067C0]"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs font-bold text-[#605E5C]">
                        %
                      </span>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="rule-pts-gr"
                      className="block text-xs font-semibold text-[#201F1E] mb-1.5"
                    >
                      Acumulación de puntos en Abarrotes (%)
                    </label>
                    <div className="relative">
                      <input
                        id="rule-pts-gr"
                        type="number"
                        min="0"
                        max="25"
                        step="0.5"
                        value={pointsRateGroceries}
                        onChange={(e) => setPointsRateGroceries(e.target.value)}
                        className="w-full h-10 px-3 pr-9 rounded-[4px] border border-[#C8C6C4] font-mono text-base font-bold text-[#201F1E] tabular-nums focus:outline-none focus:border-[#0067C0] focus:ring-1 focus:ring-[#0067C0]"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs font-bold text-[#605E5C]">
                        %
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-11 rounded-[4px] bg-[#0067C0] hover:bg-[#005A9E] text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Guardar Reglas y Aplicar en Vivo al POS</span>
              </button>
            </div>

            {/* Right Column: Live Active Summary */}
            <div className="lg:col-span-4 fluent-surface rounded-[6px] p-5 space-y-3.5">
              <div className="flex items-center gap-2 border-b border-[#EDEBE9] pb-2.5">
                <SlidersHorizontal className="w-4 h-4 text-[#0067C0]" />
                <h3 className="text-xs font-bold text-[#201F1E]">
                  Parámetros Activos Ahora Mismo
                </h3>
              </div>
              <p className="text-[11px] text-[#605E5C] leading-snug">
                Estos valores se consultan en memoria en tiempo real desde GUI-03, GUI-04, GUI-05 y GUI-07 sin reiniciar el sistema.
              </p>

              <div className="divide-y divide-[#EDEBE9] text-xs tabular-nums">
                <div className="py-2 flex justify-between">
                  <span className="text-[#605E5C]">Olvido tarjeta NFC</span>
                  <span className="font-mono font-bold text-[#201F1E]">
                    {formatMXN(rules.forgottenCardPenalty)}
                  </span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-[#605E5C]">Reposición NFC</span>
                  <span className="font-mono font-bold text-[#201F1E]">
                    {formatMXN(rules.cardReplacementFee)}
                  </span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-[#605E5C]">Tolerancia morosidad</span>
                  <span className="font-mono font-bold text-[#201F1E]">
                    {rules.delinquencyToleranceDays} días
                  </span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-[#605E5C]">Puntos Ferretería</span>
                  <span className="font-mono font-bold text-[#107C10]">
                    {rules.pointsRateHardware}%
                  </span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-[#605E5C]">Puntos Abarrotes</span>
                  <span className="font-mono font-bold text-[#107C10]">
                    {rules.pointsRateGroceries}%
                  </span>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
