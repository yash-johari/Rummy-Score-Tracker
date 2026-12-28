import { Trophy, Home, Plus, History, LayoutGrid } from 'lucide-react';
import type { GameRecord } from '../types';
import { formatPlayerList } from '../utils/announcements';
import { getFinalStandings } from '../utils/gameLogic';

interface SummaryViewProps {
  game: GameRecord;
  onNewGame: () => void;
  onBackHome: () => void;
  onOpenScoreboard: () => void;
  onOpenHistory: () => void;
}

export function SummaryView({
  game,
  onNewGame,
  onBackHome,
  onOpenScoreboard,
  onOpenHistory,
}: SummaryViewProps) {
  const standings = getFinalStandings(game);
  const winnerSet = new Set(game.winnerIds);
  const isManual = game.status === 'manually_ended';
  const isJoint = game.winnerNames.length > 1;

  return (
    <div className="min-h-screen flex flex-col">
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {/* Champion Banner */}
        <section className="rounded-3xl bg-gradient-to-b from-amber-500/18 via-emerald-950/25 to-[#121927] px-6 py-8 text-center ring-1 ring-amber-400/35 shadow-2xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40">
            <Trophy className="h-8 w-8" aria-hidden="true" />
          </div>

          <p className="mt-4 text-xs font-semibold text-amber-300">
            {isManual ? 'Manually Ended' : 'Final Result'} ·{' '}
            {isJoint ? 'Joint Champions' : 'Champion'}
          </p>

          <h1
            className="mt-2 text-3xl sm:text-4xl font-semibold text-slate-50"
            style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
          >
            {formatPlayerList(game.winnerNames)}
          </h1>

          <p className="mt-3 text-sm text-slate-300 tabular-nums">
            {game.rounds.length} {game.rounds.length === 1 ? 'round' : 'rounds'} played · Limit{' '}
            {game.maxPoints} pts
          </p>
        </section>

        {/* Final Leaderboard */}
        <section className="mt-7" aria-labelledby="leaderboard-heading">
          <h2
            id="leaderboard-heading"
            className="text-lg font-semibold text-slate-100 mb-3"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Final Leaderboard
          </h2>

          <div className="overflow-hidden rounded-2xl bg-[#121927] ring-1 ring-white/8">
            <ol className="divide-y divide-white/6">
              {standings.map((player, index) => {
                const isWinner = winnerSet.has(player.id);
                return (
                  <li
                    key={player.id}
                    className={`flex items-center justify-between gap-4 px-5 py-4 ${
                      isWinner ? 'bg-amber-500/[0.08]' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold tabular-nums ${
                          isWinner
                            ? 'bg-amber-400/20 text-amber-300'
                            : 'bg-white/6 text-slate-400'
                        }`}
                      >
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-base font-semibold text-slate-50 truncate">
                          {player.name}
                        </p>
                        <p
                          className={`text-xs ${
                            isWinner
                              ? 'text-amber-300'
                              : player.isEliminated
                                ? 'text-red-400'
                                : 'text-emerald-400'
                          }`}
                        >
                          {isWinner
                            ? isJoint
                              ? 'Joint Winner'
                              : 'Winner'
                            : player.isEliminated
                              ? 'Eliminated'
                              : 'Finished Active'}
                        </p>
                      </div>
                    </div>

                    <span
                      className="text-xl font-bold text-slate-50 tabular-nums shrink-0"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {player.cumulativeScore}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* Actions */}
        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={onNewGame}
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
            <span>Start New Game</span>
          </button>

          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-white/8 px-6 text-sm font-semibold text-slate-100 hover:bg-white/14 transition-colors"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Return Home</span>
          </button>

          <button
            type="button"
            onClick={onOpenScoreboard}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-white/5 px-5 text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-slate-100 transition-colors"
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            <span>View Scoreboard</span>
          </button>

          <button
            type="button"
            onClick={onOpenHistory}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-white/5 px-5 text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-slate-100 transition-colors"
          >
            <History className="h-4 w-4" aria-hidden="true" />
            <span>View Round History</span>
          </button>
        </div>
      </main>
    </div>
  );
}
