import React, {useState} from 'react';
import {Check, Copy, Download} from 'lucide-react';
import type {MatchData, SetNumber} from '../types/volley';
import {
  ERROR_CODES,
  ERROR_META,
  ROTATIONS,
  SET_NUMBERS,
  buildReportSummaryText,
  countErrorsByRotation,
  countErrorsBySet,
  exportReportCSV,
  getMatchSetsWon,
  getSetWinner,
} from '../utils/volleyLogic';
import {ActionCodeDisplay} from './ActionCodeDisplay';
import {shareOrDownloadFile} from '../utils/storage';

interface MatchReportProps {
  match: MatchData;
}

export const MatchReport: React.FC<MatchReportProps> = ({match}) => {
  const [rotSetFilter, setRotSetFilter] = useState<'all' | SetNumber>('all');
  const [copied, setCopied] = useState(false);

  const setsWon = getMatchSetsWon(match);
  const {bySet, totals: setTotals} = countErrorsBySet(match);
  const {byRot, totals: rotTotals} = countErrorsByRotation(match, rotSetFilter);

  const maxRotErrors = Math.max(
    1,
    ...ROTATIONS.map((r) => byRot[r].total)
  );

  const handleDownloadCSV = () => {
    const csv = exportReportCSV(match);
    const safeOpponent = match.opponentName.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
    void shareOrDownloadFile(
      `volleyscout-${match.dateISO.slice(0, 10)}-${safeOpponent || 'partita'}.csv`,
      csv,
      'text/csv',
      `Report ${match.teamName} vs ${match.opponentName}`
    );
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildReportSummaryText(match));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  return (
    <div className="space-y-6">
      {/* Match Summary Header Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {new Date(match.dateISO).toLocaleDateString('it-IT', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
              <span aria-hidden="true"> · </span>
              <span>Report generale errori</span>
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
              {match.teamName} vs {match.opponentName}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Copiato</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copia testo</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadCSV}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Esporta CSV</span>
            </button>
          </div>
        </div>

        {/* Score & Totals Overview */}
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4">
          <div>
            <p className="text-xs text-slate-500">Set vinti</p>
            <p className="font-display mt-0.5 text-3xl font-extrabold text-slate-900 tabular-nums">
              {setsWon.us} - {setsWon.them}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Errori totali</p>
            <p className="font-display mt-0.5 text-3xl font-extrabold text-rose-700 tabular-nums">
              {setTotals.total}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Punti fatti (P+)</p>
            <p className="font-display mt-0.5 text-3xl font-extrabold text-emerald-700 tabular-nums">
              {setTotals.pPlus}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Punti subiti (P-)</p>
            <p className="font-display mt-0.5 text-3xl font-extrabold text-slate-700 tabular-nums">
              {setTotals.pMinus}
            </p>
          </div>
        </div>

        {/* Set-by-set score strip */}
        <div className="mt-4 grid grid-cols-5 gap-1.5 border-t border-slate-100 pt-3">
          {SET_NUMBERS.map((n) => {
            const s = match.sets[n];
            const winner = getSetWinner(s);
            return (
              <div
                key={n}
                className={`rounded-xl border px-2 py-2 text-center ${
                  winner === 'us'
                    ? 'border-emerald-200 bg-emerald-50/70'
                    : winner === 'them'
                      ? 'border-rose-200 bg-rose-50/70'
                      : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="text-[11px] font-semibold text-slate-500">Set {n}</div>
                <div className="font-display mt-0.5 text-lg font-bold text-slate-900 tabular-nums">
                  {s.scoreUs}-{s.scoreThem}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 1: Errori divisi per Set */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900">
            Errori divisi per Set
          </h3>
          <span className="text-xs text-slate-500 tabular-nums">
            Totale: {setTotals.total}
          </span>
        </div>

        <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
          <table className="w-full min-w-[460px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2.5 pr-3">Fondamentale</th>
                {SET_NUMBERS.map((n) => (
                  <th key={n} className="px-2 py-2.5 text-right tabular-nums">
                    S{n}
                  </th>
                ))}
                <th className="py-2.5 pl-3 text-right text-slate-900 tabular-nums">Tot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ERROR_CODES.map((code) => (
                <tr key={code} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3">
                    <span className="inline-block w-11 text-slate-900">
                      <ActionCodeDisplay code={code} size="sm" />
                    </span>
                    <span className="text-xs text-slate-600">
                      {ERROR_META[code].label}
                    </span>
                  </td>
                  {SET_NUMBERS.map((n) => (
                    <td
                      key={n}
                      className={`px-2 py-2.5 text-right tabular-nums ${
                        bySet[n][code] > 0 ? 'font-semibold text-slate-900' : 'text-slate-300'
                      }`}
                    >
                      {bySet[n][code]}
                    </td>
                  ))}
                  <td className="py-2.5 pl-3 text-right font-bold text-slate-900 tabular-nums">
                    {setTotals[code]}
                  </td>
                </tr>
              ))}
              <tr className="border-t-2 border-slate-200 bg-slate-50/80 font-bold text-slate-900">
                <td className="py-2.5 pr-3 text-xs uppercase tracking-wide">
                  Totale errori
                </td>
                {SET_NUMBERS.map((n) => (
                  <td key={n} className="px-2 py-2.5 text-right tabular-nums">
                    {bySet[n].total}
                  </td>
                ))}
                <td className="py-2.5 pl-3 text-right text-rose-700 tabular-nums">
                  {setTotals.total}
                </td>
              </tr>
              <tr className="text-xs text-slate-600">
                <td className="py-2 pr-3 font-medium">P+ (Punti nostri)</td>
                {SET_NUMBERS.map((n) => (
                  <td key={n} className="px-2 py-2 text-right font-semibold text-emerald-700 tabular-nums">
                    {bySet[n].pPlus}
                  </td>
                ))}
                <td className="py-2 pl-3 text-right font-bold text-emerald-700 tabular-nums">
                  {setTotals.pPlus}
                </td>
              </tr>
              <tr className="text-xs text-slate-600">
                <td className="py-2 pr-3 font-medium">P- (Punti avv. diretti)</td>
                {SET_NUMBERS.map((n) => (
                  <td key={n} className="px-2 py-2 text-right tabular-nums">
                    {bySet[n].pMinus}
                  </td>
                ))}
                <td className="py-2 pl-3 text-right font-bold text-slate-800 tabular-nums">
                  {setTotals.pMinus}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 2: Errori divisi per Rotazione */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Errori divisi per Rotazione
            </h3>
            <p className="text-xs text-slate-500">
              Distribuzione degli errori tra P1 e P6
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1"
            role="tablist"
            aria-label="Filtra errori per set"
          >
            <button
              type="button"
              onClick={() => setRotSetFilter('all')}
              className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                rotSetFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tutti
            </button>
            {SET_NUMBERS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRotSetFilter(n)}
                className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  rotSetFilter === n
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                S{n}
              </button>
            ))}
          </div>
        </div>

        {/* Visual Rotation Distribution Strip */}
        <div className="mt-4 grid grid-cols-6 gap-2">
          {ROTATIONS.map((rot) => {
            const count = byRot[rot].total;
            const pct = Math.round((count / maxRotErrors) * 100);
            const isPeak = count > 0 && count === Math.max(...ROTATIONS.map((r) => byRot[r].total));
            return (
              <div
                key={rot}
                className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50/70 p-2"
              >
                <span className="text-xs font-bold text-slate-700">{rot}</span>
                <div className="mt-2 flex h-14 w-3 items-end overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`w-full rounded-full transition-all ${
                      isPeak ? 'bg-rose-600' : 'bg-slate-800'
                    }`}
                    style={{height: `${count === 0 ? 0 : Math.max(12, pct)}%`}}
                  />
                </div>
                <span
                  className={`font-display mt-1.5 text-lg font-extrabold tabular-nums ${
                    isPeak ? 'text-rose-700' : 'text-slate-900'
                  }`}
                >
                  {count}
                </span>
              </div>
            );
          })}
        </div>

        {/* Matrix by Rotation */}
        <div className="mt-4 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
          <table className="w-full min-w-[480px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2.5 pr-3">Fondamentale</th>
                {ROTATIONS.map((rot) => (
                  <th key={rot} className="px-2 py-2.5 text-right tabular-nums">
                    {rot}
                  </th>
                ))}
                <th className="py-2.5 pl-3 text-right text-slate-900 tabular-nums">Tot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ERROR_CODES.map((code) => (
                <tr key={code} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3">
                    <span className="inline-block w-11 text-slate-900">
                      <ActionCodeDisplay code={code} size="sm" />
                    </span>
                    <span className="text-xs text-slate-600">
                      {ERROR_META[code].shortLabel}
                    </span>
                  </td>
                  {ROTATIONS.map((rot) => (
                    <td
                      key={rot}
                      className={`px-2 py-2.5 text-right tabular-nums ${
                        byRot[rot][code] > 0 ? 'font-semibold text-slate-900' : 'text-slate-300'
                      }`}
                    >
                      {byRot[rot][code]}
                    </td>
                  ))}
                  <td className="py-2.5 pl-3 text-right font-bold text-slate-900 tabular-nums">
                    {rotTotals[code]}
                  </td>
                </tr>
              ))}
              <tr className="border-t-2 border-slate-200 bg-slate-50/80 font-bold text-slate-900">
                <td className="py-2.5 pr-3 text-xs uppercase tracking-wide">
                  Totale errori
                </td>
                {ROTATIONS.map((rot) => (
                  <td key={rot} className="px-2 py-2.5 text-right tabular-nums">
                    {byRot[rot].total}
                  </td>
                ))}
                <td className="py-2.5 pl-3 text-right text-rose-700 tabular-nums">
                  {rotTotals.total}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
