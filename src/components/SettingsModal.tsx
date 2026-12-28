import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Download,
  Upload,
  Volume2,
  VolumeX,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type { AppData } from '../types';
import { serializeAppDataForExport, validateImportedAppData } from '../utils/storage';
import { ConfirmModal } from './ConfirmModal';

interface SettingsModalProps {
  open: boolean;
  appData: AppData;
  onClose: () => void;
  onToggleSound: () => void;
  onImportData: (newData: AppData) => void;
}

export function SettingsModal({
  open,
  appData,
  onClose,
  onToggleSound,
  onImportData,
}: SettingsModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );
  const [pendingImport, setPendingImport] = useState<AppData | null>(null);

  useEffect(() => {
    if (!open) {
      setFeedback(null);
      setPendingImport(null);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !pendingImport) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, pendingImport, onClose]);

  if (!open) return null;

  const handleExport = () => {
    try {
      const json = serializeAppDataForExport(appData);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      anchor.href = url;
      anchor.download = `rummy-score-backup-${stamp}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setFeedback({
        type: 'success',
        message: 'Backup downloaded as JSON.',
      });
    } catch {
      setFeedback({
        type: 'error',
        message: 'Could not generate backup file. Please try again.',
      });
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        setFeedback({
          type: 'error',
          message: 'That file is not valid JSON.',
        });
        return;
      }

      const result = validateImportedAppData(parsed);
      if (!result.valid || !result.data) {
        setFeedback({
          type: 'error',
          message: result.error ?? 'Backup file format is invalid.',
        });
        return;
      }

      setFeedback(null);
      setPendingImport(result.data);
    } catch {
      setFeedback({
        type: 'error',
        message: 'Could not read the selected file.',
      });
    }
  };

  const handleConfirmImport = () => {
    if (!pendingImport) return;
    onImportData(pendingImport);
    setPendingImport(null);
    setFeedback({
      type: 'success',
      message: `Restored ${pendingImport.games.length} game(s) and ${pendingImport.savedPlayerNames.length} player name(s).`,
    });
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
        role="presentation"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-modal-title"
          className="w-full max-w-md rounded-2xl bg-[#131a29] p-6 ring-1 ring-white/10 shadow-2xl animate-scale-in"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-4 border-b border-white/8 pb-4">
            <h2
              id="settings-modal-title"
              className="text-xl font-semibold text-slate-50"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Settings & Backup
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close settings"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-white/5 hover:text-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-5 space-y-5">
            {/* Sound Toggle */}
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-100">Sound Effects</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Play chimes on eliminations, victories, and card taps.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={appData.preferences.soundEnabled}
                aria-label="Toggle sound effects"
                onClick={onToggleSound}
                className={`inline-flex min-h-[44px] min-w-[96px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  appData.preferences.soundEnabled
                    ? 'bg-emerald-600/20 text-emerald-300 ring-1 ring-emerald-500/40 hover:bg-emerald-600/30'
                    : 'bg-white/5 text-slate-300 ring-1 ring-white/10 hover:bg-white/10'
                }`}
              >
                {appData.preferences.soundEnabled ? (
                  <>
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    <span>On</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="h-4 w-4" aria-hidden="true" />
                    <span>Off</span>
                  </>
                )}
              </button>
            </div>

            <div className="border-t border-white/8 pt-5">
              <p className="text-sm font-semibold text-slate-100">Local Data Backup</p>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed tabular-nums">
                Currently stored on this device: {appData.games.length} saved{' '}
                {appData.games.length === 1 ? 'game' : 'games'} ·{' '}
                {appData.savedPlayerNames.length} saved{' '}
                {appData.savedPlayerNames.length === 1 ? 'player' : 'players'}.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleExport}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-white/8 px-4 py-2.5 text-sm font-medium text-slate-100 hover:bg-white/12 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <Download className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  <span>Export JSON</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-white/8 px-4 py-2.5 text-sm font-medium text-slate-100 hover:bg-white/12 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <Upload className="h-4 w-4 text-amber-400" aria-hidden="true" />
                  <span>Import JSON</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileChange}
                  className="sr-only"
                  aria-label="Import backup JSON file"
                />
              </div>

              {feedback && (
                <div
                  role="status"
                  className={`mt-4 flex items-start gap-2.5 rounded-xl p-3 text-xs leading-relaxed ${
                    feedback.type === 'success'
                      ? 'bg-emerald-500/12 text-emerald-200 ring-1 ring-emerald-500/25'
                      : 'bg-red-500/12 text-red-200 ring-1 ring-red-500/25'
                  }`}
                >
                  {feedback.type === 'success' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  )}
                  <span>{feedback.message}</span>
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              Done
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={pendingImport !== null}
        title="Replace existing data?"
        description={
          <>
            Importing this backup will replace your current{' '}
            <strong className="text-slate-100">{appData.games.length}</strong> saved{' '}
            {appData.games.length === 1 ? 'game' : 'games'} with{' '}
            <strong className="text-slate-100">{pendingImport?.games.length ?? 0}</strong>{' '}
            {pendingImport?.games.length === 1 ? 'game' : 'games'} and{' '}
            <strong className="text-slate-100">
              {pendingImport?.savedPlayerNames.length ?? 0}
            </strong>{' '}
            player {pendingImport?.savedPlayerNames.length === 1 ? 'name' : 'names'}. This cannot be
            undone.
          </>
        }
        confirmLabel="Replace Data"
        variant="warning"
        onConfirm={handleConfirmImport}
        onCancel={() => setPendingImport(null)}
      />
    </>
  );
}
