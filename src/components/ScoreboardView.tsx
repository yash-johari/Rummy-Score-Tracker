import {
  ArrowLeft,
  History,
  Plus,
  Flag,
  Trophy,
  Pencil,
  Volume2,
  VolumeX,
  Home,
} from 'lucide-react';
import type { GameRecord } from '../types';
import { formatPlayerList } from '../utils/announcements';
import { getActivePlayers, getRemainingPoints } from '../utils/gameLogic';

interface ScoreboardViewProps {
  game: GameRecord;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBackHome: () => void;
  onEditLimit: () => void;
  onEnterScores: () => void;
  onOpenHistory: () => void;
  onRequestEndGame: () => void;
  onOpenSummary: () => void;
  onNewGame: () => void;
}

export function ScoreboardView({
  game,
  soundEnabled,
  onToggleSound,
  onBackHome,
  onEditLimit,
  onEnterScores,
  onOpenHistory,
  onRequestEndGame,
  onOpenSummary,
  onNewGame,
}: ScoreboardViewProps) {
  const isOngoing = game.status === 'ongoing';
  const isManual = game.status === 'manually_ended';
  const activeCount = getActivePlayers(game.players).length;
  const winnerSet = new Set(game.winnerIds);

  // Use 2-column compact layout on mobile so 4 players fit effortlessly without scrolling
  const gridClass =
    game.players.length <= 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : game.players.length === 3
        ? 'grid-cols-2 lg:grid-cols-3'
        : game.players.length === 4
          ? 'grid-cols-2 lg:grid-cols-4'
          : 'grid-cols-2 lg:grid-cols-3';

  return (
    <div className="min-h-screen flex flex-col">
      {/* Compact Sticky Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/6 bg-[#0b0f17]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
          <button
            type="button"
            onClick={onBackHome}
            aria-label="Return to home screen"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-2 text-sm font-medium text-slate-300 hover:bg-white/6 hover:text-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Home</span>
          </button>

          <div className="flex items-center gap-2 sm:gap-4 text-xs sm:text-sm min-w-0">
            <span className="font-semibold text-slate-100 tabular-nums whitespace-nowrap">
              {isOngoing
                ? `Round ${game.currentRound}`
                : `${game.rounds.length} ${game.rounds.length === 1 ? 'Round' : 'Rounds'}`}
            </span>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={onEditLimit}
              disabled={isManual}
              aria-label={`Change game limit, currently ${game.maxPoints} points`}
              className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 py-1 font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                isManual
                  ? 'text-slate-400 cursor-default'
                  : 'bg-amber-500/12 text-amber-300 ring-1 ring-amber-500/25 hover:bg-amber-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300'
              }`}
            >
              <span>Limit {game.maxPoints}</span>
              {!isManual && <Pencil className="h-3 w-3 opacity-80" aria-hidden="true" />}
            </button>
            <span className="hidden sm:inline text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline text-slate-300 tabular-nums whitespace-nowrap">
              {activeCount} active
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-300 hover:bg-white/6 transition-colors shrink-0"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-emerald-400" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" />
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-3 pt-3.5 pb-24 sm:px-6 sm:pt-6 sm:pb-28">
        {/* Compact mobile meta strip */}
        <div className="mb-3 flex items-center justify-between gap-2 text-xs text-slate-400 sm:hidden">
          <span className="tabular-nums">
            {activeCount} of {game.players.length} active
          </span>
          <span>
            {isOngoing
              ? 'Tap Limit to edit threshold'
              : isManual
                ? 'Manually Ended'
                : 'Completed'}
          </span>
        </div>

        {/* Finished Game Banner */}
        {!isOngoing && (
          <div className="mb-4 flex flex-col gap-3 rounded-2xl bg-gradient-to-r from-amber-500/15 via-emerald-500/10 to-[#121927] p-4 ring-1 ring-amber-400/30 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
                <Trophy className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-amber-300">
                  {isManual ? 'Game Manually Ended' : 'Game Completed'}
                  {game.winnerNames.length > 1 ? ' · Joint Winners' : ' · Winner'}
                </p>
                <p className="text-base sm:text-lg font-semibold text-slate-50 truncate">
                  {formatPlayerList(game.winnerNames)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenSummary}
              className="min-h-[42px] rounded-xl bg-amber-500/20 px-4 py-2 text-sm font-semibold text-amber-200 ring-1 ring-amber-400/30 hover:bg-amber-500/30 transition-colors whitespace-nowrap shrink-0"
            >
              Final Standings
            </button>
          </div>
        )}

        {/* Main Scoreboard Grid */}
        <section
          aria-label="Players scoreboard"
          className={`grid ${gridClass} gap-3 sm:gap-4`}
        >
          {game.players.map((player) => {
            const isWinner = !isOngoing && winnerSet.has(player.id);
            const isElim = player.isEliminated && !isWinner;
            const remaining = getRemainingPoints(player.cumulativeScore, game.maxPoints);
            const ratio = Math.min(1, Math.max(0, player.cumulativeScore / game.maxPoints));
            const dangerNear = !isElim && !isWinner && ratio >= 0.75;

            const cardBg = isWinner
              ? 'bg-gradient-to-b from-amber-500/14 to-[#121927] ring-amber-400/45'
              : isElim
                ? 'bg-gradient-to-b from-red-950/30 to-[#111520] ring-red-500/35'
                : 'bg-gradient-to-b from-[#151e30] to-[#111827] ring-white/10';

            const barColor = isWinner
              ? 'bg-gradient-to-r from-amber-400 to-emerald-400'
              : isElim
                ? 'bg-red-500'
                : dangerNear
                  ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                  : 'bg-emerald-500';

            const statusLabel = isWinner
              ? game.winnerNames.length > 1
                ? 'Joint Winner'
                : 'Winner'
              : isElim
                ? 'Eliminated'
                : 'Active';

            const statusTextClass = isWinner
              ? 'text-amber-300'
              : isElim
                ? 'text-red-400'
                : 'text-emerald-400';

            return (
              <article
                key={player.id}
                data-testid={`player-card-${player.name.toLowerCase().replace(/\s+/g, '-')}`}
                className={`flex flex-col justify-between rounded-2xl p-3.5 sm:p-5 ring-1 transition-all duration-200 ${cardBg}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2
                      className={`text-base sm:text-lg font-semibold leading-tight truncate ${
                        isElim ? 'text-slate-300' : 'text-slate-50'
                      }`}
                    >
                      {player.name}
                    </h2>
                    {isWinner && (
                      <Trophy
                        className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-amber-400"
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  <p className={`mt-1 text-xs font-medium ${statusTextClass}`}>
                    {statusLabel}
                    {isElim && player.eliminatedAtRound ? ` · R${player.eliminatedAtRound}` : ''}
                  </p>

                  {/* Primary Score */}
                  <div className="mt-3 sm:mt-4 flex items-baseline gap-1.5 tabular-nums">
                    <span
                      className={`text-2xl sm:text-4xl font-bold tracking-tight ${
                        isWinner
                          ? 'text-amber-200'
                          : isElim
                            ? 'text-red-300'
                            : 'text-slate-50'
                      }`}
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {player.cumulativeScore}
                    </span>
                    <span className="text-xs sm:text-sm font-medium text-slate-400">
                      / {game.maxPoints}
                    </span>
                  </div>
                </div>

                {/* Progress Bar & Remaining */}
                <div className="mt-3 sm:mt-4">
                  <div
                    className="h-2 w-full overflow-hidden rounded-full bg-white/8"
                    role="progressbar"
                    aria-valuenow={player.cumulativeScore}
                    aria-valuemin={0}
                    aria-valuemax={game.maxPoints}
                    aria-label={`${player.name} score progress`}
                  >
                    <div
                      className={`h-full origin-left rounded-full transition-transform duration-300 ease-out ${barColor}`}
                      style={{ transform: `scaleX(${ratio})` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-slate-400 tabular-nums">
                    {isElim
                      ? `${player.cumulativeScore - game.maxPoints >= 0 ? `${player.cumulativeScore} pts · Out` : 'Out'}`
                      : `${remaining} ${remaining === 1 ? 'point' : 'points'} remaining`}
                  </p>
                </div>
              </article>
            );
          })}
        </section>

        {/* Subtle desktop helper note */}
        <p className="mt-6 hidden text-center text-xs text-slate-500 sm:block tabular-nums">
          {game.rounds.length === 0
            ? 'No rounds recorded yet. Tap Enter Round Scores to log the first round.'
            : `${game.rounds.length} completed ${game.rounds.length === 1 ? 'round' : 'rounds'} saved locally.`}
        </p>
      </main>

      {/* Fixed Bottom Action Bar (<= 15% of mobile viewport height) */}
      <nav
        aria-label="Scoreboard actions"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-white/8 bg-[#0b0f17]/92 backdrop-blur-md pb-safe"
      >
        <div className="mx-auto max-w-6xl px-3 pt-2.5 sm:px-6">
          {isOngoing ? (
            <div className="grid grid-cols-[1fr_auto_auto] gap-2 sm:flex sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={onEnterScores}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 sm:px-7 text-sm font-semibold text-white shadow-lg shadow-emerald-950/40 hover:bg-emerald-500 active:scale-[0.98] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                <span>Enter Round Scores</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenHistory}
                  aria-label="Round History"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-white/8 px-3.5 sm:px-5 text-sm font-medium text-slate-100 hover:bg-white/14 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
                >
                  <History className="h-4 w-4 text-slate-300" aria-hidden="true" />
                  <span className="hidden sm:inline">Round History</span>
                </button>
                <button
                  type="button"
                  onClick={onRequestEndGame}
                  aria-label="End Game"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-red-500/14 px-3.5 sm:px-5 text-sm font-medium text-red-300 ring-1 ring-red-500/25 hover:bg-red-500/24 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                >
                  <Flag className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">End Game</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-white/8 px-3 sm:px-5 text-sm font-medium text-slate-100 hover:bg-white/14 transition-colors whitespace-nowrap"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>Home</span>
              </button>
              <button
                type="button"
                onClick={onOpenHistory}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-white/8 px-3 sm:px-5 text-sm font-medium text-slate-100 hover:bg-white/14 transition-colors whitespace-nowrap"
              >
                <History className="h-4 w-4" aria-hidden="true" />
                <span>History</span>
              </button>
              <button
                type="button"
                onClick={onNewGame}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 sm:px-6 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors whitespace-nowrap"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>New Game</span>
              </button>
            </div>
          )}
        </div>
      </nav>
    </div>
  );
}
