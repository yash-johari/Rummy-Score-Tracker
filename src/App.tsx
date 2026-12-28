import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AppData,
  CardEntry,
  EliminationQueueItem,
  GameRecord,
  ViewRoute,
  WinnerCelebrationState,
} from './types';
import {
  getEliminationAnnouncement,
  getWinnerAnnouncement,
} from './utils/announcements';
import {
  createNewGame,
  endGameManually,
  mergeSavedPlayerNames,
  submitRound,
  undoLastRound,
  updateGameLimit,
} from './utils/gameLogic';
import {
  playEliminationSound,
  playRoundSubmit,
  playVictorySound,
  unlockAudio,
} from './utils/sound';
import { loadAppData, saveAppData } from './utils/storage';
import { HomeView } from './components/HomeView';
import { NewGameView } from './components/NewGameView';
import { ScoreboardView } from './components/ScoreboardView';
import { ScoreEntryView } from './components/ScoreEntryView';
import { RoundHistoryView } from './components/RoundHistoryView';
import { SummaryView } from './components/SummaryView';
import { SettingsModal } from './components/SettingsModal';
import { EditLimitModal } from './components/EditLimitModal';
import { ConfirmModal } from './components/ConfirmModal';
import { EliminationOverlay } from './components/EliminationOverlay';
import { WinnerCelebrationOverlay } from './components/WinnerCelebrationOverlay';

export default function App() {
  const [appData, setAppData] = useState<AppData>(() => loadAppData());
  const [view, setView] = useState<ViewRoute>('home');
  const [activeGameId, setActiveGameId] = useState<string | null>(null);

  // Modals
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editLimitOpen, setEditLimitOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<GameRecord | null>(null);
  const [endGameConfirmOpen, setEndGameConfirmOpen] = useState(false);
  const [undoConfirmOpen, setUndoConfirmOpen] = useState(false);

  // Celebrations / sequential queues
  const [eliminationQueue, setEliminationQueue] = useState<EliminationQueueItem[]>([]);
  const [pendingWinner, setPendingWinner] = useState<WinnerCelebrationState | null>(null);
  const [activeWinner, setActiveWinner] = useState<WinnerCelebrationState | null>(null);

  const lastElimMsgIdxRef = useRef<number | null>(null);
  const lastWinMsgIdxRef = useRef<number | null>(null);

  // Unlock Web Audio cleanly on first user interaction
  useEffect(() => {
    const handleFirstGesture = () => unlockAudio();
    window.addEventListener('pointerdown', handleFirstGesture, { once: true, passive: true });
    window.addEventListener('keydown', handleFirstGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, []);

  // Persist every appData change to LocalStorage
  useEffect(() => {
    saveAppData(appData);
  }, [appData]);

  // Trigger elimination audio whenever a new elimination overlay becomes visible
  const currentElimination = eliminationQueue[0] ?? null;
  useEffect(() => {
    if (currentElimination) {
      playEliminationSound(appData.preferences.soundEnabled);
    }
  }, [currentElimination, appData.preferences.soundEnabled]);

  // Trigger victory audio when winner celebration displays
  useEffect(() => {
    if (activeWinner) {
      playVictorySound(appData.preferences.soundEnabled);
    }
  }, [activeWinner, appData.preferences.soundEnabled]);

  const activeGame =
    activeGameId !== null
      ? appData.games.find((g) => g.id === activeGameId) ?? null
      : null;

  const updateGameInStore = useCallback((updated: GameRecord) => {
    setAppData((prev) => ({
      ...prev,
      games: prev.games.map((g) => (g.id === updated.id ? updated : g)),
    }));
  }, []);

  const handleToggleSound = useCallback(() => {
    unlockAudio();
    setAppData((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        soundEnabled: !prev.preferences.soundEnabled,
      },
    }));
  }, []);

  const handleImportData = useCallback((newData: AppData) => {
    setAppData(newData);
    setActiveGameId(null);
    setView('home');
  }, []);

  const handleCreateGame = useCallback((playerNames: string[], maxPoints: number) => {
    unlockAudio();
    const newGame = createNewGame(playerNames, maxPoints);
    setAppData((prev) => ({
      ...prev,
      games: [newGame, ...prev.games],
      savedPlayerNames: mergeSavedPlayerNames(prev.savedPlayerNames, playerNames),
    }));
    setActiveGameId(newGame.id);
    setView('scoreboard');
  }, []);

  const handleOpenGame = useCallback(
    (gameId: string) => {
      const target = appData.games.find((g) => g.id === gameId);
      if (!target) return;
      setActiveGameId(gameId);
      setView('scoreboard');
    },
    [appData.games]
  );

  const handleConfirmDeleteGame = useCallback(() => {
    if (!deleteTarget) return;
    const idToDelete = deleteTarget.id;
    setAppData((prev) => ({
      ...prev,
      games: prev.games.filter((g) => g.id !== idToDelete),
    }));
    if (activeGameId === idToDelete) {
      setActiveGameId(null);
      setView('home');
    }
    setDeleteTarget(null);
  }, [deleteTarget, activeGameId]);

  const queueCelebrations = useCallback(
    (
      gameAfter: GameRecord,
      newlyEliminated: GameRecord['players'],
      didCompleteGame: boolean,
      isManualEnd: boolean
    ) => {
      const elimItems: EliminationQueueItem[] = newlyEliminated.map((p) => {
        const picked = getEliminationAnnouncement(p.name, lastElimMsgIdxRef.current);
        lastElimMsgIdxRef.current = picked.index;
        return {
          playerId: p.id,
          playerName: p.name,
          finalScore: p.cumulativeScore,
          maxPoints: gameAfter.maxPoints,
          message: picked.message,
        };
      });

      const winState: WinnerCelebrationState | null = didCompleteGame
        ? (() => {
            const picked = getWinnerAnnouncement(
              gameAfter.winnerNames,
              lastWinMsgIdxRef.current
            );
            lastWinMsgIdxRef.current = picked.index;
            return {
              winnerNames: gameAfter.winnerNames,
              isJoint: gameAfter.winnerNames.length > 1,
              isManualEnd,
              message: picked.message,
              gameId: gameAfter.id,
            };
          })()
        : null;

      if (elimItems.length > 0) {
        setEliminationQueue(elimItems);
        setPendingWinner(winState);
        setActiveWinner(null);
      } else if (winState) {
        setEliminationQueue([]);
        setPendingWinner(null);
        setActiveWinner(winState);
      }
    },
    []
  );

  const handleDismissElimination = useCallback(() => {
    setEliminationQueue((prev) => {
      const next = prev.slice(1);
      if (next.length === 0 && pendingWinner) {
        setActiveWinner(pendingWinner);
        setPendingWinner(null);
      }
      return next;
    });
  }, [pendingWinner]);

  const handleFinaliseRound = useCallback(
    (cardsByPlayerId: Record<string, CardEntry[]>) => {
      if (!activeGame) return;
      unlockAudio();

      const result = submitRound(activeGame, cardsByPlayerId);
      updateGameInStore(result.game);
      setView('scoreboard');

      if (result.newlyEliminated.length === 0 && !result.didCompleteGame) {
        playRoundSubmit(appData.preferences.soundEnabled);
      }

      queueCelebrations(
        result.game,
        result.newlyEliminated,
        result.didCompleteGame,
        false
      );
    },
    [activeGame, appData.preferences.soundEnabled, queueCelebrations, updateGameInStore]
  );

  const handleSaveNewLimit = useCallback(
    (newLimit: number) => {
      if (!activeGame) return;
      unlockAudio();
      setEditLimitOpen(false);
      if (newLimit === activeGame.maxPoints) return;

      const result = updateGameLimit(activeGame, newLimit);
      updateGameInStore(result.game);

      if (result.newlyEliminated.length > 0 || result.didCompleteGame) {
        queueCelebrations(
          result.game,
          result.newlyEliminated,
          result.didCompleteGame,
          false
        );
      }
    },
    [activeGame, queueCelebrations, updateGameInStore]
  );

  const handleConfirmEndGame = useCallback(() => {
    if (!activeGame) return;
    unlockAudio();
    setEndGameConfirmOpen(false);
    const ended = endGameManually(activeGame);
    updateGameInStore(ended);
    queueCelebrations(ended, [], true, true);
  }, [activeGame, queueCelebrations, updateGameInStore]);

  const handleConfirmUndoRound = useCallback(() => {
    if (!activeGame) return;
    unlockAudio();
    setUndoConfirmOpen(false);
    const restored = undoLastRound(activeGame);
    updateGameInStore(restored);
    setView('scoreboard');
  }, [activeGame, updateGameInStore]);

  const handleWinnerContinue = useCallback(() => {
    setActiveWinner(null);
    setPendingWinner(null);
    setView('summary');
  }, []);

  return (
    <div className="min-h-screen bg-transparent text-slate-100">
      {view === 'home' && (
        <HomeView
          games={appData.games}
          soundEnabled={appData.preferences.soundEnabled}
          onToggleSound={handleToggleSound}
          onOpenSettings={() => setSettingsOpen(true)}
          onNewGame={() => setView('new-game')}
          onOpenGame={handleOpenGame}
          onRequestDeleteGame={(game) => setDeleteTarget(game)}
        />
      )}

      {view === 'new-game' && (
        <NewGameView
          savedPlayerNames={appData.savedPlayerNames}
          onCancel={() => setView('home')}
          onCreateGame={handleCreateGame}
        />
      )}

      {view === 'scoreboard' && activeGame && (
        <ScoreboardView
          game={activeGame}
          soundEnabled={appData.preferences.soundEnabled}
          onToggleSound={handleToggleSound}
          onBackHome={() => setView('home')}
          onEditLimit={() => setEditLimitOpen(true)}
          onEnterScores={() => setView('enter-scores')}
          onOpenHistory={() => setView('history')}
          onRequestEndGame={() => setEndGameConfirmOpen(true)}
          onOpenSummary={() => setView('summary')}
          onNewGame={() => setView('new-game')}
        />
      )}

      {view === 'enter-scores' && activeGame && (
        <ScoreEntryView
          game={activeGame}
          soundEnabled={appData.preferences.soundEnabled}
          onCancel={() => setView('scoreboard')}
          onFinalise={handleFinaliseRound}
        />
      )}

      {view === 'history' && activeGame && (
        <RoundHistoryView
          game={activeGame}
          onBack={() => setView('scoreboard')}
          onRequestUndoLastRound={() => setUndoConfirmOpen(true)}
        />
      )}

      {view === 'summary' && activeGame && (
        <SummaryView
          game={activeGame}
          onNewGame={() => setView('new-game')}
          onBackHome={() => setView('home')}
          onOpenScoreboard={() => setView('scoreboard')}
          onOpenHistory={() => setView('history')}
        />
      )}

      {/* Fallback guard if active game was deleted while viewing */}
      {view !== 'home' && view !== 'new-game' && !activeGame && (
        <HomeView
          games={appData.games}
          soundEnabled={appData.preferences.soundEnabled}
          onToggleSound={handleToggleSound}
          onOpenSettings={() => setSettingsOpen(true)}
          onNewGame={() => setView('new-game')}
          onOpenGame={handleOpenGame}
          onRequestDeleteGame={(game) => setDeleteTarget(game)}
        />
      )}

      {/* Modals */}
      <SettingsModal
        open={settingsOpen}
        appData={appData}
        onClose={() => setSettingsOpen(false)}
        onToggleSound={handleToggleSound}
        onImportData={handleImportData}
      />

      {activeGame && (
        <EditLimitModal
          open={editLimitOpen}
          game={activeGame}
          onSave={handleSaveNewLimit}
          onClose={() => setEditLimitOpen(false)}
        />
      )}

      <ConfirmModal
        open={deleteTarget !== null}
        title="Delete saved game?"
        description={
          <>
            This will permanently remove the game with{' '}
            <strong className="text-slate-100">
              {deleteTarget?.players.map((p) => p.name).join(', ')}
            </strong>{' '}
            and all of its round history from this device.
          </>
        }
        confirmLabel="Delete Game"
        variant="danger"
        onConfirm={handleConfirmDeleteGame}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmModal
        open={endGameConfirmOpen}
        title="End this game now?"
        description={
          <>
            The player with the lowest cumulative score will win. If multiple players are tied for
            the lowest score, they will be declared joint winners. The game will be saved as{' '}
            <strong className="text-amber-300">Manually Ended</strong>.
          </>
        }
        confirmLabel="End Game"
        variant="warning"
        onConfirm={handleConfirmEndGame}
        onCancel={() => setEndGameConfirmOpen(false)}
      />

      <ConfirmModal
        open={undoConfirmOpen}
        title="Undo last round?"
        description={
          <>
            This will remove Round{' '}
            <strong className="text-slate-100">
              {activeGame?.rounds[activeGame.rounds.length - 1]?.roundNumber}
            </strong>
            , reverse all points added in that round, and restore previously active or eliminated
            player statuses.
          </>
        }
        confirmLabel="Undo Round"
        variant="warning"
        onConfirm={handleConfirmUndoRound}
        onCancel={() => setUndoConfirmOpen(false)}
      />

      {/* Full-Screen Sequential Elimination Overlay */}
      {currentElimination && (
        <EliminationOverlay
          item={currentElimination}
          remainingCount={eliminationQueue.length}
          onDismiss={handleDismissElimination}
        />
      )}

      {/* Full-Screen Winner Celebration Overlay */}
      {!currentElimination && activeWinner && (
        <WinnerCelebrationOverlay
          celebration={activeWinner}
          onContinue={handleWinnerContinue}
        />
      )}
    </div>
  );
}
