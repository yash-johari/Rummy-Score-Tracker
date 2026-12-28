import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCardsTotal,
  createCardEntry,
  createNewGame,
  endGameManually,
  getCardPoints,
  getFinalStandings,
  submitRound,
  undoLastRound,
  updateGameLimit,
  validateMaxPoints,
  validatePlayerNames,
} from './gameLogic';
import {
  ELIMINATION_TEMPLATES,
  WINNER_TEMPLATES,
  getEliminationAnnouncement,
  getWinnerAnnouncement,
} from './announcements';
import { validateImportedAppData } from './storage';

test('card point values match Rummy rules', () => {
  assert.equal(getCardPoints('A'), 1);
  assert.equal(getCardPoints('2'), 2);
  assert.equal(getCardPoints('5'), 5);
  assert.equal(getCardPoints('7'), 7);
  assert.equal(getCardPoints('8'), 8);
  assert.equal(getCardPoints('10'), 10);
  assert.equal(getCardPoints('J'), 10);
  assert.equal(getCardPoints('Q'), 10);
  assert.equal(getCardPoints('K'), 10);
});

test('card entry totals match examples and empty hand is 0', () => {
  assert.equal(calculateCardsTotal([]), 0);
  assert.equal(
    calculateCardsTotal([createCardEntry('8'), createCardEntry('2'), createCardEntry('K')]),
    20
  );
  assert.equal(
    calculateCardsTotal([createCardEntry('A'), createCardEntry('5'), createCardEntry('Q')]),
    16
  );
  assert.equal(
    calculateCardsTotal([createCardEntry('10'), createCardEntry('3'), createCardEntry('7')]),
    20
  );
});

test('validatePlayerNames rejects empty and duplicate names case-insensitively', () => {
  const empty = validatePlayerNames(['Alice', '   ']);
  assert.equal(empty.isValid, false);
  assert.equal(empty.errors[0], '');
  assert.ok(empty.errors[1].length > 0);

  const dup = validatePlayerNames(['Yash', 'Rohan', ' yash ']);
  assert.equal(dup.isValid, false);
  assert.ok(dup.errors[0].includes('Duplicate'));
  assert.equal(dup.errors[1], '');
  assert.ok(dup.errors[2].includes('Duplicate'));

  const ok = validatePlayerNames(['Yash', 'Rohan', 'Priya', 'Kabir']);
  assert.equal(ok.isValid, true);
  assert.deepEqual(ok.cleanedNames, ['Yash', 'Rohan', 'Priya', 'Kabir']);
});

test('validateMaxPoints enforces valid integer range', () => {
  assert.equal(validateMaxPoints(100).isValid, true);
  assert.equal(validateMaxPoints(9).isValid, false);
  assert.equal(validateMaxPoints(100.5).isValid, false);
  assert.equal(validateMaxPoints(20000).isValid, false);
});

test('elimination boundary: 99 active, 100 eliminated, 120 eliminated', () => {
  const game = createNewGame(['Alice', 'Bob', 'Cara'], 100);
  const [alice, bob, cara] = game.players;

  const r1 = submitRound(game, {
    [alice.id]: [
      createCardEntry('K'),
      createCardEntry('K'),
      createCardEntry('K'),
      createCardEntry('K'),
      createCardEntry('K'),
      createCardEntry('K'),
      createCardEntry('K'),
      createCardEntry('K'),
      createCardEntry('K'),
      createCardEntry('9'),
    ], // 99
    [bob.id]: Array.from({ length: 10 }, () => createCardEntry('K')), // 100
    [cara.id]: Array.from({ length: 12 }, () => createCardEntry('Q')), // 120
  });

  const aAfter = r1.game.players.find((p) => p.id === alice.id)!;
  const bAfter = r1.game.players.find((p) => p.id === bob.id)!;
  const cAfter = r1.game.players.find((p) => p.id === cara.id)!;

  assert.equal(aAfter.cumulativeScore, 99);
  assert.equal(aAfter.isEliminated, false);
  assert.equal(bAfter.cumulativeScore, 100);
  assert.equal(bAfter.isEliminated, true);
  assert.equal(cAfter.cumulativeScore, 120);
  assert.equal(cAfter.isEliminated, true);

  assert.equal(r1.newlyEliminated.length, 2);
  assert.equal(r1.didCompleteGame, true);
  assert.equal(r1.game.status, 'completed');
  assert.deepEqual(r1.game.winnerNames, ['Alice']);
});

test('changing game limit restores eliminated players and eliminates active players without deleting scores', () => {
  let game = createNewGame(['Alice', 'Bob', 'Cara'], 100);
  const [alice, bob, cara] = game.players;

  game = submitRound(game, {
    [alice.id]: [], // 0
    [bob.id]: Array.from({ length: 10 }, () => createCardEntry('K')).concat(createCardEntry('5')), // 105
    [cara.id]: Array.from({ length: 15 }, () => createCardEntry('10')), // 150
  }).game;

  // Raise limit to 200 -> everyone active again, game ongoing again
  const raised = updateGameLimit(game, 200);
  assert.equal(raised.game.status, 'ongoing');
  assert.equal(raised.restoredPlayers.length, 2);
  assert.equal(raised.game.players.find((p) => p.id === bob.id)!.cumulativeScore, 105);
  assert.equal(raised.game.players.find((p) => p.id === bob.id)!.isEliminated, false);
  assert.equal(raised.game.players.find((p) => p.id === cara.id)!.cumulativeScore, 150);
  assert.equal(raised.game.players.find((p) => p.id === cara.id)!.isEliminated, false);
  assert.equal(raised.game.rounds.length, 1);

  // Lower limit to 100 -> Bob and Cara eliminated again, Alice wins
  const lowered = updateGameLimit(raised.game, 100);
  assert.equal(lowered.newlyEliminated.length, 2);
  assert.equal(lowered.game.status, 'completed');
  assert.deepEqual(lowered.game.winnerNames, ['Alice']);
  assert.equal(lowered.game.rounds.length, 1);
});

test('undo last round restores scores, eliminations, and completed status', () => {
  let game = createNewGame(['Alice', 'Bob', 'Cara'], 100);
  const [alice, bob, cara] = game.players;

  // Round 1: Bob hits 60
  game = submitRound(game, {
    [alice.id]: [createCardEntry('K')], // 10
    [bob.id]: Array.from({ length: 6 }, () => createCardEntry('K')), // 60
    [cara.id]: [createCardEntry('5')], // 5
  }).game;
  assert.equal(game.currentRound, 2);

  // Round 2: Bob & Cara eliminated -> Alice wins
  game = submitRound(game, {
    [alice.id]: [], // 10
    [bob.id]: Array.from({ length: 5 }, () => createCardEntry('K')), // 110
    [cara.id]: Array.from({ length: 10 }, () => createCardEntry('K')), // 105
  }).game;
  assert.equal(game.status, 'completed');
  assert.deepEqual(game.winnerNames, ['Alice']);

  // Undo round 2 -> back to round 2 ongoing with scores from round 1
  const undone = undoLastRound(game);
  assert.equal(undone.status, 'ongoing');
  assert.equal(undone.currentRound, 2);
  assert.equal(undone.rounds.length, 1);
  assert.deepEqual(undone.winnerIds, []);
  assert.equal(undone.players.find((p) => p.id === bob.id)!.cumulativeScore, 60);
  assert.equal(undone.players.find((p) => p.id === bob.id)!.isEliminated, false);
  assert.equal(undone.players.find((p) => p.id === cara.id)!.cumulativeScore, 5);
  assert.equal(undone.players.find((p) => p.id === cara.id)!.isEliminated, false);
});

test('manual end game handles single winner and joint winners on tie', () => {
  let game = createNewGame(['Alice', 'Bob', 'Cara'], 100);
  const [alice, bob, cara] = game.players;

  game = submitRound(game, {
    [alice.id]: [createCardEntry('10'), createCardEntry('5')], // 15
    [bob.id]: [createCardEntry('K'), createCardEntry('5')], // 15
    [cara.id]: [createCardEntry('K'), createCardEntry('K')], // 20
  }).game;

  const ended = endGameManually(game);
  assert.equal(ended.status, 'manually_ended');
  assert.deepEqual(ended.winnerNames.sort(), ['Alice', 'Bob']);

  const standings = getFinalStandings(ended);
  assert.equal(standings[2].name, 'Cara');
});

test('all players eliminated simultaneously picks lowest scorer(s) as winner', () => {
  const game = createNewGame(['Alice', 'Bob'], 100);
  const [alice, bob] = game.players;

  const result = submitRound(game, {
    [alice.id]: Array.from({ length: 10 }, () => createCardEntry('K')), // 100
    [bob.id]: Array.from({ length: 12 }, () => createCardEntry('K')), // 120
  });

  assert.equal(result.game.status, 'completed');
  assert.deepEqual(result.game.winnerNames, ['Alice']);
});

test('announcements include all 10 templates and avoid repeating consecutively', () => {
  assert.equal(ELIMINATION_TEMPLATES.length, 10);
  assert.equal(WINNER_TEMPLATES.length, 10);

  let lastElim: number | null = null;
  for (let i = 0; i < 20; i++) {
    const res = getEliminationAnnouncement('Yash', lastElim);
    if (lastElim !== null) assert.notEqual(res.index, lastElim);
    assert.ok(!res.message.includes('[PLAYER]'));
    lastElim = res.index;
  }

  let lastWin: number | null = null;
  for (let i = 0; i < 20; i++) {
    const res = getWinnerAnnouncement(['Priya'], lastWin);
    if (lastWin !== null) assert.notEqual(res.index, lastWin);
    assert.ok(!res.message.includes('[PLAYER]'));
    lastWin = res.index;
  }

  const joint = getWinnerAnnouncement(['Priya', 'Yash'], null);
  assert.ok(joint.message.includes('Priya & Yash'));
});

test('validateImportedAppData accepts valid backup and rejects invalid payloads', () => {
  const game = createNewGame(['Alice', 'Bob'], 100);
  const good = validateImportedAppData({
    version: 1,
    games: [game],
    savedPlayerNames: ['Alice', 'Bob'],
    preferences: { soundEnabled: false },
  });
  assert.equal(good.valid, true);
  assert.equal(good.data?.games.length, 1);
  assert.equal(good.data?.preferences.soundEnabled, false);

  const bad = validateImportedAppData({ foo: 'bar' });
  assert.equal(bad.valid, false);
  assert.ok(bad.error);
});
