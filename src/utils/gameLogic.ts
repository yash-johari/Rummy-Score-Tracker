import type {
  CardEntry,
  CardRank,
  GameRecord,
  PlayerRoundDetail,
  PlayerState,
  RoundRecord,
} from '../types';

export const CARD_RANKS: readonly CardRank[] = [
  'A',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K',
];

export const PRESET_LIMITS: readonly number[] = [100, 150, 200];

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function getCardPoints(rank: CardRank): number {
  if (rank === 'A') return 1;
  if (rank === 'J' || rank === 'Q' || rank === 'K') return 10;
  const parsed = Number.parseInt(rank, 10);
  if (Number.isFinite(parsed) && parsed >= 2 && parsed <= 10) {
    return parsed;
  }
  return 0;
}

export function createCardEntry(rank: CardRank, id?: string): CardEntry {
  return {
    id: id ?? createId('card'),
    rank,
    points: getCardPoints(rank),
  };
}

export function calculateCardsTotal(cards: readonly CardEntry[]): number {
  return cards.reduce((sum, card) => sum + getCardPoints(card.rank), 0);
}

export function isPlayerEliminated(score: number, maxPoints: number): boolean {
  return score >= maxPoints;
}

export function getRemainingPoints(score: number, maxPoints: number): number {
  return Math.max(0, maxPoints - score);
}

export function getActivePlayers(players: readonly PlayerState[]): PlayerState[] {
  return players.filter((p) => !p.isEliminated);
}

export function normalizePlayerName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

export interface PlayerNameValidationResult {
  isValid: boolean;
  errors: string[];
  cleanedNames: string[];
}

export function validatePlayerNames(rawNames: readonly string[]): PlayerNameValidationResult {
  const errors = rawNames.map(() => '');
  const cleanedNames = rawNames.map((n) => normalizePlayerName(n));
  const seen = new Map<string, number[]>();

  cleanedNames.forEach((name, idx) => {
    if (!name) {
      errors[idx] = 'Enter a player name';
      return;
    }
    if (name.length > 24) {
      errors[idx] = 'Keep name under 24 characters';
      return;
    }
    const key = name.toLowerCase();
    const list = seen.get(key) ?? [];
    list.push(idx);
    seen.set(key, list);
  });

  seen.forEach((indices) => {
    if (indices.length > 1) {
      indices.forEach((idx) => {
        errors[idx] = 'Duplicate name in this game';
      });
    }
  });

  return {
    isValid: errors.every((e) => e === ''),
    errors,
    cleanedNames,
  };
}

export function validateMaxPoints(value: number): { isValid: boolean; error: string } {
  if (!Number.isFinite(value) || !Number.isInteger(value)) {
    return { isValid: false, error: 'Enter a whole number' };
  }
  if (value < 10) {
    return { isValid: false, error: 'Minimum limit is 10 points' };
  }
  if (value > 10000) {
    return { isValid: false, error: 'Maximum limit is 10,000 points' };
  }
  return { isValid: true, error: '' };
}

export function createNewGame(
  playerNames: readonly string[],
  maxPoints: number,
  nowIso: string = new Date().toISOString()
): GameRecord {
  const players: PlayerState[] = playerNames.map((name, idx) => ({
    id: createId(`p${idx + 1}`),
    name: normalizePlayerName(name),
    cumulativeScore: 0,
    isEliminated: false,
    eliminatedAtRound: null,
  }));

  return {
    id: createId('game'),
    createdAt: nowIso,
    updatedAt: nowIso,
    completedAt: null,
    maxPoints,
    currentRound: 1,
    status: 'ongoing',
    players,
    rounds: [],
    winnerIds: [],
    winnerNames: [],
  };
}

function deriveWinnersFromLowestScore(players: readonly PlayerState[]): PlayerState[] {
  if (players.length === 0) return [];
  const minScore = Math.min(...players.map((p) => p.cumulativeScore));
  return players.filter((p) => p.cumulativeScore === minScore);
}

/**
 * Finds the earliest round number where a player's cumulative score was >= maxPoints,
 * using the recorded round history.
 */
function findEliminationRoundForLimit(
  playerId: string,
  rounds: readonly RoundRecord[],
  maxPoints: number
): number | null {
  for (const round of rounds) {
    const entry = round.entries.find((e) => e.playerId === playerId);
    if (entry && entry.scoreAfter >= maxPoints) {
      return round.roundNumber;
    }
  }
  return null;
}

export interface SubmitRoundResult {
  game: GameRecord;
  round: RoundRecord;
  newlyEliminated: PlayerState[];
  didCompleteGame: boolean;
}

export function submitRound(
  game: GameRecord,
  cardsByPlayerId: Record<string, CardEntry[]>,
  nowIso: string = new Date().toISOString()
): SubmitRoundResult {
  if (game.status !== 'ongoing') {
    throw new Error('Cannot submit a round for a finished game.');
  }

  const roundNumber = game.currentRound;
  const entries: PlayerRoundDetail[] = [];
  const eliminatedPlayerIds: string[] = [];
  const newlyEliminated: PlayerState[] = [];

  const updatedPlayers: PlayerState[] = game.players.map((player) => {
    const scoreBefore = player.cumulativeScore;
    if (player.isEliminated) {
      entries.push({
        playerId: player.id,
        playerName: player.name,
        cards: [],
        roundPoints: 0,
        scoreBefore,
        scoreAfter: scoreBefore,
        wasEliminatedThisRound: false,
        wasAlreadyEliminated: true,
      });
      return { ...player };
    }

    const rawCards = cardsByPlayerId[player.id] ?? [];
    const normalizedCards: CardEntry[] = rawCards.map((c) => ({
      id: c.id,
      rank: c.rank,
      points: getCardPoints(c.rank),
    }));
    const roundPoints = calculateCardsTotal(normalizedCards);
    const scoreAfter = scoreBefore + roundPoints;
    const nowEliminated = isPlayerEliminated(scoreAfter, game.maxPoints);

    const updatedPlayer: PlayerState = {
      ...player,
      cumulativeScore: scoreAfter,
      isEliminated: nowEliminated,
      eliminatedAtRound: nowEliminated ? roundNumber : null,
    };

    if (nowEliminated) {
      eliminatedPlayerIds.push(player.id);
      newlyEliminated.push(updatedPlayer);
    }

    entries.push({
      playerId: player.id,
      playerName: player.name,
      cards: normalizedCards,
      roundPoints,
      scoreBefore,
      scoreAfter,
      wasEliminatedThisRound: nowEliminated,
      wasAlreadyEliminated: false,
    });

    return updatedPlayer;
  });

  const round: RoundRecord = {
    roundNumber,
    timestamp: nowIso,
    limitAtRound: game.maxPoints,
    entries,
    eliminatedPlayerIds,
  };

  const activeAfter = getActivePlayers(updatedPlayers);
  let status: GameRecord['status'] = game.status;
  let completedAt = game.completedAt;
  let winnerIds: string[] = [];
  let winnerNames: string[] = [];
  let didCompleteGame = false;
  let nextRound = roundNumber + 1;

  if (activeAfter.length === 1) {
    status = 'completed';
    completedAt = nowIso;
    winnerIds = [activeAfter[0].id];
    winnerNames = [activeAfter[0].name];
    didCompleteGame = true;
    nextRound = roundNumber;
  } else if (activeAfter.length === 0) {
    // Edge case: all remaining players crossed the limit on the exact same round.
    // Declare the lowest cumulative scorer(s) as winner(s) so the game always finishes cleanly.
    const winners = deriveWinnersFromLowestScore(updatedPlayers);
    status = 'completed';
    completedAt = nowIso;
    winnerIds = winners.map((w) => w.id);
    winnerNames = winners.map((w) => w.name);
    didCompleteGame = true;
    nextRound = roundNumber;
  }

  const nextGame: GameRecord = {
    ...game,
    updatedAt: nowIso,
    completedAt,
    currentRound: nextRound,
    status,
    players: updatedPlayers,
    rounds: [...game.rounds, round],
    winnerIds,
    winnerNames,
  };

  return {
    game: nextGame,
    round,
    newlyEliminated,
    didCompleteGame,
  };
}

export interface UpdateLimitResult {
  game: GameRecord;
  newlyEliminated: PlayerState[];
  restoredPlayers: PlayerState[];
  didCompleteGame: boolean;
}

export function updateGameLimit(
  game: GameRecord,
  newMaxPoints: number,
  nowIso: string = new Date().toISOString()
): UpdateLimitResult {
  const newlyEliminated: PlayerState[] = [];
  const restoredPlayers: PlayerState[] = [];

  const updatedPlayers: PlayerState[] = game.players.map((player) => {
    const wasEliminated = player.isEliminated;
    const nowEliminated = isPlayerEliminated(player.cumulativeScore, newMaxPoints);

    let eliminatedAtRound: number | null = null;
    if (nowEliminated) {
      eliminatedAtRound =
        findEliminationRoundForLimit(player.id, game.rounds, newMaxPoints) ??
        player.eliminatedAtRound ??
        Math.max(1, game.rounds.length);
    }

    const updated: PlayerState = {
      ...player,
      isEliminated: nowEliminated,
      eliminatedAtRound,
    };

    if (!wasEliminated && nowEliminated) {
      newlyEliminated.push(updated);
    } else if (wasEliminated && !nowEliminated) {
      restoredPlayers.push(updated);
    }

    return updated;
  });

  const activeAfter = getActivePlayers(updatedPlayers);
  let status = game.status;
  let completedAt = game.completedAt;
  let winnerIds = game.winnerIds;
  let winnerNames = game.winnerNames;
  let currentRound = game.currentRound;
  let didCompleteGame = false;

  if (game.status !== 'manually_ended') {
    if (activeAfter.length >= 2) {
      // Enough active players: game stays ongoing (or reopens if limit was raised).
      status = 'ongoing';
      completedAt = null;
      winnerIds = [];
      winnerNames = [];
      currentRound = game.rounds.length + 1;
    } else if (activeAfter.length === 1) {
      status = 'completed';
      completedAt = completedAt ?? nowIso;
      winnerIds = [activeAfter[0].id];
      winnerNames = [activeAfter[0].name];
      currentRound = Math.max(1, game.rounds.length);
      didCompleteGame = game.status === 'ongoing';
    } else if (activeAfter.length === 0) {
      const winners = deriveWinnersFromLowestScore(updatedPlayers);
      status = 'completed';
      completedAt = completedAt ?? nowIso;
      winnerIds = winners.map((w) => w.id);
      winnerNames = winners.map((w) => w.name);
      currentRound = Math.max(1, game.rounds.length);
      didCompleteGame = game.status === 'ongoing';
    }
  }

  return {
    game: {
      ...game,
      maxPoints: newMaxPoints,
      updatedAt: nowIso,
      completedAt,
      status,
      players: updatedPlayers,
      winnerIds,
      winnerNames,
      currentRound,
    },
    newlyEliminated,
    restoredPlayers,
    didCompleteGame,
  };
}

export function endGameManually(
  game: GameRecord,
  nowIso: string = new Date().toISOString()
): GameRecord {
  const winners = deriveWinnersFromLowestScore(game.players);
  return {
    ...game,
    status: 'manually_ended',
    updatedAt: nowIso,
    completedAt: nowIso,
    currentRound: Math.max(1, game.rounds.length),
    winnerIds: winners.map((w) => w.id),
    winnerNames: winners.map((w) => w.name),
  };
}

export function undoLastRound(
  game: GameRecord,
  nowIso: string = new Date().toISOString()
): GameRecord {
  if (game.rounds.length === 0) {
    return game;
  }

  const remainingRounds = game.rounds.slice(0, -1);

  const restoredPlayers: PlayerState[] = game.players.map((player) => {
    let score = 0;
    let eliminatedAtRound: number | null = null;

    for (const r of remainingRounds) {
      const entry = r.entries.find((e) => e.playerId === player.id);
      if (entry) {
        score = entry.scoreAfter;
        if (eliminatedAtRound === null && entry.scoreAfter >= game.maxPoints) {
          eliminatedAtRound = r.roundNumber;
        }
      }
    }

    const eliminated = isPlayerEliminated(score, game.maxPoints);
    return {
      ...player,
      cumulativeScore: score,
      isEliminated: eliminated,
      eliminatedAtRound: eliminated ? eliminatedAtRound ?? Math.max(1, remainingRounds.length) : null,
    };
  });

  const activePlayers = getActivePlayers(restoredPlayers);
  const nextRound = remainingRounds.length + 1;

  // Undoing the round that finished a game restores it to ongoing.
  let status: GameRecord['status'] = 'ongoing';
  let completedAt: string | null = null;
  let winnerIds: string[] = [];
  let winnerNames: string[] = [];

  if (remainingRounds.length > 0 && activePlayers.length <= 1 && game.status === 'ongoing') {
    // Rare case if limit was lowered drastically before undo; keep ongoing so user can adjust limit or play on
    status = 'ongoing';
  }

  if (activePlayers.length === 1 && game.status === 'completed' && remainingRounds.length > 0) {
    status = 'completed';
    completedAt = nowIso;
    winnerIds = [activePlayers[0].id];
    winnerNames = [activePlayers[0].name];
  }

  return {
    ...game,
    updatedAt: nowIso,
    completedAt,
    currentRound: status === 'ongoing' ? nextRound : remainingRounds.length,
    status,
    players: restoredPlayers,
    rounds: remainingRounds,
    winnerIds,
    winnerNames,
  };
}

export function getLeaderboard(players: readonly PlayerState[]): PlayerState[] {
  return [...players].sort((a, b) => {
    // Active players rank above eliminated players; within each group lower score ranks higher
    if (a.isEliminated !== b.isEliminated) {
      return a.isEliminated ? 1 : -1;
    }
    if (a.cumulativeScore !== b.cumulativeScore) {
      return a.cumulativeScore - b.cumulativeScore;
    }
    return a.name.localeCompare(b.name);
  });
}

export function getFinalStandings(game: GameRecord): PlayerState[] {
  const winnerSet = new Set(game.winnerIds);
  return [...game.players].sort((a, b) => {
    const aWin = winnerSet.has(a.id);
    const bWin = winnerSet.has(b.id);
    if (aWin !== bWin) return aWin ? -1 : 1;
    if (a.cumulativeScore !== b.cumulativeScore) {
      return a.cumulativeScore - b.cumulativeScore;
    }
    return a.name.localeCompare(b.name);
  });
}

export function mergeSavedPlayerNames(
  existing: readonly string[],
  newNames: readonly string[]
): string[] {
  const map = new Map<string, string>();
  existing.forEach((n) => {
    const clean = normalizePlayerName(n);
    if (clean) map.set(clean.toLowerCase(), clean);
  });
  newNames.forEach((n) => {
    const clean = normalizePlayerName(n);
    if (clean) map.set(clean.toLowerCase(), clean);
  });
  return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
}

export function formatShortDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}
