import React, {useEffect, useState} from 'react';
import {X} from 'lucide-react';
import type {CourtZone, PlayerSlot} from '../types/volley';

interface QuickSlotEditModalProps {
  zone: CourtZone | null;
  slot: PlayerSlot | null;
  roleLabel: string | null;
  onClose: () => void;
  onSave: (zone: CourtZone, updated: PlayerSlot) => void;
}

export const QuickSlotEditModal: React.FC<QuickSlotEditModalProps> = ({
  zone,
  slot,
  roleLabel,
  onClose,
  onSave,
}) => {
  const [number, setNumber] = useState('');

  useEffect(() => {
    if (zone && slot) {
      setNumber(slot.number);
    }
  }, [zone, slot]);

  if (!zone || !slot) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(zone, {...slot, number});
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-slot-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-2xl"
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />

        <div className="flex items-center justify-between">
          <h3 id="quick-slot-title" className="text-base font-bold text-slate-900">
            Cambio in Z{zone} · {roleLabel}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Chiudi"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4">
          <label htmlFor="quick-jersey-input" className="block text-xs font-semibold text-slate-600">
            Numero di maglia
          </label>
          <input
            id="quick-jersey-input"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={3}
            autoFocus
            value={number}
            onChange={(e) => setNumber(e.target.value.replace(/\D/g, '').slice(0, 3))}
            placeholder="Es. 12"
            className="font-display mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-center text-3xl font-bold text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none"
          />
        </div>

        <p className="mt-3 text-xs text-slate-500">
          Il ruolo resta {roleLabel}: dipende dalla posizione del palleggiatore. Per spostarlo usa la
          formazione iniziale o "Correggi rot.".
        </p>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] flex-1 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Annulla
          </button>
          <button
            type="submit"
            className="min-h-[46px] flex-[2] rounded-xl bg-slate-900 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Conferma
          </button>
        </div>
      </form>
    </div>
  );
};
