import { useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, Undo2, Clock } from 'lucide-react';
import type { GameRecord } from '../types';
import { formatTime } from '../utils/gameLogic';

interface RoundHistoryViewProps {
  game: GameRecord;
  onBack: () => void;
  onRequestUndoLastRound: () => void;
}

export function RoundHistoryView({
  game,
  onBack,
  onRequestUndoLastRound,
}: RoundHistoryViewProps) {
  const newestFirst = [...game.rounds].reverse();
  const [expandedRound, setExpandedRound] = useState<number | null>(
    newestFirst[0]?.roundNumber ?? null
  );

  const canUndo = game.rounds.length > 0 && game.status !== 'manually_ended';

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 border-b border-white/6 bg-[#0b0f17]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl px-2 text-sm font-medium text-slate-300 hover:bg-white/6 hover:text-slate-50 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Scoreboard</span>
          </button>

          <h1
            className="text-base sm:text-lg font-semibold text-slate-50"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Round History
          </h1>

          <span className="text-xs font-medium text-slate-400 tabular-nums whitespace-nowrap">
            {game.rounds.length} {game.rounds.length === 1 ? 'round' : 'rounds'}
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-5 pb-24 sm:px-6 sm:py-7">
        {canUndo && (
          <div className="mb-5 flex flex-col gap-3 rounded-2xl bg-[#121927] p-4 ring-1 ring-white/8 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-100">Made a mistake?</p>
              <p className="mt-0.5 text-xs text-slate-400">
                Undo Round {game.rounds[game.rounds.length - 1].roundNumber} to restore previous
                scores and player statuses.
              </p>
            </div>
            <button
              type="button"
              onClick={onRequestUndoLastRound}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-amber-500/16 px-4 text-sm font-semibold text-amber-200 ring-1 ring-amber-400/30 hover:bg-amber-500/26 transition-colors whitespace-nowrap shrink-0"
            >
              <Undo2 className="h-4 w-4" aria-hidden="true" />
              <span>Undo Last Round</span>
            </button>
          </div>
        )}

        {game.rounds.length === 0 ? (
          <div className="rounded-2xl bg-[#121927] px-6 py-12 text-center ring-1 ring-white/8">
            <Clock className="mx-auto h-8 w-8 text-slate-500" aria-hidden="true" />
            <p className="mt-3 text-base font-medium text-slate-200">No rounds played yet</p>
            <p className="mt-1 text-sm text-slate-400">
              Completed rounds and their exact card breakdowns will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {newestFirst.map((round) => {
              const isExpanded = expandedRound === round.roundNumber;
              const elimCount = round.eliminatedPlayerIds.length;

              return (
                <article
                  key={round.roundNumber}
                  className="overflow-hidden rounded-2xl bg-[#121927] ring-1 ring-white/8"
                >
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() =>
                      setExpandedRound((curr) =>
                        curr === round.roundNumber ? null : round.roundNumber
                      )
                    }
                    className="flex w-full min-h-[64px] items-center justify-between gap-4 px-4 py-3.5 text-left hover:bg-white/[0.03] transition-colors sm:px-5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-base font-semibold text-slate-50 tabular-nums">
                          Round {round.roundNumber}
                        </span>
                        <span className="text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs text-slate-400 tabular-nums">
                          {formatTime(round.timestamp)}
                        </span>
                        {elimCount > 0 && (
                          <>
                            <span className="text-slate-600" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-xs font-medium text-red-400">
                              {elimCount} eliminated
                            </span>
                          </>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-400 truncate tabular-nums">
                        {round.entries
                          .filter((e) => !e.wasAlreadyEliminated)
                          .map((e) => `${e.playerName}: +${e.roundPoints}`)
                          .join(' · ')}
                      </p>
                    </div>

                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400">
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="border-t border-white/6 bg-[#0d1320] px-4 py-4 sm:px-5">
                      <ul className="divide-y divide-white/6">
                        {round.entries.map((entry) => (
                          <li
                            key={entry.playerId}
                            className="py-3 first:pt-0 last:pb-0 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`text-sm font-semibold ${
                                    entry.wasAlreadyEliminated
                                      ? 'text-slate-500'
                                      : 'text-slate-100'
                                  }`}
                                >
                                  {entry.playerName}
                                </span>
                                {entry.wasEliminatedThisRound && (
                                  <span className="text-xs font-medium text-red-400">
                                    Eliminated
                                  </span>
                                )}
                                {entry.wasAlreadyEliminated && (
                                  <span className="text-xs text-slate-500">
                                    Already out
                                  </span>
                                )}
                              </div>

                              {!entry.wasAlreadyEliminated && (
                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                  {entry.cards.length === 0 ? (
                                    <span className="text-xs text-emerald-400">
                                      No cards (0 pts)
                                    </span>
                                  ) : (
                                    entry.cards.map((card) => (
                                      <span
                                        key={card.id}
                                        className="inline-flex items-center gap-1 rounded-md bg-slate-100/95 px-2 py-0.5 text-xs font-bold text-slate-900 tabular-nums"
                                      >
                                        <span>{card.rank}</span>
                                        <span className="font-medium text-slate-500">
                                          ({card.points})
                                        </span>
                                      </span>
                                    ))
                                  )}
                                </div>
                              )}
                            </div>

                            <div className="flex items-baseline gap-3 tabular-nums sm:text-right shrink-0">
                              {!entry.wasAlreadyEliminated && (
                                <span className="text-sm font-semibold text-amber-300">
                                  +{entry.roundPoints} pts
                                </span>
                              )}
                              <span className="text-xs text-slate-400">
                                Total:{' '}
                                <strong className="text-sm text-slate-100">
                                  {entry.scoreAfter}
                                </strong>
                              </span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
