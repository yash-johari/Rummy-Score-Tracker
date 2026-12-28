export type CardRank =
  | 'A'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | 'J'
  | 'Q'
  | 'K';

export interface CardEntry {
  id: string;
  rank: CardRank;
  points: number;
}

export type GameStatus = 'ongoing' | 'completed' | 'manually_ended';

export interface PlayerState {
  id: string;
  name: string;
  cumulativeScore: number;
  isEliminated: boolean;
  eliminatedAtRound: number | null;
}

export interface PlayerRoundDetail {
  playerId: string;
  playerName: string;
  cards: CardEntry[];
  roundPoints: number;
  scoreBefore: number;
  scoreAfter: number;
  wasEliminatedThisRound: boolean;
  wasAlreadyEliminated: boolean;
}

export interface RoundRecord {
  roundNumber: number;
  timestamp: string;
  limitAtRound: number;
  entries: PlayerRoundDetail[];
  eliminatedPlayerIds: string[];
}

export interface GameRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  maxPoints: number;
  currentRound: number;
  status: GameStatus;
  players: PlayerState[];
  rounds: RoundRecord[];
  winnerIds: string[];
  winnerNames: string[];
}

export interface AppPreferences {
  soundEnabled: boolean;
}

export interface AppData {
  version: number;
  games: GameRecord[];
  savedPlayerNames: string[];
  preferences: AppPreferences;
}

export type ViewRoute =
  | 'home'
  | 'new-game'
  | 'scoreboard'
  | 'enter-scores'
  | 'history'
  | 'summary';

export interface EliminationQueueItem {
  playerId: string;
  playerName: string;
  finalScore: number;
  maxPoints: number;
  message: string;
}

export interface WinnerCelebrationState {
  winnerNames: string[];
  isJoint: boolean;
  isManualEnd: boolean;
  message: string;
  gameId: string;
}
