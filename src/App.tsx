import {useEffect, useState} from 'react';
import {AlertTriangle, ArrowRight, BarChart3, ClipboardList, Flag, FolderOpen, Undo2} from 'lucide-react';
import {HalfCourt} from './components/HalfCourt';
import {LineupSetupModal} from './components/LineupSetupModal';
import {MatchReport} from './components/MatchReport';
import {MatchesView} from './components/MatchesView';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PWAInstallButton} from './components/PWAInstallButton';
import {QuickSlotEditModal} from './components/QuickSlotEditModal';
import {ScoutKeypad} from './components/ScoutKeypad';
import type {
  ActionCode,
  CourtZone,
  Lineup,
  MatchData,
  PlayerSlot,
  SetNumber,
  TeamSide,
} from './types/volley';
import {
  ERROR_CODES,
  SET_NUMBERS,
  applyScoutAction,
  cloneLineup,
  countErrorsBySet,
  createNewMatch,
  getActiveRotation,
  getMatchSetsWon,
  getNextRotationPreview,
  getRoleLabel,
  getSetFirstServe,
  getSetWinner,
  normalizeMatchData,
  undoLastAction,
  updateMatchFirstServe,
} from './utils/volleyLogic';
import {STORAGE_ARCHIVE_KEY, STORAGE_CURRENT_KEY, saveJSON} from './utils/storage';

type AppTab = 'court' | 'report' | 'matches';

function loadInitialMatch(): MatchData {
  try {
    const raw = localStorage.getItem(STORAGE_CURRENT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MatchData;
      if (parsed && parsed.sets && parsed.sets[1] && parsed.sets[5]) {
        return normalizeMatchData(parsed);
      }
    }
  } catch {
    // ignore storage errors
  }
  return createNewMatch();
}

function loadArchive(): MatchData[] {
  try {
    const raw = localStorage.getItem(STORAGE_ARCHIVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MatchData[];
      if (Array.isArray(parsed)) return parsed.map(normalizeMatchData);
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function hasMatchActivity(match: MatchData): boolean {
  return SET_NUMBERS.some(
    (n) =>
      match.sets[n].events.length > 0 ||
      match.sets[n].scoreUs > 0 ||
      match.sets[n].scoreThem > 0 ||
      match.sets[n].configured
  );
}

export default function App() {
  const [match, setMatch] = useState<MatchData>(loadInitialMatch);
  const [archive, setArchive] = useState<MatchData[]>(loadArchive);
  const [activeTab, setActiveTab] = useState<AppTab>('court');
  const [lineupModalOpen, setLineupModalOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<CourtZone | null>(null);
  const [currentSaveFailed, setCurrentSaveFailed] = useState(false);
  const [archiveSaveFailed, setArchiveSaveFailed] = useState(false);
  const storageError = currentSaveFailed || archiveSaveFailed;

  // Ogni modifica viene salvata subito. Se il salvataggio fallisce (memoria piena) lo mostriamo
  // in modo evidente invece di ignorarlo: meglio saperlo durante la partita che dopo.
  useEffect(() => {
    setCurrentSaveFailed(!saveJSON(STORAGE_CURRENT_KEY, match));
  }, [match]);

  useEffect(() => {
    setArchiveSaveFailed(!saveJSON(STORAGE_ARCHIVE_KEY, archive));
  }, [archive]);

  const currentSet = match.sets[match.activeSet];
  const activeRotation = getActiveRotation(currentSet.currentLineup);
  const nextRotation = getNextRotationPreview(currentSet.currentLineup);
  const setsWon = getMatchSetsWon(match);
  const currentSetWinner = getSetWinner(currentSet);
  const {bySet} = countErrorsBySet(match);
  const currentSetErrors = bySet[match.activeSet];
  const lastEvent =
    currentSet.events.length > 0
      ? currentSet.events[currentSet.events.length - 1]
      : null;

  const isSetClosed = currentSetWinner !== null;
  const isMatchOver = setsWon.us >= 3 || setsWon.them >= 3;
  const nextSetNumber =
    match.activeSet < 5 ? ((match.activeSet + 1) as SetNumber) : null;

  const previousSetLineup =
    match.activeSet > 1 && match.sets[(match.activeSet - 1) as SetNumber].configured
      ? match.sets[(match.activeSet - 1) as SetNumber].initialLineup
      : null;

  const handleSelectSet = (setNumber: SetNumber) => {
    setMatch((prev) => ({
      ...prev,
      activeSet: setNumber,
    }));
  };

  const handleGoToNextSet = () => {
    if (isMatchOver || !nextSetNumber) {
      setActiveTab('report');
      return;
    }
    setMatch((prev) => ({...prev, activeSet: nextSetNumber}));
    if (!match.sets[nextSetNumber].configured) {
      setLineupModalOpen(true);
    }
  };

  const handleScoutAction = (code: ActionCode) => {
    setMatch((prev) => {
      const targetSet = prev.sets[prev.activeSet];
      // Set già concluso: non accettiamo altri eventi (evita di scoutare il set successivo nel set sbagliato).
      if (getSetWinner(targetSet) !== null) return prev;
      const updatedSet = applyScoutAction(
        targetSet,
        code,
        prev.dMinusMinusScoresOpponent
      );
      return {
        ...prev,
        sets: {
          ...prev.sets,
          [prev.activeSet]: updatedSet,
        },
      };
    });
  };

  const handleUndo = () => {
    setMatch((prev) => {
      const targetSet = prev.sets[prev.activeSet];
      const updatedSet = undoLastAction(targetSet);
      return {
        ...prev,
        sets: {
          ...prev.sets,
          [prev.activeSet]: updatedSet,
        },
      };
    });
  };

  const handleSaveInitialLineup = (lineup: Lineup) => {
    setMatch((prev) => {
      const targetSet = prev.sets[prev.activeSet];
      return {
        ...prev,
        sets: {
          ...prev.sets,
          [prev.activeSet]: {
            ...targetSet,
            configured: true,
            initialLineup: cloneLineup(lineup),
            currentLineup: cloneLineup(lineup),
          },
        },
      };
    });
    setLineupModalOpen(false);
  };

  // Cambio giocatore: cambia solo il numero di maglia, il ruolo resta quello della zona.
  const handleSaveQuickZone = (zone: CourtZone, updated: PlayerSlot) => {
    setMatch((prev) => {
      const targetSet = prev.sets[prev.activeSet];
      const nextCurrent = cloneLineup(targetSet.currentLineup);
      nextCurrent[zone] = {...nextCurrent[zone], number: updated.number};
      return {
        ...prev,
        sets: {
          ...prev.sets,
          [prev.activeSet]: {
            ...targetSet,
            configured: true,
            currentLineup: nextCurrent,
          },
        },
      };
    });
    setEditingZone(null);
  };

  const handleUpdateMatchSettings = (patch: {
    teamName?: string;
    opponentName?: string;
    dMinusMinusScoresOpponent?: boolean;
    showEndSetButton?: boolean;
    set1FirstServe?: TeamSide;
    set5FirstServe?: TeamSide;
  }) => {
    setMatch((prev) => {
      const {set1FirstServe, set5FirstServe, ...rest} = patch;
      let next = {...prev, ...rest};
      if (set1FirstServe !== undefined || set5FirstServe !== undefined) {
        next = updateMatchFirstServe(next, {set1FirstServe, set5FirstServe});
      }
      return next;
    });
  };

  const handleChangeActiveSetFirstServe = (side: TeamSide) => {
    if (match.activeSet === 1) {
      handleUpdateMatchSettings({set1FirstServe: side});
    } else if (match.activeSet === 5) {
      handleUpdateMatchSettings({set5FirstServe: side});
    }
  };

  // Chiusura manuale: assegna il set a chi è avanti; poi compare il pannello "Vai al set successivo".
  const handleEndCurrentSet = () => {
    setMatch((prev) => {
      const current = prev.sets[prev.activeSet];
      const winner: TeamSide = current.scoreThem > current.scoreUs ? 'them' : 'us';
      return {
        ...prev,
        sets: {
          ...prev.sets,
          [prev.activeSet]: {
            ...current,
            forcedWinner: winner,
          },
        },
      };
    });
  };

  const handleReopenCurrentSet = () => {
    setMatch((prev) => ({
      ...prev,
      sets: {
        ...prev.sets,
        [prev.activeSet]: {
          ...prev.sets[prev.activeSet],
          forcedWinner: null,
        },
      },
    }));
  };

  /**
   * Salva subito il nuovo archivio e solo se il salvataggio riesce procede.
   * Così la partita corrente non viene mai sostituita se non è stata davvero archiviata.
   */
  const commitArchive = (nextArchive: MatchData[]): boolean => {
    if (!saveJSON(STORAGE_ARCHIVE_KEY, nextArchive)) {
      setArchiveSaveFailed(true);
      return false;
    }
    setArchive(nextArchive);
    return true;
  };

  const handleStartNewMatch = () => {
    if (hasMatchActivity(match)) {
      const nextArchive = [match, ...archive.filter((m) => m.id !== match.id)];
      if (!commitArchive(nextArchive)) return;
    }
    setMatch(createNewMatch(match.teamName, 'Avversari'));
    setActiveTab('court');
  };

  const handleLoadMatch = (matchId: string) => {
    const found = archive.find((m) => m.id === matchId);
    if (!found) return;
    const without = archive.filter((m) => m.id !== match.id && m.id !== found.id);
    const nextArchive = hasMatchActivity(match) && match.id !== found.id ? [match, ...without] : without;
    if (!commitArchive(nextArchive)) return;
    setMatch(found);
    setActiveTab('court');
  };

  /** Unisce le partite di un backup all'archivio. Le partite con lo stesso id vengono aggiornate. */
  const handleImportMatches = (
    imported: MatchData[]
  ): {added: number; updated: number; skipped: number} | null => {
    let added = 0;
    let updated = 0;
    let skipped = 0;
    const byId = new Map(archive.map((m) => [m.id, m]));
    for (const m of imported) {
      if (m.id === match.id) {
        skipped += 1; // è la partita aperta in questo momento: non la sovrascriviamo
        continue;
      }
      if (byId.has(m.id)) updated += 1;
      else added += 1;
      byId.set(m.id, m);
    }
    const nextArchive = Array.from(byId.values()).sort((a, b) =>
      b.dateISO.localeCompare(a.dateISO)
    );
    if (!commitArchive(nextArchive)) return null;
    return {added, updated, skipped};
  };

  const handleDeleteArchivedMatch = (matchId: string) => {
    setArchive((prev) => prev.filter((m) => m.id !== matchId));
  };

  return (
    <div className="min-h-screen bg-[#f4f6f8] pb-20 text-slate-900 lg:pb-8">
      {/* 3-Zone Top Bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8">
          <a
            href="#campo"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('court');
            }}
            className="font-display text-2xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            VolleyScout
          </a>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => setActiveTab('court')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'court'
                  ? 'border-b-2 border-orange-600 text-slate-900'
                  : 'hover:text-slate-900'
              }`}
            >
              Campo Scout
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('report')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'report'
                  ? 'border-b-2 border-orange-600 text-slate-900'
                  : 'hover:text-slate-900'
              }`}
            >
              Report Errori
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('matches')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'matches'
                  ? 'border-b-2 border-orange-600 text-slate-900'
                  : 'hover:text-slate-900'
              }`}
            >
              Partite e Impostazioni
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => setLineupModalOpen(true)}
              className="inline-flex min-h-[38px] items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Formazione S{match.activeSet}
            </button>
          </div>
        </div>
      </header>

      {storageError && (
        <div
          role="alert"
          className="border-b border-rose-300 bg-rose-50 px-4 py-2.5 text-xs text-rose-900"
        >
          <div className="mx-auto flex max-w-7xl items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
            <p>
              <strong>Memoria piena: le ultime modifiche NON sono salvate.</strong> Vai in{' '}
              <button
                type="button"
                onClick={() => setActiveTab('matches')}
                className="font-bold underline"
              >
                Partite
              </button>
              , esporta un backup ed elimina le partite vecchie.
            </p>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-3 pt-3 sm:px-6 sm:pt-5">
        {activeTab === 'court' && (
          <div className="space-y-3 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:space-y-0">
            {/* Left Column: Set Switcher, Scoreboard & Stylized Half-Court */}
            <div className="space-y-3 lg:col-span-6">
              {/* 5-Set Selector Strip */}
              <div
                className="grid grid-cols-5 gap-1.5 rounded-xl bg-slate-200/80 p-1"
                role="tablist"
                aria-label="Seleziona Set"
              >
                {SET_NUMBERS.map((n) => {
                  const s = match.sets[n];
                  const isActive = match.activeSet === n;
                  const winner = getSetWinner(s);
                  return (
                    <button
                      key={n}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSelectSet(n)}
                      className={`flex min-h-[42px] flex-col items-center justify-center rounded-lg px-1 py-1 text-center transition-colors ${
                        isActive
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'bg-transparent text-slate-700 hover:bg-white/60'
                      }`}
                    >
                      <span className="text-[11px] font-bold leading-none whitespace-nowrap">
                        Set {n}
                      </span>
                      <span
                        className={`mt-0.5 text-[10px] font-medium leading-none tabular-nums ${
                          isActive
                            ? 'text-orange-300'
                            : winner === 'us'
                              ? 'text-emerald-700 font-semibold'
                              : winner === 'them'
                                ? 'text-rose-700 font-semibold'
                                : 'text-slate-500'
                        }`}
                      >
                        {s.scoreUs}-{s.scoreThem}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Live Scoreboard & Active Rotation */}
              <section
                aria-label="Tabellone punteggio e rotazione"
                className="rounded-2xl border border-slate-200 bg-white px-3 py-3 shadow-xs sm:px-5 sm:py-4"
              >
                <div className="grid grid-cols-3 items-center gap-2">
                  {/* Us */}
                  <div className="min-w-0 text-left">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-xs font-semibold text-slate-600">
                        {match.teamName}
                      </p>
                      {currentSet.serving === 'us' && (
                        <span className="text-[10px] font-bold text-orange-600 uppercase whitespace-nowrap">
                          · Battuta
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-baseline gap-2">
                      <span className="font-display text-4xl font-extrabold leading-none text-slate-900 tabular-nums sm:text-5xl">
                        {currentSet.scoreUs}
                      </span>
                      <span className="text-xs font-semibold text-slate-400 tabular-nums">
                        Set: {setsWon.us}
                      </span>
                    </div>
                  </div>

                  {/* Active Rotation Centerpiece */}
                  <div className="flex flex-col items-center justify-center border-x border-slate-100 px-2 text-center">
                    <span className="text-[10px] font-semibold tracking-wide text-slate-500 uppercase">
                      Rotazione
                    </span>
                    <span className="font-display mt-0.5 text-3xl font-extrabold leading-none text-orange-600 tabular-nums sm:text-4xl">
                      {activeRotation}
                    </span>
                    <span className="mt-1 text-[10px] font-medium text-slate-500">
                      {currentSetWinner
                        ? currentSetWinner === 'us'
                          ? 'Set vinto'
                          : 'Set perso'
                        : `Set ${match.activeSet} di 5`}
                    </span>
                  </div>

                  {/* Opponent */}
                  <div className="min-w-0 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {currentSet.serving === 'them' && (
                        <span className="text-[10px] font-bold text-slate-700 uppercase whitespace-nowrap">
                          Battuta ·
                        </span>
                      )}
                      <p className="truncate text-xs font-semibold text-slate-600">
                        {match.opponentName}
                      </p>
                    </div>
                    <div className="mt-0.5 flex items-baseline justify-end gap-2">
                      <span className="text-xs font-semibold text-slate-400 tabular-nums">
                        Set: {setsWon.them}
                      </span>
                      <span className="font-display text-4xl font-extrabold leading-none text-slate-900 tabular-nums sm:text-5xl">
                        {currentSet.scoreThem}
                      </span>
                    </div>
                  </div>
                </div>

                {/* First Serve Bar (Set 1 flag, Sets 2-4 auto alternation, Set 5 coin toss) */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
                  <span className="text-slate-500">
                    {match.activeSet === 1
                      ? '1ª battuta Set 1'
                      : match.activeSet === 5
                        ? 'Sorteggio 5° set'
                        : `1ª battuta Set ${match.activeSet} (alternanza)`}
                  </span>

                  {match.activeSet === 1 || match.activeSet === 5 ? (
                    <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
                      <button
                        type="button"
                        onClick={() => handleChangeActiveSetFirstServe('us')}
                        className={`min-h-[28px] rounded-md px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                          getSetFirstServe(
                            match.activeSet,
                            match.set1FirstServe,
                            match.set5FirstServe
                          ) === 'us'
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {match.teamName}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleChangeActiveSetFirstServe('them')}
                        className={`min-h-[28px] rounded-md px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                          getSetFirstServe(
                            match.activeSet,
                            match.set1FirstServe,
                            match.set5FirstServe
                          ) === 'them'
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {match.opponentName}
                      </button>
                    </div>
                  ) : (
                    <span className="font-semibold text-slate-800">
                      {getSetFirstServe(
                        match.activeSet,
                        match.set1FirstServe,
                        match.set5FirstServe
                      ) === 'us'
                        ? match.teamName
                        : match.opponentName}
                    </span>
                  )}
                </div>
              </section>

              {/* Stylized Half-Court */}
              <HalfCourt
                setNumber={match.activeSet}
                lineup={currentSet.currentLineup}
                configured={currentSet.configured}
                serving={currentSet.serving}
                onEditLineup={() => setLineupModalOpen(true)}
                onEditZone={(zone) => setEditingZone(zone)}
              />
            </div>

            {/* Right Column: Thumb-Zone Scout Keypad & Set Error Counter */}
            <div className="space-y-3 lg:col-span-6 lg:sticky lg:top-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs sm:p-4">
                {isSetClosed && (
                  <div
                    role="status"
                    className="mb-3 rounded-xl border border-slate-900 bg-slate-900 p-3 text-white"
                  >
                    <p className="text-sm font-bold">
                      Set {match.activeSet}{' '}
                      {currentSetWinner === 'us' ? 'vinto' : 'perso'}{' '}
                      <span className="tabular-nums">
                        {currentSet.scoreUs}-{currentSet.scoreThem}
                      </span>
                      {isMatchOver && (
                        <span className="text-orange-300">
                          {' '}
                          · Partita finita {setsWon.us}-{setsWon.them}
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-300">
                      Pulsantiera bloccata su questo set. Se l'ultimo punto è sbagliato, annullalo.
                    </p>
                    <div className="mt-2.5 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={currentSet.forcedWinner ? handleReopenCurrentSet : handleUndo}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-600 px-3 text-xs font-semibold text-slate-100 hover:bg-slate-800"
                      >
                        <Undo2 className="h-4 w-4" aria-hidden="true" />
                        {currentSet.forcedWinner ? 'Riapri set' : 'Annulla ultimo'}
                      </button>
                      <button
                        type="button"
                        onClick={handleGoToNextSet}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-orange-600 px-3 text-xs font-bold text-white hover:bg-orange-700"
                      >
                        {isMatchOver || !nextSetNumber ? 'Vai al report' : `Vai al Set ${nextSetNumber}`}
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
                <ScoutKeypad
                  locked={isSetClosed}
                  activeRotation={activeRotation}
                  nextRotation={nextRotation}
                  serving={currentSet.serving}
                  dMinusMinusScoresOpponent={match.dMinusMinusScoresOpponent}
                  lastEvent={lastEvent}
                  recentEvents={currentSet.events}
                  onAction={handleScoutAction}
                  onUndo={handleUndo}
                />
              </div>

              {match.showEndSetButton && !isSetClosed && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
                  <div className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-900">Chiusura manuale</span>
                    <span aria-hidden="true"> · </span>
                    <span>se il punteggio non è stato seguito tutto</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleEndCurrentSet}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition-transform active:scale-[0.98] hover:bg-slate-800 whitespace-nowrap"
                    >
                      <Flag className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
                      <span>
                        Chiudi Set {match.activeSet}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* Clean unboxed live set error tally */}
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">
                    Errori Set {match.activeSet}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('report')}
                    className="font-semibold text-orange-700 hover:underline"
                  >
                    Apri report completo
                  </button>
                </div>
                <p className="mt-1.5 leading-relaxed tabular-nums">
                  {ERROR_CODES.map((code, idx) => (
                    <span key={code}>
                      {idx > 0 && <span className="mx-1.5 text-slate-300">·</span>}
                      <span className="font-semibold text-slate-800">{code}</span>{' '}
                      <span
                        className={
                          currentSetErrors[code] > 0
                            ? 'font-bold text-rose-700'
                            : 'text-slate-400'
                        }
                      >
                        {currentSetErrors[code]}
                      </span>
                    </span>
                  ))}
                  <span className="mx-1.5 text-slate-300">·</span>
                  <span className="font-bold text-slate-900">
                    Tot {currentSetErrors.total}
                  </span>
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'report' && <MatchReport match={match} />}

        {activeTab === 'matches' && (
          <MatchesView
            currentMatch={match}
            archive={archive}
            onUpdateMatchSettings={handleUpdateMatchSettings}
            onStartNewMatch={handleStartNewMatch}
            onLoadMatch={handleLoadMatch}
            onDeleteArchivedMatch={handleDeleteArchivedMatch}
            onImportMatches={handleImportMatches}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Navigazione principale"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid h-14 max-w-lg grid-cols-3 items-center pb-safe">
          <button
            type="button"
            onClick={() => setActiveTab('court')}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'court' ? 'text-orange-600' : 'text-slate-500'
            }`}
          >
            <ClipboardList className="h-5 w-5" aria-hidden="true" />
            <span>Campo</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('report')}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'report' ? 'text-orange-600' : 'text-slate-500'
            }`}
          >
            <BarChart3 className="h-5 w-5" aria-hidden="true" />
            <span>Report</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('matches')}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'matches' ? 'text-orange-600' : 'text-slate-500'
            }`}
          >
            <FolderOpen className="h-5 w-5" aria-hidden="true" />
            <span>Partite</span>
          </button>
        </div>
      </nav>

      {/* Modals */}
      <LineupSetupModal
        isOpen={lineupModalOpen}
        setNumber={match.activeSet}
        teamName={match.teamName}
        opponentName={match.opponentName}
        firstServe={getSetFirstServe(
          match.activeSet,
          match.set1FirstServe,
          match.set5FirstServe
        )}
        canEditFirstServe={match.activeSet === 1 || match.activeSet === 5}
        onChangeFirstServe={handleChangeActiveSetFirstServe}
        initialLineup={currentSet.initialLineup}
        previousSetLineup={previousSetLineup}
        onClose={() => setLineupModalOpen(false)}
        onSave={handleSaveInitialLineup}
      />

      <QuickSlotEditModal
        zone={editingZone}
        slot={editingZone ? currentSet.currentLineup[editingZone] : null}
        roleLabel={editingZone ? getRoleLabel(currentSet.currentLineup, editingZone) : null}
        onClose={() => setEditingZone(null)}
        onSave={handleSaveQuickZone}
      />

      <OfflineIndicator />
    </div>
  );
}
