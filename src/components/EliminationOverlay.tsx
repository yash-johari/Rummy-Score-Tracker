import { useEffect, useMemo, useRef } from 'react';
import { Skull } from 'lucide-react';
import type { EliminationQueueItem } from '../types';

interface EliminationOverlayProps {
  item: EliminationQueueItem;
  remainingCount: number;
  onDismiss: () => void;
}

const AUTO_ADVANCE_MS = 4200;

export function EliminationOverlay({
  item,
  remainingCount,
  onDismiss,
}: EliminationOverlayProps) {
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      onDismissRef.current();
    }, AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [item.playerId]);

  const embers = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        id: i,
        left: `${6 + ((i * 19) % 88)}%`,
        bottom: `${-2 + ((i * 7) % 18)}%`,
        size: 5 + (i % 4) * 3,
        dur: `${1.8 + (i % 5) * 0.4}s`,
        delay: `${(i % 6) * 0.25}s`,
        drift: `${i % 2 === 0 ? 1 : -1}${12 + (i % 5) * 8}px`,
      })),
    []
  );

  const smokePuffs = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        id: i,
        left: `${10 + i * 16}%`,
        size: 130 + (i % 3) * 45,
        dur: `${3.0 + (i % 3) * 0.6}s`,
        delay: `${i * 0.28}s`,
        drift: `${i % 2 === 0 ? '-' : ''}${20 + i * 6}px`,
      })),
    []
  );

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-live="assertive"
      aria-label={`${item.playerName} eliminated`}
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden bg-black/84 p-6 backdrop-blur-md animate-fade-in"
      onClick={onDismiss}
    >
      {/* Red flashing glow layer */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(220,38,38,0.55)_0%,rgba(127,29,29,0.28)_42%,transparent_75%)] animate-elim-flash"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 ring-inset ring-[10px] ring-red-600/35 animate-elim-flash"
        aria-hidden="true"
      />

      {/* Smoke layer */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {smokePuffs.map((s) => (
          <div
            key={s.id}
            className="absolute bottom-[-40px] rounded-full bg-red-950/55 blur-3xl animate-smoke-drift"
            style={
              {
                left: s.left,
                width: `${s.size}px`,
                height: `${s.size}px`,
                '--dur': s.dur,
                '--delay': s.delay,
                '--drift-x': s.drift,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Ember particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {embers.map((e) => (
          <span
            key={e.id}
            className="absolute rounded-full bg-gradient-to-t from-red-600 via-orange-400 to-amber-200 animate-ember-rise"
            style={
              {
                left: e.left,
                bottom: e.bottom,
                width: `${e.size}px`,
                height: `${e.size}px`,
                '--dur': e.dur,
                '--delay': e.delay,
                '--drift-x': e.drift,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Main Content */}
      <div
        className="relative z-10 max-w-lg text-center animate-elim-shake"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-red-600/25 text-red-400 ring-2 ring-red-500/60 shadow-[0_0_50px_rgba(239,68,68,0.55)]">
          <Skull className="h-10 w-10" aria-hidden="true" />
        </div>

        <p className="mt-5 text-sm font-semibold tracking-wider text-red-400 uppercase">
          Eliminated
        </p>

        <h2
          className="mt-2 text-4xl sm:text-6xl font-bold text-white drop-shadow-[0_0_24px_rgba(239,68,68,0.75)] break-words"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {item.playerName}
        </h2>

        <p className="mt-3 text-base sm:text-lg font-medium text-red-200 tabular-nums">
          {item.finalScore} / {item.maxPoints} points
        </p>

        <p className="mt-5 text-lg sm:text-xl font-medium text-slate-100 leading-relaxed max-w-md mx-auto">
          &ldquo;{item.message}&rdquo;
        </p>

        <button
          type="button"
          onClick={onDismiss}
          className="mt-8 inline-flex min-h-[48px] items-center justify-center rounded-2xl bg-red-600/90 px-8 text-sm font-semibold text-white ring-1 ring-red-400/50 hover:bg-red-500 transition-colors"
        >
          {remainingCount > 1 ? `Next (${remainingCount - 1} more)` : 'Continue'}
        </button>

        {/* Auto-advance visual bar */}
        <div className="mx-auto mt-4 h-1 w-44 overflow-hidden rounded-full bg-white/15">
          <div
            key={item.playerId}
            className="h-full origin-left bg-red-400"
            style={{
              animation: `progress-bar ${AUTO_ADVANCE_MS}ms linear both`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
