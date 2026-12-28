import type { AppData, GameRecord } from '../types';
import { CARD_RANKS, mergeSavedPlayerNames } from './gameLogic';

export const STORAGE_KEY = 'rummy_score_tracker_data_v1';
export const DATA_VERSION = 1;

export function createEmptyAppData(): AppData {
  return {
    version: DATA_VERSION,
    games: [],
    savedPlayerNames: [],
    preferences: {
      soundEnabled: true,
    },
  };
}

const VALID_RANK_SET = new Set<string>(CARD_RANKS);
const VALID_STATUS_SET = new Set<string>(['ongoing', 'completed', 'manually_ended']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateGameRecord(raw: unknown): raw is GameRecord {
  if (!isRecord(raw)) return false;
  if (typeof raw.id !== 'string' || !raw.id.trim()) return false;
  if (typeof raw.createdAt !== 'string') return false;
  if (typeof raw.maxPoints !== 'number' || !Number.isFinite(raw.maxPoints) || raw.maxPoints < 1) {
    return false;
  }
  if (typeof raw.currentRound !== 'number' || !Number.isFinite(raw.currentRound)) return false;
  if (typeof raw.status !== 'string' || !VALID_STATUS_SET.has(raw.status)) return false;
  if (!Array.isArray(raw.players) || raw.players.length < 2 || raw.players.length > 6) {
    return false;
  }

  for (const p of raw.players) {
    if (!isRecord(p)) return false;
    if (typeof p.id !== 'string' || typeof p.name !== 'string') return false;
    if (typeof p.cumulativeScore !== 'number' || !Number.isFinite(p.cumulativeScore)) return false;
    if (typeof p.isEliminated !== 'boolean') return false;
  }

  if (!Array.isArray(raw.rounds)) return false;
  for (const r of raw.rounds) {
    if (!isRecord(r)) return false;
    if (typeof r.roundNumber !== 'number' || !Array.isArray(r.entries)) return false;
    for (const e of r.entries) {
      if (!isRecord(e)) return false;
      if (typeof e.playerId !== 'string' || !Array.isArray(e.cards)) return false;
      for (const c of e.cards) {
        if (!isRecord(c) || typeof c.rank !== 'string' || !VALID_RANK_SET.has(c.rank)) {
          return false;
        }
      }
    }
  }

  if (!Array.isArray(raw.winnerIds) || !Array.isArray(raw.winnerNames)) return false;
  return true;
}

export function validateImportedAppData(raw: unknown): {
  valid: boolean;
  data?: AppData;
  error?: string;
} {
  if (!isRecord(raw)) {
    return { valid: false, error: 'Backup file must contain a JSON object.' };
  }
  if (!Array.isArray(raw.games)) {
    return { valid: false, error: 'Backup file is missing a valid "games" list.' };
  }

  const validGames: GameRecord[] = [];
  for (let i = 0; i < raw.games.length; i++) {
    const g = raw.games[i];
    if (!validateGameRecord(g)) {
      return {
        valid: false,
        error: `Game record #${i + 1} is invalid or corrupted.`,
      };
    }
    validGames.push({
      ...g,
      updatedAt: typeof g.updatedAt === 'string' ? g.updatedAt : g.createdAt,
      completedAt: typeof g.completedAt === 'string' ? g.completedAt : null,
      winnerIds: g.winnerIds.filter((x): x is string => typeof x === 'string'),
      winnerNames: g.winnerNames.filter((x): x is string => typeof x === 'string'),
    });
  }

  const rawNames = Array.isArray(raw.savedPlayerNames)
    ? raw.savedPlayerNames.filter((n): n is string => typeof n === 'string')
    : [];

  const collectedFromGames = validGames.flatMap((g) => g.players.map((p) => p.name));
  const savedPlayerNames = mergeSavedPlayerNames(rawNames, collectedFromGames);

  const rawPrefs = isRecord(raw.preferences) ? raw.preferences : {};
  const soundEnabled = typeof rawPrefs.soundEnabled === 'boolean' ? rawPrefs.soundEnabled : true;

  return {
    valid: true,
    data: {
      version: DATA_VERSION,
      games: validGames,
      savedPlayerNames,
      preferences: { soundEnabled },
    },
  };
}

export function loadAppData(): AppData {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createEmptyAppData();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyAppData();
    const parsed: unknown = JSON.parse(raw);
    const result = validateImportedAppData(parsed);
    if (result.valid && result.data) {
      return result.data;
    }
    return createEmptyAppData();
  } catch {
    return createEmptyAppData();
  }
}

export function saveAppData(data: AppData): boolean {
  if (typeof window === 'undefined' || !window.localStorage) {
    return false;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function serializeAppDataForExport(data: AppData): string {
  return JSON.stringify(
    {
      ...data,
      exportedAt: new Date().toISOString(),
    },
    null,
    2
  );
}
