import { useState } from 'react';
import { ArrowLeft, Plus, X, Check, RotateCcw } from 'lucide-react';
import type { CardEntry, CardRank, GameRecord } from '../types';
import {
  CARD_RANKS,
  calculateCardsTotal,
  createCardEntry,
  getActivePlayers,
  getCardPoints,
} from '../utils/gameLogic';
import { playCardTap } from '../utils/sound';

interface ScoreEntryViewProps {
  game: GameRecord;
  soundEnabled: boolean;
  onCancel: () => void;
  onFinalise: (cardsByPlayerId: Record<string, CardEntry[]>) => void;
}

export function ScoreEntryView({
  game,
  soundEnabled,
  onCancel,
  onFinalise,
}: ScoreEntryViewProps) {
  const activePlayers = getActivePlayers(game.players);
  const [cardsByPlayer, setCardsByPlayer] = useState<Record<string, CardEntry[]>>(() => {
    const init: Record<string, CardEntry[]> = {};
    activePlayers.forEach((p) => {
      init[p.id] = [];
    });
    return init;
  });

  // Tracks which player's quick-add card tray is expanded
  const [pickerPlayerId, setPickerPlayerId] = useState<string | null>(
    activePlayers[0]?.id ?? null
  );
  const [showReview, setShowReview] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAddCard = (playerId: string, rank: CardRank) => {
    playCardTap(soundEnabled);
    setCardsByPlayer((prev) => ({
      ...prev,
      [playerId]: [...(prev[playerId] ?? []), createCardEntry(rank)],
    }));
  };

  const handleRemoveCard = (playerId: string, cardId: string) => {
    playCardTap(soundEnabled);
    setCardsByPlayer((prev) => ({
      ...prev,
      [playerId]: (prev[playerId] ?? []).filter((c) => c.id !== cardId),
    }));
  };

  const handleClearPlayer = (playerId: string) => {
    playCardTap(soundEnabled);
    setCardsByPlayer((prev) => ({
      ...prev,
      [playerId]: [],
    }));
  };

  const handleConfirmFinalise = () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    onFinalise(cardsByPlayer);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-white/6 bg-[#0b0f17]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl px-2 text-sm font-medium text-slate-300 hover:bg-white/6 hover:text-slate-50 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back</span>
          </button>

          <div className="text-center">
            <h1
              className="text-base sm:text-lg font-semibold text-slate-50 tabular-nums"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Round {game.currentRound} Scores
            </h1>
          </div>

          <span className="text-xs font-medium text-slate-400 tabular-nums whitespace-nowrap">
            Limit {game.maxPoints}
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pt-4 pb-28 sm:px-6 sm:pt-6">
        <p className="mb-4 text-xs sm:text-sm text-slate-400">
          Tap <span className="text-emerald-300 font-semibold">+</span> to add each player&apos;s
          remaining cards. Empty hands count as <span className="text-slate-200 font-medium">0 points</span>.
        </p>

        <div className="space-y-4">
          {activePlayers.map((player) => {
            const cards = cardsByPlayer[player.id] ?? [];
            const roundTotal = calculateCardsTotal(cards);
            const projected = player.cumulativeScore + roundTotal;
            const willEliminate = projected >= game.maxPoints;
            const isPickerOpen = pickerPlayerId === player.id;

            return (
              <section
                key={player.id}
                aria-label={`${player.name} card entry`}
                className={`rounded-2xl bg-[#121927] p-4 sm:p-5 ring-1 transition-colors ${
                  willEliminate
                    ? 'ring-red-500/40'
                    : isPickerOpen
                      ? 'ring-emerald-500/40'
                      : 'ring-white/8'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-lg font-semibold text-slate-50 truncate">
                      {player.name}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
                      Current: {player.cumulativeScore} · Projected:{' '}
                      <span
                        className={`font-semibold ${
                          willEliminate ? 'text-red-400' : 'text-slate-200'
                        }`}
                      >
                        {projected}
                        {willEliminate ? ' (Eliminated)' : ''}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {cards.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleClearPlayer(player.id)}
                        aria-label={`Clear all cards for ${player.name}`}
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-white/8 hover:text-slate-100 transition-colors"
                      >
                        <RotateCcw className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setPickerPlayerId((curr) => (curr === player.id ? null : player.id))
                      }
                      aria-expanded={isPickerOpen}
                      aria-label={`Add card for ${player.name}`}
                      className={`inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${
                        isPickerOpen
                          ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/40'
                          : 'bg-emerald-600/20 text-emerald-300 ring-1 ring-emerald-500/35 hover:bg-emerald-600/30'
                      }`}
                    >
                      <Plus className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
                      <span>Card</span>
                    </button>
                  </div>
                </div>

                {/* Entered Card Tiles Area */}
                <div className="mt-3.5 min-h-[54px] rounded-xl bg-[#0b101b] p-2.5 ring-1 ring-white/6">
                  {cards.length === 0 ? (
                    <div className="flex h-[34px] items-center justify-center text-xs text-slate-500">
                      No cards added (0 pts)
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {cards.map((card, idx) => (
                        <div
                          key={card.id}
                          className="animate-card-pop group inline-flex items-center gap-1.5 rounded-lg bg-slate-100 pl-2.5 pr-1 py-1 text-slate-950 shadow-sm"
                        >
                          <span className="text-sm font-bold leading-none">{card.rank}</span>
                          <span className="text-[11px] font-medium text-slate-500 tabular-nums leading-none">
                            ({card.points})
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveCard(player.id, card.id)}
                            aria-label={`Remove card ${card.rank} (#${idx + 1}) from ${player.name}`}
                            className="ml-0.5 flex h-6 w-6 items-center justify-center rounded-md text-slate-500 hover:bg-red-100 hover:text-red-700 transition-colors"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Expandable Card Rank Picker */}
                {isPickerOpen && (
                  <div className="mt-3 rounded-xl bg-[#172133] p-3 ring-1 ring-emerald-500/20 animate-fade-in">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-medium text-emerald-300">
                        Tap cards to add to {player.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPickerPlayerId(null)}
                        className="text-xs font-medium text-slate-400 hover:text-slate-100 px-2 py-1"
                      >
                        Done
                      </button>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-7 md:grid-cols-13">
                      {CARD_RANKS.map((rank) => {
                        const pts = getCardPoints(rank);
                        const isFace = rank === 'J' || rank === 'Q' || rank === 'K' || rank === 'A';
                        return (
                          <button
                            key={rank}
                            type="button"
                            onClick={() => handleAddCard(player.id, rank)}
                            aria-label={`Add ${rank} (${pts} ${pts === 1 ? 'point' : 'points'}) to ${player.name}`}
                            className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${
                              isFace
                                ? 'bg-amber-400/12 text-amber-200 ring-1 ring-amber-400/25 hover:bg-amber-400/22'
                                : 'bg-white/7 text-slate-100 ring-1 ring-white/10 hover:bg-white/15'
                            }`}
                          >
                            <span className="text-base font-bold leading-none">{rank}</span>
                            <span className="mt-1 text-[10px] text-slate-300/85 tabular-nums leading-none">
                              {pts}pt
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Player Round Total */}
                <div className="mt-3 flex items-center justify-between border-t border-white/6 pt-2.5 text-sm">
                  <span className="text-slate-400">
                    {cards.length} {cards.length === 1 ? 'card' : 'cards'}
                  </span>
                  <div className="flex items-baseline gap-1.5 tabular-nums">
                    <span className="text-xs text-slate-400">Round Total:</span>
                    <span
                      className={`text-xl font-bold ${
                        roundTotal === 0 ? 'text-emerald-400' : 'text-slate-50'
                      }`}
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {roundTotal}
                    </span>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </main>

      {/* Bottom Sticky Finalise CTA */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-white/8 bg-[#0b0f17]/94 px-4 pt-3 backdrop-blur-md pb-safe">
        <div className="mx-auto max-w-4xl">
          <button
            type="button"
            onClick={() => setShowReview(true)}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 text-base font-semibold tracking-wide text-white shadow-lg shadow-emerald-950/50 hover:bg-emerald-500 active:scale-[0.99] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          >
            <Check className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
            <span>FINALISE ROUND</span>
          </button>
        </div>
      </div>

      {/* Review Summary Modal before confirming */}
      {showReview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-fade-in"
          onClick={() => setShowReview(false)}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-round-title"
            className="flex max-h-[88vh] w-full max-w-lg flex-col rounded-2xl bg-[#131a29] ring-1 ring-white/12 shadow-2xl animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="border-b border-white/8 px-6 py-4">
              <h2
                id="review-round-title"
                className="text-xl font-semibold text-slate-50"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Review Round {game.currentRound}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Confirm everyone&apos;s cards and calculated points before updating the scoreboard.
              </p>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4">
              <ul className="divide-y divide-white/6">
                {activePlayers.map((player) => {
                  const cards = cardsByPlayer[player.id] ?? [];
                  const roundPts = calculateCardsTotal(cards);
                  const newScore = player.cumulativeScore + roundPts;
                  const eliminated = newScore >= game.maxPoints;

                  return (
                    <li key={player.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-100">{player.name}</p>
                          <p className="mt-1 text-xs text-slate-400 break-words">
                            {cards.length === 0
                              ? 'No cards (0 pts)'
                              : `Cards: ${cards.map((c) => c.rank).join(' + ')}`}
                          </p>
                        </div>
                        <div className="text-right tabular-nums shrink-0">
                          <p className="text-base font-bold text-slate-50">+{roundPts}</p>
                          <p
                            className={`text-xs ${
                              eliminated ? 'text-red-400 font-semibold' : 'text-slate-400'
                            }`}
                          >
                            {player.cumulativeScore} → {newScore}
                            {eliminated ? ' · Out' : ''}
                          </p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="flex flex-col-reverse gap-2.5 border-t border-white/8 px-6 py-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowReview(false)}
                className="min-h-[46px] rounded-xl bg-white/6 px-5 text-sm font-medium text-slate-200 hover:bg-white/12 transition-colors"
              >
                Go Back & Edit
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmFinalise}
                className="min-h-[46px] rounded-xl bg-emerald-600 px-6 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 transition-colors"
              >
                {isSubmitting ? 'Saving...' : 'Confirm & Finalise'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
