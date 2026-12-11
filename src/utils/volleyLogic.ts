import type {
  ActionCode,
  CourtZone,
  ErrorCode,
  Lineup,
  MatchData,
  PlayerRole,
  PlayerSlot,
  RotationCode,
  SetData,
  SetNumber,
  TeamSide,
} from '../types/volley';

export const SET_NUMBERS: SetNumber[] = [1, 2, 3, 4, 5];
export const ROTATIONS: RotationCode[] = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'];
export const ERROR_CODES: ErrorCode[] = ['B-', 'R-', 'R--', 'D--', 'A-', 'A--', 'M--'];

// Display order on stylized half-court (Net at TOP):
// Front row (prima linea): 4 (left), 3 (center), 2 (right)
// Back row (seconda linea): 5 (left), 6 (center), 1 (right)
export const FRONT_ROW_ZONES: CourtZone[] = [4, 3, 2];
export const BACK_ROW_ZONES: CourtZone[] = [5, 6, 1];
export const ALL_ZONES: CourtZone[] = [4, 3, 2, 5, 6, 1];

export interface ErrorMeta {
  code: ErrorCode;
  label: string;
  shortLabel: string;
  defaultAddsOpponentPoint: boolean;
}

export const ERROR_META: Record<ErrorCode, ErrorMeta> = {
  'B-': {
    code: 'B-',
    label: 'Battuta sbagliata',
    shortLabel: 'Battuta',
    defaultAddsOpponentPoint: true,
  },
  'R-': {
    code: 'R-',
    label: 'Ricezione sbagliata',
    shortLabel: 'Ricez. -',
    defaultAddsOpponentPoint: false,
  },
  'R--': {
    code: 'R--',
    label: 'Ricezione punto avv.',
    shortLabel: 'Ricez. --',
    defaultAddsOpponentPoint: true,
  },
  'D--': {
    code: 'D--',
    label: 'Difesa sbagliata',
    shortLabel: 'Difesa',
    defaultAddsOpponentPoint: false,
  },
  'A-': {
    code: 'A-',
    label: 'Attacco sbagliato',
    shortLabel: 'Attacco -',
    defaultAddsOpponentPoint: false,
  },
  'A--': {
    code: 'A--',
    label: 'Attacco punto avv.',
    shortLabel: 'Attacco --',
    defaultAddsOpponentPoint: true,
  },
  'M--': {
    code: 'M--',
    label: 'Muro sbagliato',
    shortLabel: 'Muro --',
    defaultAddsOpponentPoint: true,
  },
};

export function getDiagonalZone(zone: CourtZone): CourtZone {
  const map: Record<CourtZone, CourtZone> = {
    1: 4,
    4: 1,
    2: 5,
    5: 2,
    3: 6,
    6: 3,
  };
  return map[zone];
}

export function getClockwiseNextZone(zone: CourtZone): CourtZone {
  // 1 -> 6 -> 5 -> 4 -> 3 -> 2 -> 1
  const map: Record<CourtZone, CourtZone> = {
    1: 6,
    6: 5,
    5: 4,
    4: 3,
    3: 2,
    2: 1,
  };
  return map[zone];
}

export function getCounterClockwiseNextZone(zone: CourtZone): CourtZone {
  // 1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 1
  const map: Record<CourtZone, CourtZone> = {
    1: 2,
    2: 3,
    3: 4,
    4: 5,
    5: 6,
    6: 1,
  };
  return map[zone];
}

export function deriveRolesFromSetter(setterZone: CourtZone): Record<CourtZone, PlayerRole> {
  const oppositeZone = getDiagonalZone(setterZone);
  const cwZone = getClockwiseNextZone(setterZone);
  const cwDiag = getDiagonalZone(cwZone);
  const ccwZone = getCounterClockwiseNextZone(setterZone);
  const ccwDiag = getDiagonalZone(ccwZone);

  const roles = {} as Record<CourtZone, PlayerRole>;
  roles[setterZone] = 'P';
  roles[oppositeZone] = 'O';
  roles[cwZone] = 'C';
  roles[cwDiag] = 'C';
  roles[ccwZone] = 'S';
  roles[ccwDiag] = 'S';
  return roles;
}

export function applySetterZoneToLineup(lineup: Lineup, setterZone: CourtZone): Lineup {
  const roles = deriveRolesFromSetter(setterZone);
  const next = cloneLineup(lineup);
  ([1, 2, 3, 4, 5, 6] as CourtZone[]).forEach((z) => {
    next[z].role = roles[z];
  });
  return next;
}

export function createEmptyLineup(): Lineup {
  // P1 default:
  // Z1: P, Z2: S, Z3: C, Z4: O, Z5: S, Z6: C
  return {
    1: {number: '', role: 'P'},
    2: {number: '', role: 'S'},
    3: {number: '', role: 'C'},
    4: {number: '', role: 'O'},
    5: {number: '', role: 'S'},
    6: {number: '', role: 'C'},
  };
}

export function cloneLineup(lineup: Lineup): Lineup {
  return {
    1: {...lineup[1]},
    2: {...lineup[2]},
    3: {...lineup[3]},
    4: {...lineup[4]},
    5: {...lineup[5]},
    6: {...lineup[6]},
  };
}

/** I ruoli dipendono solo dalla posizione del palleggiatore: li ricalcoliamo sempre da lì. */
export function normalizeLineup(lineup: Lineup): Lineup {
  const setterZone = getSetterZone(lineup) ?? 1;
  return applySetterZoneToLineup(lineup, setterZone);
}

export type RoleLabel = 'P' | 'O' | 'S1' | 'S2' | 'C1' | 'C2';

/**
 * Etichetta del ruolo in una zona, ricavata dalla posizione del palleggiatore.
 * In P1: 1-P, 2-S1, 3-C2, 4-O, 5-S2, 6-C1. Le etichette seguono i giocatori quando si ruota.
 */
export function getRoleLabel(lineup: Lineup, zone: CourtZone): RoleLabel {
  const setter = getSetterZone(lineup) ?? 1;
  if (zone === setter) return 'P';
  if (zone === getDiagonalZone(setter)) return 'O';
  const s1 = getCounterClockwiseNextZone(setter);
  if (zone === s1) return 'S1';
  if (zone === getDiagonalZone(s1)) return 'S2';
  const c1 = getClockwiseNextZone(setter);
  if (zone === c1) return 'C1';
  return 'C2';
}

export function getSetFirstServe(
  setNumber: SetNumber,
  set1FirstServe: TeamSide,
  set5FirstServe: TeamSide
): TeamSide {
  if (setNumber === 5) return set5FirstServe;
  if (setNumber === 1 || setNumber === 3) return set1FirstServe;
  return set1FirstServe === 'us' ? 'them' : 'us';
}

export function createEmptySet(setNumber: SetNumber, firstServe: TeamSide = 'us'): SetData {
  const lineup = createEmptyLineup();
  return {
    setNumber,
    configured: false,
    initialLineup: cloneLineup(lineup),
    currentLineup: cloneLineup(lineup),
    scoreUs: 0,
    scoreThem: 0,
    serving: firstServe,
    events: [],
  };
}

export function createNewMatch(
  teamName = 'Noi',
  opponentName = 'Avversari',
  set1FirstServe: TeamSide = 'us',
  set5FirstServe: TeamSide = 'us'
): MatchData {
  return {
    id: `match-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    teamName: teamName.trim() || 'Noi',
    opponentName: opponentName.trim() || 'Avversari',
    dateISO: new Date().toISOString(),
    activeSet: 1,
    set1FirstServe,
    set5FirstServe,
    dMinusMinusScoresOpponent: false,
    showEndSetButton: false,
    sets: {
      1: createEmptySet(1, getSetFirstServe(1, set1FirstServe, set5FirstServe)),
      2: createEmptySet(2, getSetFirstServe(2, set1FirstServe, set5FirstServe)),
      3: createEmptySet(3, getSetFirstServe(3, set1FirstServe, set5FirstServe)),
      4: createEmptySet(4, getSetFirstServe(4, set1FirstServe, set5FirstServe)),
      5: createEmptySet(5, getSetFirstServe(5, set1FirstServe, set5FirstServe)),
    },
  };
}

export function updateMatchFirstServe(
  match: MatchData,
  patch: {set1FirstServe?: TeamSide; set5FirstServe?: TeamSide}
): MatchData {
  const nextSet1 = patch.set1FirstServe ?? match.set1FirstServe;
  const nextSet5 = patch.set5FirstServe ?? match.set5FirstServe;
  const nextSets = {...match.sets};
  for (const n of SET_NUMBERS) {
    if (nextSets[n].events.length === 0) {
      nextSets[n] = {
        ...nextSets[n],
        serving: getSetFirstServe(n, nextSet1, nextSet5),
      };
    }
  }
  return {
    ...match,
    set1FirstServe: nextSet1,
    set5FirstServe: nextSet5,
    sets: nextSets,
  };
}

export function normalizeMatchData(raw: MatchData): MatchData {
  const set1FirstServe: TeamSide = raw.set1FirstServe === 'them' ? 'them' : 'us';
  const set5FirstServe: TeamSide = raw.set5FirstServe === 'them' ? 'them' : 'us';
  const nextSets = {...raw.sets};
  for (const n of SET_NUMBERS) {
    const s = nextSets[n];
    const migratedEvents = (s.events || []).map((ev) => {
      const rawCode = ev.code as string;
      return {
        ...ev,
        code: (rawCode === 'M-' ? 'M--' : rawCode) as ActionCode,
        servingBefore: ev.servingBefore ?? getSetFirstServe(n, set1FirstServe, set5FirstServe),
        servingAfter: ev.servingAfter ?? getSetFirstServe(n, set1FirstServe, set5FirstServe),
      };
    });
    nextSets[n] = {
      ...s,
      initialLineup: normalizeLineup(s.initialLineup),
      currentLineup: normalizeLineup(s.currentLineup),
      serving: s.serving ?? getSetFirstServe(n, set1FirstServe, set5FirstServe),
      events: migratedEvents,
    };
  }
  return {
    ...raw,
    set1FirstServe,
    set5FirstServe,
    showEndSetButton: Boolean(raw.showEndSetButton),
    sets: nextSets,
  };
}

export function getSetterZone(lineup: Lineup): CourtZone | null {
  const zones: CourtZone[] = [1, 2, 3, 4, 5, 6];
  for (const z of zones) {
    if (lineup[z].role === 'P') {
      return z;
    }
  }
  return null;
}

export function getActiveRotation(lineup: Lineup): RotationCode {
  const setterZone = getSetterZone(lineup);
  if (!setterZone) return 'P1';
  return `P${setterZone}` as RotationCode;
}

export function rotateLineupClockwise(lineup: Lineup): Lineup {
  // Clockwise on volleyball court:
  // 1 -> 6 -> 5 -> 4 -> 3 -> 2 -> 1
  return {
    6: {...lineup[1]},
    5: {...lineup[6]},
    4: {...lineup[5]},
    3: {...lineup[4]},
    2: {...lineup[3]},
    1: {...lineup[2]},
  };
}

export function getNextRotationPreview(lineup: Lineup): RotationCode {
  return getActiveRotation(rotateLineupClockwise(lineup));
}

export function isBackRowZone(zone: CourtZone): boolean {
  return zone === 1 || zone === 6 || zone === 5;
}

export function isLiberoActiveInSlot(zone: CourtZone, slot: PlayerSlot): boolean {
  return isBackRowZone(zone) && slot.role === 'C';
}

export function doesCodeScoreOpponent(code: ActionCode, dMinusMinusScoresOpponent: boolean): boolean {
  if (code === 'P-' || code === 'B-' || code === 'R--' || code === 'A--' || code === 'M--') {
    return true;
  }
  if (code === 'D--') {
    return dMinusMinusScoresOpponent;
  }
  return false;
}

export function applyScoutAction(
  set: SetData,
  code: ActionCode,
  dMinusMinusScoresOpponent: boolean
): SetData {
  const currentRotation = getActiveRotation(set.currentLineup);
  const scoreUsBefore = set.scoreUs;
  const scoreThemBefore = set.scoreThem;
  const servingBefore = set.serving;

  let scoreUsAfter = scoreUsBefore;
  let scoreThemAfter = scoreThemBefore;
  let servingAfter = servingBefore;
  let nextLineup = set.currentLineup;
  let lineupBefore: Lineup | undefined;

  if (code === 'ROT') {
    lineupBefore = cloneLineup(set.currentLineup);
    nextLineup = rotateLineupClockwise(set.currentLineup);
  } else if (code === 'P+') {
    scoreUsAfter += 1;
    if (servingBefore === 'them') {
      servingAfter = 'us';
      lineupBefore = cloneLineup(set.currentLineup);
      nextLineup = rotateLineupClockwise(set.currentLineup);
    }
  } else if (doesCodeScoreOpponent(code, dMinusMinusScoresOpponent)) {
    scoreThemAfter += 1;
    servingAfter = 'them';
  }

  const event = {
    id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    setNumber: set.setNumber,
    code,
    rotation: currentRotation,
    scoreUsBefore,
    scoreThemBefore,
    scoreUsAfter,
    scoreThemAfter,
    servingBefore,
    servingAfter,
    lineupBefore,
    timestamp: Date.now(),
  };

  return {
    ...set,
    scoreUs: scoreUsAfter,
    scoreThem: scoreThemAfter,
    serving: servingAfter,
    currentLineup: nextLineup,
    events: [...set.events, event],
  };
}

export function undoLastAction(set: SetData): SetData {
  if (set.events.length === 0) return set;
  const lastEvent = set.events[set.events.length - 1];
  const nextEvents = set.events.slice(0, -1);

  return {
    ...set,
    scoreUs: lastEvent.scoreUsBefore,
    scoreThem: lastEvent.scoreThemBefore,
    serving: lastEvent.servingBefore ?? set.serving,
    currentLineup: lastEvent.lineupBefore ? cloneLineup(lastEvent.lineupBefore) : set.currentLineup,
    events: nextEvents,
  };
}

export function getSetWinner(set: SetData): 'us' | 'them' | null {
  const target = set.setNumber === 5 ? 15 : 25;
  const diff = set.scoreUs - set.scoreThem;
  if (set.scoreUs >= target && diff >= 2) return 'us';
  if (set.scoreThem >= target && -diff >= 2) return 'them';
  return set.forcedWinner ?? null;
}

export function getMatchSetsWon(match: MatchData): {us: number; them: number} {
  let us = 0;
  let them = 0;
  for (const n of SET_NUMBERS) {
    const winner = getSetWinner(match.sets[n]);
    if (winner === 'us') us += 1;
    if (winner === 'them') them += 1;
  }
  return {us, them};
}

export function countErrorsBySet(match: MatchData) {
  const bySet: Record<SetNumber, Record<ErrorCode, number> & {total: number; pPlus: number; pMinus: number}> = {
    1: {'B-': 0, 'R-': 0, 'R--': 0, 'D--': 0, 'A-': 0, 'A--': 0, 'M--': 0, total: 0, pPlus: 0, pMinus: 0},
    2: {'B-': 0, 'R-': 0, 'R--': 0, 'D--': 0, 'A-': 0, 'A--': 0, 'M--': 0, total: 0, pPlus: 0, pMinus: 0},
    3: {'B-': 0, 'R-': 0, 'R--': 0, 'D--': 0, 'A-': 0, 'A--': 0, 'M--': 0, total: 0, pPlus: 0, pMinus: 0},
    4: {'B-': 0, 'R-': 0, 'R--': 0, 'D--': 0, 'A-': 0, 'A--': 0, 'M--': 0, total: 0, pPlus: 0, pMinus: 0},
    5: {'B-': 0, 'R-': 0, 'R--': 0, 'D--': 0, 'A-': 0, 'A--': 0, 'M--': 0, total: 0, pPlus: 0, pMinus: 0},
  };

  const totals: Record<ErrorCode, number> & {total: number; pPlus: number; pMinus: number} = {
    'B-': 0,
    'R-': 0,
    'R--': 0,
    'D--': 0,
    'A-': 0,
    'A--': 0,
    'M--': 0,
    total: 0,
    pPlus: 0,
    pMinus: 0,
  };

  for (const s of SET_NUMBERS) {
    for (const ev of match.sets[s].events) {
      if (ev.code === 'P+') {
        bySet[s].pPlus += 1;
        totals.pPlus += 1;
      } else if (ev.code === 'P-') {
        bySet[s].pMinus += 1;
        totals.pMinus += 1;
      } else if (ev.code !== 'ROT') {
        const code = (ev.code as string) === 'M-' ? 'M--' : ev.code;
        bySet[s][code] += 1;
        bySet[s].total += 1;
        totals[code] += 1;
        totals.total += 1;
      }
    }
  }

  return {bySet, totals};
}

export function countErrorsByRotation(match: MatchData, setFilter: 'all' | SetNumber) {
  const byRot: Record<RotationCode, Record<ErrorCode, number> & {total: number}> = {
    P1: {'B-': 0, 'R-': 0, 'R--': 0, 'D--': 0, 'A-': 0, 'A--': 0, 'M--': 0, total: 0},
    P2: {'B-': 0, 'R-': 0, 'R--': 0, 'D--': 0, 'A-': 0, 'A--': 0, 'M--': 0, total: 0},
    P3: {'B-': 0, 'R-': 0, 'R--': 0, 'D--': 0, 'A-': 0, 'A--': 0, 'M--': 0, total: 0},
    P4: {'B-': 0, 'R-': 0, 'R--': 0, 'D--': 0, 'A-': 0, 'A--': 0, 'M--': 0, total: 0},
    P5: {'B-': 0, 'R-': 0, 'R--': 0, 'D--': 0, 'A-': 0, 'A--': 0, 'M--': 0, total: 0},
    P6: {'B-': 0, 'R-': 0, 'R--': 0, 'D--': 0, 'A-': 0, 'A--': 0, 'M--': 0, total: 0},
  };

  const totals: Record<ErrorCode, number> & {total: number} = {
    'B-': 0,
    'R-': 0,
    'R--': 0,
    'D--': 0,
    'A-': 0,
    'A--': 0,
    'M--': 0,
    total: 0,
  };

  const targetSets = setFilter === 'all' ? SET_NUMBERS : [setFilter];

  for (const s of targetSets) {
    for (const ev of match.sets[s].events) {
      if (ev.code !== 'ROT' && ev.code !== 'P+' && ev.code !== 'P-') {
        const code = (ev.code as string) === 'M-' ? 'M--' : ev.code;
        byRot[ev.rotation][code] += 1;
        byRot[ev.rotation].total += 1;
        totals[code] += 1;
        totals.total += 1;
      }
    }
  }

  return {byRot, totals};
}

export function formatActionLabel(code: ActionCode): string {
  if (code === 'ROT') return 'Rotazione';
  if (code === 'P+') return 'Punto nostro';
  if (code === 'P-') return 'Punto avversario';
  return `${code} ${ERROR_META[code].label}`;
}

function csvCell(value: string | number): string {
  const text = String(value);
  return /[;"\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function exportReportCSV(match: MatchData): string {
  const {bySet, totals} = countErrorsBySet(match);
  const {byRot, totals: rotTotals} = countErrorsByRotation(match, 'all');

  const lines: string[] = [];
  lines.push(['Partita', `${match.teamName} vs ${match.opponentName}`, new Date(match.dateISO).toLocaleDateString('it-IT')].map(csvCell).join(';'));
  lines.push('');
  lines.push('ERRORI PER SET');
  lines.push(['Codice', 'Descrizione', 'Set 1', 'Set 2', 'Set 3', 'Set 4', 'Set 5', 'Totale'].map(csvCell).join(';'));

  for (const code of ERROR_CODES) {
    lines.push([
      code,
      ERROR_META[code].label,
      bySet[1][code],
      bySet[2][code],
      bySet[3][code],
      bySet[4][code],
      bySet[5][code],
      totals[code],
    ].map(csvCell).join(';'));
  }
  lines.push(['TOTALE ERRORI', '', bySet[1].total, bySet[2].total, bySet[3].total, bySet[4].total, bySet[5].total, totals.total].map(csvCell).join(';'));
  lines.push(['Punteggio Noi', '', match.sets[1].scoreUs, match.sets[2].scoreUs, match.sets[3].scoreUs, match.sets[4].scoreUs, match.sets[5].scoreUs, ''].map(csvCell).join(';'));
  lines.push(['Punteggio Avv.', '', match.sets[1].scoreThem, match.sets[2].scoreThem, match.sets[3].scoreThem, match.sets[4].scoreThem, match.sets[5].scoreThem, ''].map(csvCell).join(';'));

  lines.push('');
  lines.push('ERRORI PER ROTAZIONE (TUTTI I SET)');
  lines.push(['Codice', 'Descrizione', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'Totale'].map(csvCell).join(';'));
  for (const code of ERROR_CODES) {
    lines.push([
      code,
      ERROR_META[code].label,
      byRot.P1[code],
      byRot.P2[code],
      byRot.P3[code],
      byRot.P4[code],
      byRot.P5[code],
      byRot.P6[code],
      rotTotals[code],
    ].map(csvCell).join(';'));
  }
  lines.push([
    'TOTALE ERRORI',
    '',
    byRot.P1.total,
    byRot.P2.total,
    byRot.P3.total,
    byRot.P4.total,
    byRot.P5.total,
    byRot.P6.total,
    rotTotals.total,
  ].map(csvCell).join(';'));

  // BOM + ';' = Excel in italiano lo apre già diviso in colonne e con gli accenti corretti
  return '\uFEFF' + lines.join('\r\n');
}

export function buildReportSummaryText(match: MatchData): string {
  const {bySet, totals} = countErrorsBySet(match);
  const {byRot} = countErrorsByRotation(match, 'all');
  const setsWon = getMatchSetsWon(match);

  const setScores = SET_NUMBERS.filter((n) => match.sets[n].scoreUs > 0 || match.sets[n].scoreThem > 0 || match.sets[n].events.length > 0)
    .map((n) => `S${n}: ${match.sets[n].scoreUs}-${match.sets[n].scoreThem}`)
    .join(' · ');

  const lines: string[] = [
    `VolleyScout — ${match.teamName} vs ${match.opponentName}`,
    `Set vinti: ${setsWon.us} - ${setsWon.them}${setScores ? ` (${setScores})` : ''}`,
    '',
    `Totale errori: ${totals.total}`,
    ERROR_CODES.map((c) => `${c}: ${totals[c]}`).join(' | '),
    '',
    'Per Set: ' + SET_NUMBERS.map((n) => `S${n}=${bySet[n].total}`).join(' · '),
    'Per Rotazione: ' + ROTATIONS.map((r) => `${r}=${byRot[r].total}`).join(' · '),
  ];

  return lines.join('\n');
}
