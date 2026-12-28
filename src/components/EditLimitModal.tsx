import { useEffect, useMemo, useState } from 'react';
import { X, ArrowRight } from 'lucide-react';
import type { GameRecord } from '../types';
import { PRESET_LIMITS, updateGameLimit, validateMaxPoints } from '../utils/gameLogic';

interface EditLimitModalProps {
  open: boolean;
  game: GameRecord;
  onSave: (newLimit: number) => void;
  onClose: () => void;
}

export function EditLimitModal({ open, game, onSave, onClose }: EditLimitModalProps) {
  const isInitialPreset = PRESET_LIMITS.includes(game.maxPoints);
  const [selectedPreset, setSelectedPreset] = useState<number | 'custom'>(
    isInitialPreset ? game.maxPoints : 'custom'
  );
  const [customValue, setCustomValue] = useState(
    isInitialPreset ? String(game.maxPoints) : String(game.maxPoints)
  );
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const preset = PRESET_LIMITS.includes(game.maxPoints);
    setSelectedPreset(preset ? game.maxPoints : 'custom');
    setCustomValue(String(game.maxPoints));
    setError('');
  }, [open, game.maxPoints]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const targetLimit =
    selectedPreset === 'custom' ? Number(customValue) : selectedPreset;

  const preview = useMemo(() => {
    if (!validateMaxPoints(targetLimit).isValid) return null;
    if (targetLimit === game.maxPoints) return null;
    return updateGameLimit(game, targetLimit);
  }, [game, targetLimit]);

  if (!open) return null;

  const handleSubmit = () => {
    const check = validateMaxPoints(targetLimit);
    if (!check.isValid) {
      setError(check.error);
      return;
    }
    onSave(targetLimit);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-limit-title"
        className="w-full max-w-md rounded-2xl bg-[#131a29] p-6 ring-1 ring-white/10 shadow-2xl animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="edit-limit-title"
              className="text-xl font-semibold text-slate-50"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Change Point Limit
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              All scores and round history stay preserved. Player statuses recalculate immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-slate-100 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {PRESET_LIMITS.map((preset) => {
            const active = selectedPreset === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setSelectedPreset(preset);
                  setCustomValue(String(preset));
                  setError('');
                }}
                className={`min-h-[48px] rounded-xl px-3 py-2 text-base font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  active
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-white/6 text-slate-200 hover:bg-white/10'
                }`}
              >
                {preset}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setSelectedPreset('custom');
              setError('');
            }}
            className={`min-h-[48px] rounded-xl px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
              selectedPreset === 'custom'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-white/6 text-slate-200 hover:bg-white/10'
            }`}
          >
            Custom
          </button>
        </div>

        {selectedPreset === 'custom' && (
          <div className="mt-4">
            <label
              htmlFor="edit-custom-limit"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Custom maximum points
            </label>
            <input
              id="edit-custom-limit"
              type="number"
              inputMode="numeric"
              min={10}
              max={10000}
              step={1}
              value={customValue}
              onChange={(e) => {
                setCustomValue(e.target.value);
                setError('');
              }}
              placeholder="e.g. 250"
              className="w-full min-h-[48px] rounded-xl bg-[#0b101b] px-4 text-base font-semibold text-slate-100 tabular-nums ring-1 ring-white/12 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400"
            />
          </div>
        )}

        {error && (
          <p role="alert" className="mt-3 text-xs font-medium text-red-400">
            {error}
          </p>
        )}

        {preview && (preview.newlyEliminated.length > 0 || preview.restoredPlayers.length > 0) && (
          <div className="mt-4 space-y-2 rounded-xl bg-[#0b101b] p-3.5 ring-1 ring-white/8 text-xs">
            <div className="flex items-center gap-2 text-slate-300 font-medium tabular-nums">
              <span>{game.maxPoints}</span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
              <span className="text-amber-300">{targetLimit} pts</span>
            </div>
            {preview.restoredPlayers.length > 0 && (
              <p className="text-emerald-300">
                Back in play: {preview.restoredPlayers.map((p) => p.name).join(', ')}
              </p>
            )}
            {preview.newlyEliminated.length > 0 && (
              <p className="text-red-300">
                Eliminated: {preview.newlyEliminated.map((p) => p.name).join(', ')}
              </p>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl bg-white/5 px-5 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="min-h-[44px] rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors"
          >
            Update Limit
          </button>
        </div>
      </div>
    </div>
  );
}
