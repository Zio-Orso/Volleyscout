import React, {useEffect, useState} from 'react';
import {Copy, RotateCcw, X} from 'lucide-react';
import type {CourtZone, Lineup, SetNumber, TeamSide} from '../types/volley';
import {
  BACK_ROW_ZONES,
  FRONT_ROW_ZONES,
  applySetterZoneToLineup,
  cloneLineup,
  createEmptyLineup,
  getActiveRotation,
  getRoleLabel,
  getSetterZone,
  normalizeLineup,
} from '../utils/volleyLogic';

interface LineupSetupModalProps {
  isOpen: boolean;
  setNumber: SetNumber;
  teamName: string;
  opponentName: string;
  firstServe: TeamSide;
  canEditFirstServe: boolean;
  onChangeFirstServe: (side: TeamSide) => void;
  initialLineup: Lineup;
  previousSetLineup: Lineup | null;
  onClose: () => void;
  onSave: (lineup: Lineup) => void;
}

export const LineupSetupModal: React.FC<LineupSetupModalProps> = ({
  isOpen,
  setNumber,
  teamName,
  opponentName,
  firstServe,
  canEditFirstServe,
  onChangeFirstServe,
  initialLineup,
  previousSetLineup,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<Lineup>(() => normalizeLineup(initialLineup));

  useEffect(() => {
    if (isOpen) {
      setDraft(normalizeLineup(initialLineup));
    }
  }, [isOpen, initialLineup]);

  if (!isOpen) return null;

  const setterZone = getSetterZone(draft);
  const activeRotation = getActiveRotation(draft);

  const handleNumberChange = (zone: CourtZone, value: string) => {
    const cleaned = value.replace(/\D/g, '').slice(0, 3);
    setDraft((prev) => ({
      ...prev,
      [zone]: {...prev[zone], number: cleaned},
    }));
  };

  const handleSelectSetter = (zone: CourtZone) => {
    setDraft((prev) => applySetterZoneToLineup(prev, zone));
  };

  const handleCopyPrevious = () => {
    if (!previousSetLineup) return;
    setDraft(normalizeLineup(cloneLineup(previousSetLineup)));
  };

  const handleReset = () => {
    setDraft(createEmptyLineup());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
  };

  const renderZoneInput = (zone: CourtZone) => {
    const slot = draft[zone];
    const label = getRoleLabel(draft, zone);
    const isP = label === 'P';
    const isO = label === 'O';
    const isC = slot.role === 'C';

    return (
      <div
        key={zone}
        className={`flex flex-col rounded-xl border p-2 transition-colors ${
          isP
            ? 'border-slate-900 bg-slate-900 text-white'
            : isO
              ? 'border-indigo-300 bg-indigo-50 text-slate-900'
              : isC
                ? 'border-teal-600 bg-teal-50 text-slate-900'
                : 'border-slate-200 bg-white text-slate-900'
        }`}
      >
        <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold">
          <span className={isP ? 'text-slate-300' : 'text-slate-500'}>Z{zone}</span>
          <span
            className={`inline-flex h-5 min-w-[24px] items-center justify-center rounded px-1 text-[11px] font-extrabold ${
              isP
                ? 'bg-orange-500 text-white'
                : isO
                  ? 'bg-indigo-700 text-white'
                  : isC
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-200 text-slate-700'
            }`}
          >
            {label}
          </span>
        </div>

        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={3}
          value={slot.number}
          onChange={(e) => handleNumberChange(zone, e.target.value)}
          placeholder="N°"
          aria-label={`Numero maglia Zona ${zone} (${label})`}
          className={`font-display w-full rounded-lg border px-2 py-1.5 text-center text-2xl font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500 ${
            isP
              ? 'border-slate-700 bg-slate-800 text-white placeholder:text-slate-500'
              : 'border-slate-200 bg-white text-slate-900 placeholder:text-slate-400'
          }`}
        />

        <button
          type="button"
          onClick={() => handleSelectSetter(zone)}
          aria-pressed={isP}
          title="Il palleggiatore è qui: gli altri ruoli si assegnano da soli"
          className={`mt-1.5 min-h-[36px] rounded-md text-xs font-bold transition-colors ${
            isP ? 'bg-orange-500 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          {isP ? 'Palleggiatore' : 'P qui'}
        </button>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lineup-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-slate-50 p-4 shadow-2xl sm:rounded-2xl sm:p-6"
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="lineup-modal-title" className="text-lg font-bold text-slate-900">
              Formazione iniziale · Set {setNumber}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Tocca <strong className="text-slate-900">P qui</strong> nella zona del palleggiatore: opposto, schiacciatori e centrali si assegnano da soli. Poi inserisci i numeri di maglia.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200"
            aria-label="Chiudi"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Live Status Summary */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs">
          <div>
            <span className="text-slate-500">Rotazione iniziale: </span>
            <strong className="font-bold text-orange-600">{activeRotation}</strong>
          </div>
          <div className="text-slate-600 tabular-nums">
            <span className="font-bold text-slate-900">P</span> ·{' '}
            <span className="font-bold text-slate-700">S1 S2</span> ·{' '}
            <span className="font-bold text-teal-800">C1 C2</span> ·{' '}
            <span className="font-bold text-indigo-700">O</span>
          </div>
        </div>

        {/* First Serve Flag (Set 1 & Set 5 selectable, Sets 2/3/4 alternating) */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs">
          <span className="font-semibold text-slate-700">
            {setNumber === 5
              ? 'Sorteggio 1ª battuta (5° set)'
              : setNumber === 1
                ? '1ª battuta (Set 1)'
                : `1ª battuta Set ${setNumber} (alternanza)`}
          </span>
          {canEditFirstServe ? (
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => onChangeFirstServe('us')}
                className={`min-h-[30px] rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  firstServe === 'us'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {teamName}
              </button>
              <button
                type="button"
                onClick={() => onChangeFirstServe('them')}
                className={`min-h-[30px] rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  firstServe === 'them'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opponentName}
              </button>
            </div>
          ) : (
            <span className="font-bold text-slate-900">
              {firstServe === 'us' ? teamName : opponentName}
            </span>
          )}
        </div>

        {/* Quick utilities */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {previousSetLineup && (
            <button
              type="button"
              onClick={handleCopyPrevious}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copia da Set {setNumber - 1}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Azzera</span>
          </button>
        </div>

        {/* Court Grid */}
        <div className="mt-3 rounded-2xl border border-slate-200 bg-[#f3e3d3] p-2.5 sm:p-3">
          <div className="mb-2 rounded bg-slate-900 py-1 text-center text-[10px] font-bold tracking-[0.2em] text-white uppercase">
            Rete
          </div>
          <div className="grid grid-cols-3 gap-2">
            {FRONT_ROW_ZONES.map((z) => renderZoneInput(z))}
          </div>
          <div className="my-2 border-t-2 border-dashed border-white" />
          <div className="grid grid-cols-3 gap-2">
            {BACK_ROW_ZONES.map((z) => renderZoneInput(z))}
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Annulla
          </button>
          <button
            type="submit"
            disabled={!setterZone}
            className="min-h-[46px] flex-[2] rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Salva formazione Set {setNumber}
          </button>
        </div>
      </form>
    </div>
  );
};
