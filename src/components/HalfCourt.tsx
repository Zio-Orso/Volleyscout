import React from 'react';
import type {CourtZone, Lineup, SetNumber, TeamSide} from '../types/volley';
import {
  BACK_ROW_ZONES,
  FRONT_ROW_ZONES,
  getRoleLabel,
  isLiberoActiveInSlot,
} from '../utils/volleyLogic';

interface HalfCourtProps {
  setNumber: SetNumber;
  lineup: Lineup;
  configured: boolean;
  serving: TeamSide;
  onEditLineup: () => void;
  onEditZone: (zone: CourtZone) => void;
}

export const HalfCourt: React.FC<HalfCourtProps> = ({
  setNumber,
  lineup,
  configured,
  serving,
  onEditLineup,
  onEditZone,
}) => {

  const renderRoleBadge = (zone: CourtZone) => {
    const slot = lineup[zone];
    const label = getRoleLabel(lineup, zone);
    const showLibero = isLiberoActiveInSlot(zone, slot);
    const color =
      label === 'P'
        ? 'bg-orange-500 text-white'
        : label === 'O'
          ? 'bg-indigo-700 text-white'
          : slot.role === 'C'
            ? 'bg-slate-200 text-slate-800'
            : 'bg-slate-100 text-slate-700';

    return (
      <div className="flex items-center gap-1">
        <span
          className={`inline-flex h-5 min-w-[24px] items-center justify-center rounded-md px-1 text-[11px] roomy:h-6 roomy:text-xs font-extrabold ${color}`}
        >
          {label}
        </span>
        {showLibero && (
          <span
            title="Libero in seconda linea"
            className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-md bg-teal-700 px-1 text-[11px] roomy:h-6 roomy:text-xs font-extrabold text-white"
          >
            L
          </span>
        )}
      </div>
    );
  };

  const renderZoneCard = (zone: CourtZone) => {
    const slot = lineup[zone];
    const showLibero = isLiberoActiveInSlot(zone, slot);
    const isSetter = slot.role === 'P';

    return (
      <button
        key={zone}
        type="button"
        onClick={() => onEditZone(zone)}
        aria-label={`Zona ${zone}, ruolo ${getRoleLabel(lineup, zone)}, maglia ${slot.number || 'non assegnata'}${showLibero ? ', L in campo' : ''}`}
        className={`group relative flex min-h-[54px] flex-col justify-between rounded-lg border px-2 py-1 text-left transition-all active:scale-[0.98] short-landscape:min-h-[40px] short-landscape:py-0.5 roomy:min-h-[86px] roomy:rounded-xl roomy:p-2.5 ${
          isSetter
            ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
            : showLibero
              ? 'border-teal-700 bg-teal-50 text-slate-900 shadow-xs'
              : 'border-white/90 bg-white/95 text-slate-900 shadow-xs hover:border-slate-300'
        }`}
      >
        <div className="flex w-full items-center justify-between gap-1">
          <span
            className={`text-[11px] font-bold tracking-tight whitespace-nowrap ${
              isSetter ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            Z{zone}
            {zone === 1 && (
              <span className={isSetter ? 'text-orange-400' : 'text-orange-600'}>
                {serving === 'us' ? ' Batt.' : ' Ric.'}
              </span>
            )}
          </span>

          {renderRoleBadge(zone)}
        </div>

        <div className="mt-0.5 flex items-baseline justify-between gap-1">
          <span
            className={`font-display text-2xl font-extrabold leading-none tabular-nums short-landscape:text-xl roomy:text-4xl ${
              !slot.number
                ? isSetter
                  ? 'text-slate-500'
                  : 'text-slate-300'
                : ''
            }`}
          >
            {slot.number || '--'}
          </span>
        </div>
      </button>
    );
  };

  return (
    <section
      aria-label={`Metà campo Set ${setNumber}`}
      className="overflow-hidden rounded-2xl bg-slate-900 p-1.5 shadow-sm roomy:p-3.5"
    >
      {/* Stylized Volleyball Half-Court */}
      <div className="relative rounded-xl border-2 border-white bg-[#f3e3d3] p-1.5 roomy:p-3">
        {/* Net Bar */}
        <div className="mb-1.5 flex items-center justify-center rounded bg-slate-900/90 py-0.5 text-[9px] font-bold tracking-[0.2em] text-white uppercase roomy:mb-2 roomy:py-1">
          Rete
        </div>

        {/* Front Row: Zones 4, 3, 2 */}
        <div className="grid grid-cols-3 gap-1 roomy:gap-2.5">
          {FRONT_ROW_ZONES.map((zone) => renderZoneCard(zone))}
        </div>

        {/* 3-Meter Attack Line */}
        <div className="my-1 flex items-center gap-2 roomy:my-2.5">
          <div className="h-0 flex-1 border-t-2 border-dashed border-white/95" />
          <span className="text-[9px] font-semibold tracking-wide text-slate-600">
            Linea 3m
          </span>
          <div className="h-0 flex-1 border-t-2 border-dashed border-white/95" />
        </div>

        {/* Back Row: Zones 5, 6, 1 */}
        <div className="grid grid-cols-3 gap-1 roomy:gap-2.5">
          {BACK_ROW_ZONES.map((zone) => renderZoneCard(zone))}
        </div>

        {/* Unconfigured overlay prompt */}
        {!configured && (
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-900/95 px-3 py-1.5 text-xs text-white">
            <span>Inserisci la formazione iniziale del Set {setNumber}</span>
            <button
              type="button"
              onClick={onEditLineup}
              className="min-h-[36px] rounded-lg bg-orange-600 px-3 py-1.5 font-semibold text-white hover:bg-orange-700 whitespace-nowrap shrink-0"
            >
              Imposta numeri
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
