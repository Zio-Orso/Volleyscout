import React, {useEffect, useState} from 'react';
import {RotateCw, Undo2} from 'lucide-react';
import type {ActionCode, ErrorCode, RotationCode, ScoutEvent, TeamSide} from '../types/volley';
import {formatActionLabel} from '../utils/volleyLogic';
import {ActionCodeDisplay} from './ActionCodeDisplay';

interface ScoutKeypadProps {
  locked: boolean;
  activeRotation: RotationCode;
  nextRotation: RotationCode;
  serving: TeamSide;
  dMinusMinusScoresOpponent: boolean;
  lastEvent: ScoutEvent | null;
  recentEvents: ScoutEvent[];
  onAction: (code: ActionCode) => void;
  onUndo: () => void;
}

type Tone = 'point' | 'error';

interface ErrorButtonDef {
  code: ErrorCode;
  label: string;
  tone: Tone;
  /** Quando il pulsante non ha senso con la battuta attuale. */
  disabledWhen?: TeamSide;
  disabledHint?: string;
}

const TONE_CLASSES: Record<Tone, {box: string; label: string; sub: string}> = {
  point: {
    box: 'border-rose-200 bg-rose-50 text-rose-950 hover:bg-rose-100',
    label: 'text-rose-800',
    sub: 'text-rose-600',
  },
  error: {
    box: 'border-amber-200 bg-amber-50 text-amber-950 hover:bg-amber-100',
    label: 'text-amber-800',
    sub: 'text-amber-700',
  },
};

export const ScoutKeypad: React.FC<ScoutKeypadProps> = ({
  locked,
  activeRotation,
  nextRotation,
  serving,
  dMinusMinusScoresOpponent,
  lastEvent,
  recentEvents,
  onAction,
  onUndo,
}) => {
  // La rotazione manuale serve solo per correggere: richiede un secondo tocco entro 3 secondi.
  const [rotArmed, setRotArmed] = useState(false);
  useEffect(() => {
    if (!rotArmed) return;
    const t = window.setTimeout(() => setRotArmed(false), 3000);
    return () => window.clearTimeout(t);
  }, [rotArmed]);

  const handleRotClick = () => {
    if (rotArmed) {
      onAction('ROT');
      setRotArmed(false);
    } else {
      setRotArmed(true);
    }
  };

  const errorButtons: ErrorButtonDef[] = [
    {code: 'B-', label: 'Battuta', tone: 'point', disabledWhen: 'them', disabledHint: 'Battono loro'},
    {code: 'R-', label: 'Ricez. -', tone: 'error', disabledWhen: 'us', disabledHint: 'Battiamo noi'},
    {code: 'R--', label: 'Ricez. --', tone: 'point', disabledWhen: 'us', disabledHint: 'Battiamo noi'},
    {code: 'D--', label: 'Difesa', tone: dMinusMinusScoresOpponent ? 'point' : 'error'},
    {code: 'A-', label: 'Attacco -', tone: 'error'},
    {code: 'A--', label: 'Attacco --', tone: 'point'},
    {code: 'M--', label: 'Muro --', tone: 'point'},
  ];

  return (
    <section aria-label="Pulsantiera scout" className="space-y-1.5 roomy:space-y-2.5">
      {/* Ultime azioni + rotazione manuale (solo correzione) */}
      <div className="flex min-h-[30px] items-center justify-between gap-2 px-1 text-xs text-slate-500">
        <span className="min-w-0 truncate">
          {recentEvents.length === 0 ? (
            `Nessun evento in ${activeRotation}`
          ) : (
            <>
              <span className="font-medium text-slate-700">Ultimi: </span>
              {recentEvents
                .slice(-4)
                .reverse()
                .map((ev, idx) => (
                  <React.Fragment key={ev.id}>
                    {idx > 0 && <span className="mx-1.5 text-slate-300">·</span>}
                    <span className="font-semibold text-slate-800">{ev.code}</span>
                    <span className="text-slate-400"> ({ev.rotation})</span>
                  </React.Fragment>
                ))}
            </>
          )}
        </span>
        <button
          type="button"
          onClick={handleRotClick}
          disabled={locked}
          title="Rotazione manuale: solo per correggere. Il cambio palla ruota già da solo."
          className={`inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition-colors disabled:opacity-40 ${
            rotArmed
              ? 'border-orange-600 bg-orange-600 text-white'
              : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          {rotArmed ? `Conferma → ${nextRotation}` : 'Correggi rot.'}
        </button>
      </div>

      {/* Errori + Annulla */}
      <div className="grid grid-cols-4 gap-1.5 roomy:gap-2">
        {errorButtons.map((btn) => {
          const wrongServe = btn.disabledWhen !== undefined && serving === btn.disabledWhen;
          const disabled = locked || wrongServe;
          const tone = TONE_CLASSES[btn.tone];
          return (
            <button
              key={btn.code}
              type="button"
              onClick={() => onAction(btn.code)}
              disabled={disabled}
              className={`flex min-h-[58px] flex-col items-center justify-center rounded-xl border px-1 py-1.5 short-landscape:min-h-[52px] roomy:min-h-[64px] shadow-2xs transition-transform active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-35 disabled:active:scale-100 ${tone.box}`}
            >
              <ActionCodeDisplay code={btn.code} size="lg" />
              <span className={`mt-1 text-[10px] font-semibold leading-tight whitespace-nowrap ${tone.label}`}>
                {btn.label}
              </span>
              <span className={`text-[9px] font-medium short-landscape:hidden ${tone.sub}`}>
                {wrongServe ? btn.disabledHint : btn.tone === 'point' ? '+1 Avv' : 'Errore'}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onUndo}
          disabled={!lastEvent}
          title={lastEvent ? `Annulla: ${formatActionLabel(lastEvent.code)}` : 'Nessuna operazione da annullare'}
          className="flex min-h-[58px] flex-col items-center justify-center rounded-xl border border-slate-300 bg-slate-100 px-1 py-1.5 short-landscape:min-h-[52px] roomy:min-h-[64px] text-slate-800 transition-transform active:scale-[0.96] hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Undo2 className="h-5 w-5" aria-hidden="true" />
          <span className="mt-1 text-[10px] font-bold leading-tight">Annulla</span>
          <span className="max-w-full truncate text-[9px] font-medium text-slate-500">
            {lastEvent ? lastEvent.code : '—'}
          </span>
        </button>
      </div>

      {/* Punti: i pulsanti più usati, quindi i più grandi */}
      <div className="grid grid-cols-2 gap-1.5 roomy:gap-2">
        <button
          type="button"
          onClick={() => onAction('P+')}
          disabled={locked}
          className="flex min-h-[60px] items-center justify-center gap-2.5 rounded-xl short-landscape:min-h-[52px] roomy:min-h-[64px] border border-emerald-700 bg-emerald-700 px-2.5 py-2 text-white shadow-xs transition-transform active:scale-[0.97] hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ActionCodeDisplay code="P+" size="lg" />
          <div className="flex flex-col items-start text-left">
            <span className="text-sm font-bold leading-tight whitespace-nowrap">Punto Noi</span>
            <span className="text-[11px] font-medium leading-tight text-emerald-100 whitespace-nowrap short-landscape:hidden">
              {serving === 'them' ? `Cambio palla → ${nextRotation}` : 'Restiamo in battuta'}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onAction('P-')}
          disabled={locked}
          className="flex min-h-[60px] items-center justify-center gap-2.5 rounded-xl short-landscape:min-h-[52px] roomy:min-h-[64px] border border-slate-300 bg-white px-2.5 py-2 text-slate-900 shadow-2xs transition-transform active:scale-[0.97] hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span className="text-rose-700">
            <ActionCodeDisplay code="P-" size="lg" />
          </span>
          <div className="flex flex-col items-start text-left">
            <span className="text-sm font-bold leading-tight text-slate-800 whitespace-nowrap">Punto Avv.</span>
            <span className="text-[11px] font-medium leading-tight text-slate-500 whitespace-nowrap short-landscape:hidden">
              {serving === 'us' ? 'Perdiamo la battuta' : 'Battono ancora loro'}
            </span>
          </div>
        </button>
      </div>
    </section>
  );
};
