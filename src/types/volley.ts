export type CourtZone = 1 | 2 | 3 | 4 | 5 | 6;

export type RotationCode = 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6';

export type PlayerRole = 'P' | 'O' | 'C' | 'S';

export type TeamSide = 'us' | 'them';

export interface PlayerSlot {
  number: string;
  role: PlayerRole;
}

export type Lineup = Record<CourtZone, PlayerSlot>;

export type ErrorCode = 'B-' | 'R-' | 'R--' | 'D--' | 'A-' | 'A--' | 'M--';

export type PointCode = 'P+' | 'P-';

export type ActionCode = ErrorCode | PointCode | 'ROT';

export type SetNumber = 1 | 2 | 3 | 4 | 5;

export interface ScoutEvent {
  id: string;
  setNumber: SetNumber;
  code: ActionCode;
  rotation: RotationCode;
  scoreUsBefore: number;
  scoreThemBefore: number;
  scoreUsAfter: number;
  scoreThemAfter: number;
  servingBefore: TeamSide;
  servingAfter: TeamSide;
  lineupBefore?: Lineup;
  timestamp: number;
}

export interface SetData {
  setNumber: SetNumber;
  configured: boolean;
  initialLineup: Lineup;
  currentLineup: Lineup;
  scoreUs: number;
  scoreThem: number;
  serving: TeamSide;
  forcedWinner?: TeamSide | null;
  events: ScoutEvent[];
}

export interface MatchData {
  id: string;
  teamName: string;
  opponentName: string;
  dateISO: string;
  activeSet: SetNumber;
  set1FirstServe: TeamSide;
  set5FirstServe: TeamSide;
  dMinusMinusScoresOpponent: boolean;
  showEndSetButton: boolean;
  sets: Record<SetNumber, SetData>;
}
