import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Users, Sparkles } from 'lucide-react';
import {
  PRESET_LIMITS,
  normalizePlayerName,
  validateMaxPoints,
  validatePlayerNames,
} from '../utils/gameLogic';

interface NewGameViewProps {
  savedPlayerNames: string[];
  onCancel: () => void;
  onCreateGame: (playerNames: string[], maxPoints: number) => void;
}

const PLAYER_COUNTS = [2, 3, 4, 5, 6] as const;

export function NewGameView({
  savedPlayerNames,
  onCancel,
  onCreateGame,
}: NewGameViewProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [playerCount, setPlayerCount] = useState<number>(4);
  const [names, setNames] = useState<string[]>(['', '', '', '']);
  const [nameErrors, setNameErrors] = useState<string[]>(['', '', '', '']);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  const [selectedPreset, setSelectedPreset] = useState<number | 'custom'>(100);
  const [customLimit, setCustomLimit] = useState<string>('250');
  const [limitError, setLimitError] = useState<string>('');

  const handleSelectCount = (count: number) => {
    setPlayerCount(count);
    setNames((prev) => {
      const next = prev.slice(0, count);
      while (next.length < count) next.push('');
      return next;
    });
    setNameErrors(Array.from({ length: count }, () => ''));
  };

  const handleNameChange = (idx: number, val: string) => {
    setNames((prev) => {
      const next = [...prev];
      next[idx] = val;
      return next;
    });
    setNameErrors((prev) => {
      const next = [...prev];
      next[idx] = '';
      return next;
    });
  };

  const handlePickSuggestion = (idx: number, suggestion: string) => {
    handleNameChange(idx, suggestion);
    setFocusedIndex(null);
  };

  const goNextFromStep2 = () => {
    const validation = validatePlayerNames(names);
    if (!validation.isValid) {
      setNameErrors(validation.errors);
      return;
    }
    setNames(validation.cleanedNames);
    setNameErrors(validation.errors);
    setStep(3);
  };

  const handleStartGame = () => {
    const nameValidation = validatePlayerNames(names);
    if (!nameValidation.isValid) {
      setNameErrors(nameValidation.errors);
      setStep(2);
      return;
    }
    const maxPts = selectedPreset === 'custom' ? Number(customLimit) : selectedPreset;
    const limitValidation = validateMaxPoints(maxPts);
    if (!limitValidation.isValid) {
      setLimitError(limitValidation.error);
      return;
    }
    onCreateGame(nameValidation.cleanedNames, maxPts);
  };

  const getSuggestionsForIndex = (idx: number): string[] => {
    const query = normalizePlayerName(names[idx]).toLowerCase();
    const usedByOthers = new Set(
      names
        .map((n, i) => (i === idx ? '' : normalizePlayerName(n).toLowerCase()))
        .filter(Boolean)
    );
    return savedPlayerNames
      .filter((saved) => !usedByOthers.has(saved.toLowerCase()))
      .filter((saved) => !query || saved.toLowerCase().includes(query))
      .slice(0, 6);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 border-b border-white/6 bg-[#0b0f17]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => (step === 1 ? onCancel() : setStep((step - 1) as 1 | 2))}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2.5 text-sm font-medium text-slate-300 hover:bg-white/6 hover:text-slate-50 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{step === 1 ? 'Home' : 'Back'}</span>
          </button>
          <span className="text-sm font-medium text-slate-400 tabular-nums">
            Step {step} of 3
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        {/* Progress bar */}
        <div className="mb-8 flex gap-2" aria-hidden="true">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                s <= step ? 'bg-emerald-500' : 'bg-white/10'
              }`}
            />
          ))}
        </div>

        {/* STEP 1: Number of Players */}
        {step === 1 && (
          <section className="animate-fade-in">
            <h1
              className="text-3xl font-semibold text-slate-50"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              How many players?
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Select between 2 and 6 players for this game.
            </p>

            <div className="mt-7 grid grid-cols-3 gap-3 sm:grid-cols-5">
              {PLAYER_COUNTS.map((count) => {
                const active = playerCount === count;
                return (
                  <button
                    key={count}
                    type="button"
                    onClick={() => handleSelectCount(count)}
                    className={`flex min-h-[88px] flex-col items-center justify-center rounded-2xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                      active
                        ? 'bg-emerald-600/20 text-emerald-200 ring-2 ring-emerald-500 shadow-lg shadow-emerald-950/40'
                        : 'bg-[#121927] text-slate-200 ring-1 ring-white/8 hover:bg-[#182133]'
                    }`}
                  >
                    <span className="text-3xl font-bold tabular-nums">{count}</span>
                    <span className="mt-1 text-xs text-slate-400">players</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <Users className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span className="tabular-nums">{playerCount} players selected</span>
              </div>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-7 py-3 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        {/* STEP 2: Player Names with Autocomplete */}
        {step === 2 && (
          <section className="animate-fade-in">
            <h1
              className="text-3xl font-semibold text-slate-50"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Player names
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Enter new names or pick saved players from previous games. Names are saved
              automatically.
            </p>

            <div className="mt-7 space-y-4">
              {names.map((value, idx) => {
                const suggestions = getSuggestionsForIndex(idx);
                const showDropdown = focusedIndex === idx && suggestions.length > 0;
                const err = nameErrors[idx];

                return (
                  <div key={idx} className="relative">
                    <label
                      htmlFor={`player-name-${idx}`}
                      className="block text-xs font-medium text-slate-300 mb-1.5"
                    >
                      Player {idx + 1}
                    </label>
                    <input
                      id={`player-name-${idx}`}
                      type="text"
                      autoComplete="off"
                      maxLength={24}
                      value={value}
                      onFocus={() => setFocusedIndex(idx)}
                      onBlur={() => {
                        // Short delay allows clicking a suggestion button before closing dropdown
                        setTimeout(() => {
                          setFocusedIndex((curr) => (curr === idx ? null : curr));
                        }, 150);
                      }}
                      onChange={(e) => handleNameChange(idx, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (idx < names.length - 1) {
                            document.getElementById(`player-name-${idx + 1}`)?.focus();
                          } else {
                            goNextFromStep2();
                          }
                        }
                      }}
                      placeholder={`Enter player ${idx + 1} name`}
                      className={`w-full min-h-[50px] rounded-xl bg-[#121927] px-4 text-base text-slate-50 placeholder:text-slate-500 transition-colors focus:outline-none ${
                        err
                          ? 'ring-2 ring-red-500/80'
                          : 'ring-1 ring-white/10 focus:ring-2 focus:ring-emerald-400'
                      }`}
                    />

                    {showDropdown && (
                      <ul
                        role="listbox"
                        aria-label={`Saved player suggestions for Player ${idx + 1}`}
                        className="absolute left-0 right-0 top-full z-20 mt-1.5 max-h-52 overflow-y-auto rounded-xl bg-[#192235] py-1.5 ring-1 ring-white/12 shadow-2xl"
                      >
                        {suggestions.map((suggestion) => (
                          <li key={suggestion}>
                            <button
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                handlePickSuggestion(idx, suggestion);
                              }}
                              className="flex w-full min-h-[42px] items-center justify-between px-4 py-2 text-left text-sm text-slate-100 hover:bg-emerald-500/15 hover:text-emerald-200 transition-colors"
                            >
                              <span>{suggestion}</span>
                              <span className="text-xs text-slate-400">Saved</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}

                    {err && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-red-400">
                        {err}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {savedPlayerNames.length > 0 && (
              <div className="mt-6">
                <p className="text-xs font-medium text-slate-400 mb-2">
                  Quick-fill saved players
                </p>
                <div className="flex flex-wrap gap-2">
                  {savedPlayerNames.map((saved) => {
                    const alreadyUsed = names.some(
                      (n) => normalizePlayerName(n).toLowerCase() === saved.toLowerCase()
                    );
                    return (
                      <button
                        key={saved}
                        type="button"
                        disabled={alreadyUsed}
                        onClick={() => {
                          const emptyIdx = names.findIndex((n) => !normalizePlayerName(n));
                          if (emptyIdx !== -1) {
                            handleNameChange(emptyIdx, saved);
                          }
                        }}
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-medium transition-colors ${
                          alreadyUsed
                            ? 'bg-emerald-600/15 text-emerald-300 opacity-75'
                            : 'bg-white/6 text-slate-200 hover:bg-white/12'
                        }`}
                      >
                        {alreadyUsed && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        <span>{saved}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-10 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={goNextFromStep2}
                className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-7 py-3 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        {/* STEP 3: Maximum Points */}
        {step === 3 && (
          <section className="animate-fade-in">
            <h1
              className="text-3xl font-semibold text-slate-50"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Maximum points
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Any player reaching or exceeding this total is automatically eliminated. You can
              always change it later.
            </p>

            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {PRESET_LIMITS.map((preset) => {
                const active = selectedPreset === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setSelectedPreset(preset);
                      setLimitError('');
                    }}
                    className={`flex min-h-[84px] flex-col items-center justify-center rounded-2xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                      active
                        ? 'bg-emerald-600/20 text-emerald-200 ring-2 ring-emerald-500'
                        : 'bg-[#121927] text-slate-200 ring-1 ring-white/8 hover:bg-[#182133]'
                    }`}
                  >
                    <span className="text-2xl font-bold tabular-nums">{preset}</span>
                    <span className="mt-0.5 text-xs text-slate-400">points</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setSelectedPreset('custom');
                  setLimitError('');
                }}
                className={`flex min-h-[84px] flex-col items-center justify-center rounded-2xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  selectedPreset === 'custom'
                    ? 'bg-emerald-600/20 text-emerald-200 ring-2 ring-emerald-500'
                    : 'bg-[#121927] text-slate-200 ring-1 ring-white/8 hover:bg-[#182133]'
                }`}
              >
                <span className="text-lg font-semibold">Custom</span>
                <span className="mt-0.5 text-xs text-slate-400">any limit</span>
              </button>
            </div>

            {selectedPreset === 'custom' && (
              <div className="mt-5">
                <label
                  htmlFor="custom-points-input"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Enter custom limit
                </label>
                <input
                  id="custom-points-input"
                  type="number"
                  inputMode="numeric"
                  min={10}
                  max={10000}
                  step={1}
                  value={customLimit}
                  onChange={(e) => {
                    setCustomLimit(e.target.value);
                    setLimitError('');
                  }}
                  placeholder="e.g. 250"
                  className="w-full min-h-[52px] rounded-xl bg-[#121927] px-4 text-lg font-semibold text-slate-50 tabular-nums ring-1 ring-white/10 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />
              </div>
            )}

            {limitError && (
              <p role="alert" className="mt-3 text-xs font-medium text-red-400">
                {limitError}
              </p>
            )}

            {/* Summary preview */}
            <div className="mt-7 rounded-2xl bg-[#121927] p-5 ring-1 ring-white/8">
              <p className="text-xs font-medium text-slate-400">Game Summary</p>
              <p className="mt-1.5 text-base font-semibold text-slate-100">
                {names.map((n) => normalizePlayerName(n)).join(', ')}
              </p>
              <p className="mt-1 text-sm text-slate-300 tabular-nums">
                {names.length} players · Elimination at{' '}
                <span className="font-semibold text-amber-300">
                  {selectedPreset === 'custom' ? customLimit || '—' : selectedPreset} points
                </span>
              </p>
            </div>

            <div className="mt-8 flex items-center justify-end">
              <button
                type="button"
                onClick={handleStartGame}
                className="inline-flex min-h-[54px] w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-8 py-3.5 text-base font-semibold text-white shadow-lg shadow-emerald-950/50 hover:bg-emerald-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Start Game</span>
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
