import { useState } from 'react';
import {
  Play,
  Plus,
  Settings,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  Eye,
  Clock,
} from 'lucide-react';
import type { GameRecord } from '../types';
import { formatPlayerList } from '../utils/announcements';
import { formatShortDate, getActivePlayers } from '../utils/gameLogic';
import { AppLogo } from './AppLogo';

interface HomeViewProps {
  games: GameRecord[];
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenSettings: () => void;
  onNewGame: () => void;
  onOpenGame: (gameId: string) => void;
  onRequestDeleteGame: (game: GameRecord) => void;
}

const HERO_IMAGE_PATH = '/src/assets/images/rummy_table_hero_1798468747473.jpg';

function GameRowCard({
  game,
  onOpen,
  onDelete,
}: {
  game: GameRecord;
  onOpen: () => void;
  onDelete: () => void;
}) {
  const isOngoing = game.status === 'ongoing';
  const isManual = game.status === 'manually_ended';
  const activeCount = getActivePlayers(game.players).length;
  const roundLabel = isOngoing
    ? `Round ${game.currentRound}`
    : `${game.rounds.length} ${game.rounds.length === 1 ? 'round' : 'rounds'}`;

  const statusText = isOngoing
    ? 'Ongoing'
    : isManual
      ? 'Manually Ended'
      : 'Completed';

  const statusColor = isOngoing
    ? 'text-emerald-400'
    : isManual
      ? 'text-amber-300'
      : 'text-amber-400';

  const winnerDisplay =
    game.winnerNames.length > 0 ? formatPlayerList(game.winnerNames) : null;

  return (
    <article className="group flex flex-col justify-between rounded-2xl bg-[#121927] p-4 sm:p-5 ring-1 ring-white/8 transition-colors hover:bg-[#161f31] hover:ring-white/14">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium">
              <span className={statusColor}>{statusText}</span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-400 tabular-nums">{roundLabel}</span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-400 tabular-nums">Limit {game.maxPoints}</span>
            </div>

            <h3 className="mt-2 text-base font-semibold text-slate-50 leading-snug break-words">
              {game.players.map((p) => p.name).join(', ')}
            </h3>

            <p className="mt-1.5 text-xs text-slate-400 tabular-nums">
              {formatShortDate(game.createdAt)}
              {isOngoing && (
                <>
                  {' '}
                  <span aria-hidden="true">·</span> {activeCount} of {game.players.length} active
                </>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete game with ${game.players.map((p) => p.name).join(', ')}`}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-red-500/12 hover:text-red-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        {winnerDisplay && (
          <div className="mt-3 flex items-center gap-2 text-sm text-amber-300">
            <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate font-medium">
              {game.winnerNames.length > 1 ? 'Joint winners: ' : 'Winner: '}
              {winnerDisplay}
            </span>
          </div>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-white/6 flex items-center justify-between gap-3">
        <span className="text-xs text-slate-400 tabular-nums">
          {game.players.length} players
        </span>
        <button
          type="button"
          onClick={onOpen}
          className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 ${
            isOngoing
              ? 'bg-emerald-600 text-white hover:bg-emerald-500 focus-visible:ring-emerald-400'
              : 'bg-white/8 text-slate-100 hover:bg-white/14 focus-visible:ring-slate-300'
          }`}
        >
          {isOngoing ? (
            <>
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Resume</span>
            </>
          ) : (
            <>
              <Eye className="h-4 w-4" aria-hidden="true" />
              <span>View Game</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}

export function HomeView({
  games,
  soundEnabled,
  onToggleSound,
  onOpenSettings,
  onNewGame,
  onOpenGame,
  onRequestDeleteGame,
}: HomeViewProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const sortedGames = [...games].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  const ongoingGames = sortedGames.filter((g) => g.status === 'ongoing');
  const completedGames = sortedGames.filter((g) => g.status === 'completed');
  const manuallyEndedGames = sortedGames.filter((g) => g.status === 'manually_ended');

  // Previously played lists all past finished sessions in chronological recency
  const previouslyPlayedGames = sortedGames.filter((g) => g.status !== 'ongoing');

  return (
    <div className="min-h-screen flex flex-col">
      {/* Compact single-row top bar */}
      <header className="sticky top-0 z-30 border-b border-white/6 bg-[#0b0f17]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <AppLogo size="md" />
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-300 hover:bg-white/6 hover:text-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              {soundEnabled ? (
                <Volume2 className="h-5 w-5 text-emerald-400" />
              ) : (
                <VolumeX className="h-5 w-5 text-slate-500" />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open settings and data backup"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-300 hover:bg-white/6 hover:text-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <Settings className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 sm:py-6">
        {/* Hero Card with luxury dark velvet table backdrop */}
        <section className="relative overflow-hidden rounded-3xl bg-[#111827] ring-1 ring-white/10 shadow-2xl">
          {!heroImgFailed ? (
            <img
              src={HERO_IMAGE_PATH}
              alt="Dark velvet Rummy table with gold geometric inlay"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
            />
          ) : (
            <div
              className="absolute inset-0 bg-gradient-to-br from-[#0f241f] via-[#101827] to-[#1b160d]"
              aria-hidden="true"
            />
          )}
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#0b0f17]/95 via-[#0b0f17]/80 to-[#0b0f17]/35"
            aria-hidden="true"
          />

          <div className="relative z-10 flex flex-col gap-5 px-6 py-7 sm:flex-row sm:items-end sm:justify-between sm:px-10 sm:py-10">
            <div className="max-w-xl">
              <h1
                className="text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold tracking-tight text-slate-50 leading-[1.1]"
                style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
              >
                Keep score effortlessly while you play.
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-slate-300 leading-relaxed max-w-md">
                Enter each player&apos;s cards, auto-calculate points, track eliminations, and
                revisit every round—right on your device.
              </p>
            </div>

            <div className="shrink-0">
              <button
                type="button"
                onClick={onNewGame}
                className="inline-flex min-h-[52px] w-full sm:w-auto items-center justify-center gap-2.5 rounded-2xl bg-emerald-600 px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-emerald-950/50 transition-all hover:bg-emerald-500 active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                <Plus className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
                <span>New Game</span>
              </button>
            </div>
          </div>
        </section>

        {/* Saved Games Sections */}
        <div className="mt-7 space-y-7 sm:mt-8">
          {/* Ongoing Games */}
          <section aria-labelledby="ongoing-heading">
            <div className="flex items-baseline justify-between gap-4 border-b border-white/8 pb-2.5">
              <h2
                id="ongoing-heading"
                className="text-lg sm:text-xl font-semibold text-slate-50"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Ongoing Games
              </h2>
              <span className="text-xs font-medium text-slate-400 tabular-nums">
                {ongoingGames.length} active
              </span>
            </div>

            {ongoingGames.length === 0 ? (
              <div className="mt-3 flex items-center justify-center gap-3 rounded-2xl bg-[#101622] px-5 py-5 text-center ring-1 ring-white/6">
                <Clock className="h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
                <p className="text-sm text-slate-300">
                  No ongoing games right now. Start a new game above to track scores with your table.
                </p>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {ongoingGames.map((game) => (
                  <GameRowCard
                    key={game.id}
                    game={game}
                    onOpen={() => onOpenGame(game.id)}
                    onDelete={() => onRequestDeleteGame(game)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Completed Games */}
          <section aria-labelledby="completed-heading">
            <div className="flex items-baseline justify-between gap-4 border-b border-white/8 pb-3">
              <h2
                id="completed-heading"
                className="text-xl font-semibold text-slate-50"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Completed Games
              </h2>
              <span className="text-xs font-medium text-slate-400 tabular-nums">
                {completedGames.length} finished
              </span>
            </div>

            {completedGames.length === 0 ? (
              <div className="mt-3 rounded-2xl bg-[#101622] px-5 py-4.5 text-center ring-1 ring-white/6">
                <p className="text-sm text-slate-400">
                  Completed games with automatic winners will appear here.
                </p>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {completedGames.map((game) => (
                  <GameRowCard
                    key={game.id}
                    game={game}
                    onOpen={() => onOpenGame(game.id)}
                    onDelete={() => onRequestDeleteGame(game)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Previously Played Games (Manually Ended & Archive) */}
          <section aria-labelledby="previous-heading">
            <div className="flex items-baseline justify-between gap-4 border-b border-white/8 pb-2.5">
              <h2
                id="previous-heading"
                className="text-lg sm:text-xl font-semibold text-slate-50"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Previously Played Games
              </h2>
              <span className="text-xs font-medium text-slate-400 tabular-nums">
                {previouslyPlayedGames.length} total
                {manuallyEndedGames.length > 0 && ` · ${manuallyEndedGames.length} manually ended`}
              </span>
            </div>

            {previouslyPlayedGames.length === 0 ? (
              <div className="mt-3 rounded-2xl bg-[#101622] px-5 py-4.5 text-center ring-1 ring-white/6">
                <p className="text-sm text-slate-400">
                  Your past Rummy sessions are saved locally so you can reopen any scoreboard or
                  round history anytime.
                </p>
              </div>
            ) : (
              <div className="mt-4 overflow-hidden rounded-2xl bg-[#121927] ring-1 ring-white/8">
                <ul className="divide-y divide-white/6">
                  {previouslyPlayedGames.map((game) => {
                    const winnerText =
                      game.winnerNames.length > 0 ? formatPlayerList(game.winnerNames) : '—';
                    return (
                      <li
                        key={`prev-${game.id}`}
                        className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 hover:bg-white/[0.025] transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                            <span className="font-semibold text-slate-100 truncate">
                              {game.players.map((p) => p.name).join(', ')}
                            </span>
                            <span className="text-slate-600" aria-hidden="true">
                              ·
                            </span>
                            <span
                              className={`text-xs font-medium ${
                                game.status === 'manually_ended'
                                  ? 'text-amber-300'
                                  : 'text-emerald-400'
                              }`}
                            >
                              {game.status === 'manually_ended' ? 'Manually Ended' : 'Completed'}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-400 tabular-nums">
                            {formatShortDate(game.createdAt)} · Round {game.rounds.length} · Winner:{' '}
                            <span className="text-amber-300 font-medium">{winnerText}</span>
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onOpenGame(game.id)}
                            className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-white/8 px-3.5 text-xs font-semibold text-slate-100 hover:bg-white/14 transition-colors whitespace-nowrap"
                          >
                            Open
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDeleteGame(game)}
                            aria-label={`Delete previously played game from ${formatShortDate(game.createdAt)}`}
                            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-red-500/12 hover:text-red-400 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Required footer anchored at the absolute bottom of the home screen */}
      <footer className="mt-auto border-t border-white/6 py-6 text-center">
        <p className="text-sm text-slate-400">Developed with ❤️ by Yash</p>
      </footer>
    </div>
  );
}
