import React, {useEffect, useRef, useState} from 'react';
import {CheckCircle2, Download, HardDrive, Plus, Share2, Smartphone, Trash2, Upload} from 'lucide-react';
import type {MatchData, TeamSide} from '../types/volley';
import {SET_NUMBERS, getMatchSetsWon} from '../utils/volleyLogic';
import {
  STORAGE_LIMIT_BYTES,
  backupFileName,
  buildBackupJSON,
  canShareFiles,
  downloadFile,
  getStorageUsageBytes,
  isStoragePersisted,
  parseBackupJSON,
  shareOrDownloadFile,
} from '../utils/storage';

interface MatchesViewProps {
  currentMatch: MatchData;
  archive: MatchData[];
  onUpdateMatchSettings: (patch: {
    teamName?: string;
    opponentName?: string;
    dMinusMinusScoresOpponent?: boolean;
    showEndSetButton?: boolean;
    set1FirstServe?: TeamSide;
    set5FirstServe?: TeamSide;
  }) => void;
  onStartNewMatch: () => void;
  onLoadMatch: (matchId: string) => void;
  onDeleteArchivedMatch: (matchId: string) => void;
  onImportMatches: (
    matches: MatchData[]
  ) => {added: number; updated: number; skipped: number} | null;
}

function hasActivity(m: MatchData): boolean {
  return SET_NUMBERS.some((n) => m.sets[n].events.length > 0 || m.sets[n].configured);
}

export const MatchesView: React.FC<MatchesViewProps> = ({
  currentMatch,
  archive,
  onUpdateMatchSettings,
  onStartNewMatch,
  onLoadMatch,
  onDeleteArchivedMatch,
  onImportMatches,
}) => {
  const [confirmNew, setConfirmNew] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [backupMessage, setBackupMessage] = useState<{tone: 'ok' | 'error'; text: string} | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const shareSupported = canShareFiles();

  useEffect(() => {
    void isStoragePersisted().then(setPersisted);
  }, []);

  const usageBytes = getStorageUsageBytes();
  const usagePct = Math.min(100, Math.round((usageBytes / STORAGE_LIMIT_BYTES) * 100));

  const backupMatches = hasActivity(currentMatch) ? [currentMatch, ...archive] : archive;

  const handleExportBackup = async (mode: 'share' | 'download') => {
    if (backupMatches.length === 0) {
      setBackupMessage({tone: 'error', text: 'Non ci sono ancora partite da esportare.'});
      return;
    }
    const json = buildBackupJSON(backupMatches);
    const name = backupFileName();
    if (mode === 'share') {
      const result = await shareOrDownloadFile(name, json, 'application/json', 'Backup VolleyScout');
      if (result === 'cancelled') return;
    } else {
      downloadFile(name, json, 'application/json');
    }
    setBackupMessage({
      tone: 'ok',
      text: `Backup creato: ${backupMatches.length} ${backupMatches.length === 1 ? 'partita' : 'partite'}.`,
    });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const matches = parseBackupJSON(await file.text());
      const result = onImportMatches(matches);
      if (!result) {
        setBackupMessage({tone: 'error', text: 'Memoria piena: importazione non salvata.'});
        return;
      }
      const parts = [`${result.added} nuove`, `${result.updated} aggiornate`];
      if (result.skipped > 0) parts.push(`${result.skipped} ignorata perché è la partita aperta ora`);
      setBackupMessage({tone: 'ok', text: `Importazione completata: ${parts.join(', ')}.`});
    } catch (err) {
      setBackupMessage({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Importazione non riuscita.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Current Match Settings */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Impostazioni partita</h2>
            <p className="text-xs text-slate-500">
              Tutti i dati restano salvati in locale sul dispositivo anche offline.
            </p>
          </div>
          {!confirmNew ? (
            <button
              type="button"
              onClick={() => setConfirmNew(true)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Nuova partita</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onStartNewMatch();
                  setConfirmNew(false);
                }}
                className="min-h-[40px] rounded-xl bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-700"
              >
                Conferma nuova
              </button>
              <button
                type="button"
                onClick={() => setConfirmNew(false)}
                className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Annulla
              </button>
            </div>
          )}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="team-name-input" className="block text-xs font-semibold text-slate-600">
              Nome nostra squadra
            </label>
            <input
              id="team-name-input"
              type="text"
              value={currentMatch.teamName}
              onChange={(e) => onUpdateMatchSettings({teamName: e.target.value})}
              placeholder="Noi"
              className="mt-1 w-full min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="opponent-name-input" className="block text-xs font-semibold text-slate-600">
              Nome squadra avversaria
            </label>
            <input
              id="opponent-name-input"
              type="text"
              value={currentMatch.opponentName}
              onChange={(e) => onUpdateMatchSettings({opponentName: e.target.value})}
              placeholder="Avversari"
              className="mt-1 w-full min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-700">
              1ª Battuta Set 1 (Set 2/3/4 alternati)
            </p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateMatchSettings({set1FirstServe: 'us'})}
                className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                  currentMatch.set1FirstServe === 'us'
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {currentMatch.teamName}
              </button>
              <button
                type="button"
                onClick={() => onUpdateMatchSettings({set1FirstServe: 'them'})}
                className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                  currentMatch.set1FirstServe === 'them'
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {currentMatch.opponentName}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-700">
              Sorteggio battuta 5° Set
            </p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateMatchSettings({set5FirstServe: 'us'})}
                className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                  currentMatch.set5FirstServe === 'us'
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {currentMatch.teamName}
              </button>
              <button
                type="button"
                onClick={() => onUpdateMatchSettings({set5FirstServe: 'them'})}
                className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                  currentMatch.set5FirstServe === 'them'
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {currentMatch.opponentName}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              D-- assegna punto avversario (+1 Avv)
            </p>
            <p className="text-xs text-slate-500">
              Attiva se vuoi che Difesa sbagliata (D--) incrementi automaticamente il punteggio avversario.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={currentMatch.dMinusMinusScoresOpponent}
            onClick={() =>
              onUpdateMatchSettings({
                dMinusMinusScoresOpponent: !currentMatch.dMinusMinusScoresOpponent,
              })
            }
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
              currentMatch.dMinusMinusScoresOpponent ? 'bg-orange-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                currentMatch.dMinusMinusScoresOpponent ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Pulsante chiusura manuale set
            </p>
            <p className="text-xs text-slate-500">
              Il set si chiude da solo a 25 (15 al 5°). Attiva questo tasto solo se avete perso il conto e serve chiudere il set a mano.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={currentMatch.showEndSetButton}
            onClick={() =>
              onUpdateMatchSettings({
                showEndSetButton: !currentMatch.showEndSetButton,
              })
            }
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
              currentMatch.showEndSetButton ? 'bg-orange-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                currentMatch.showEndSetButton ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Saved Archive */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <h3 className="text-base font-bold text-slate-900">
          Partite salvate offline{archive.length > 0 ? ` (${archive.length})` : ''}
        </h3>
        {archive.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            Nessuna partita in archivio. Quando inizi una nuova partita, quella precedente con dati viene archiviata qui automaticamente.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-slate-100">
            {archive.map((item) => {
              const setsWon = getMatchSetsWon(item);
              const setScores = SET_NUMBERS.filter(
                (n) => item.sets[n].scoreUs > 0 || item.sets[n].scoreThem > 0 || item.sets[n].events.length > 0
              )
                .map((n) => `${item.sets[n].scoreUs}-${item.sets[n].scoreThem}`)
                .join(' · ');

              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {item.teamName} vs {item.opponentName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                      {new Date(item.dateISO).toLocaleDateString('it-IT')}
                      <span aria-hidden="true"> · </span>
                      Set {setsWon.us}-{setsWon.them}
                      {setScores ? ` (${setScores})` : ''}
                    </p>
                  </div>

                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-rose-700">Eliminare?</span>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteArchivedMatch(item.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[38px] rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                      >
                        Elimina
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onLoadMatch(item.id)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Apri</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={`Elimina partita ${item.teamName} vs ${item.opponentName}`}
                        className="flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Backup */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-800">
            <HardDrive className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold text-slate-900">Backup dati</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              I dati sono solo su questo telefono. A fine partita invia il backup (WhatsApp, email, Drive):
              contiene tutte le partite, evento per evento, e si reimporta su qualsiasi dispositivo.
            </p>

            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {shareSupported && (
                <button
                  type="button"
                  onClick={() => void handleExportBackup('share')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  Invia backup
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleExportBackup('download')}
                className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold ${
                  shareSupported
                    ? 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Scarica backup
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Importa backup
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => void handleImportFile(e)}
              />
            </div>

            {backupMessage && (
              <p
                role="status"
                className={`mt-2 text-xs font-semibold ${
                  backupMessage.tone === 'ok' ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {backupMessage.text}
              </p>
            )}

            <div className="mt-4">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Memoria usata</span>
                <span className="tabular-nums">
                  {(usageBytes / 1024).toFixed(0)} KB · {usagePct}%
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full ${usagePct > 80 ? 'bg-rose-600' : 'bg-slate-700'}`}
                  style={{width: `${Math.max(2, usagePct)}%`}}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">
                {persisted === true
                  ? 'Archiviazione protetta: Android non cancellerà i dati per liberare spazio.'
                  : persisted === false
                    ? 'Archiviazione non protetta: installa l\'app sulla schermata Home per proteggerla, e fai backup regolari.'
                    : 'Fai backup regolari.'}
                {usagePct > 80 && ' Memoria quasi piena: esporta un backup ed elimina le partite vecchie.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Android Offline Install Guide */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-800">
            <Smartphone className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Installazione su Android e utilizzo offline
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Puoi installare VolleyScout sulla schermata Home usando il pulsante <strong>Installa App</strong> in alto oppure dal menu del browser Chrome (<strong>⋮ &gt; Aggiungi a schermata Home / Installa app</strong>). Una volta aperta, tutta la logica e i dati funzionano interamente senza connessione internet.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
