export const ELIMINATION_TEMPLATES: readonly string[] = [
  "And that's it! [PLAYER] has officially left the battlefield!",
  '[PLAYER], your luck just ran out!',
  'Ladies and gentlemen, we have another casualty!',
  '[PLAYER] has crossed the point of no return!',
  'The cards have spoken. Goodbye, [PLAYER]!',
  '[PLAYER] tried their best. The scoreboard disagreed!',
  'One more player bites the dust!',
  '[PLAYER], it was fun while it lasted!',
  'Someone call the ambulance. The points hit hard!',
  '[PLAYER] has been eliminated. Better luck next time!',
];

export const WINNER_TEMPLATES: readonly string[] = [
  'THE CHAMPION! [PLAYER] CONQUERS THE TABLE!',
  'All hail the Rummy King/Queen! [PLAYER] wins!',
  'What a game! [PLAYER] stands victorious!',
  'The last one standing! Congratulations, [PLAYER]!',
  '[PLAYER] played smart and conquered the game!',
  'A legendary performance! [PLAYER] takes the crown!',
  'The table belongs to [PLAYER]!',
  'Victory tastes sweet! Congratulations, [PLAYER]!',
  'Everyone else fell, but [PLAYER] survived!',
  'And we have our champion! [PLAYER] wins it all!',
];

export function pickNonRepeatingIndex(
  length: number,
  lastIndex: number | null,
  randomFn: () => number = Math.random
): number {
  if (length <= 1) return 0;
  let candidate = Math.floor(randomFn() * length);
  if (lastIndex !== null && candidate === lastIndex) {
    candidate = (candidate + 1 + Math.floor(randomFn() * (length - 1))) % length;
  }
  return candidate;
}

export function formatPlayerList(names: string[]): string {
  if (names.length === 0) return 'Player';
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} & ${names[1]}`;
  return `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;
}

export function getEliminationAnnouncement(
  playerName: string,
  lastIndex: number | null,
  randomFn: () => number = Math.random
): { message: string; index: number } {
  const index = pickNonRepeatingIndex(ELIMINATION_TEMPLATES.length, lastIndex, randomFn);
  const message = ELIMINATION_TEMPLATES[index].replace(/\[PLAYER\]/g, playerName);
  return { message, index };
}

export function getWinnerAnnouncement(
  winnerNames: string[],
  lastIndex: number | null,
  randomFn: () => number = Math.random
): { message: string; index: number } {
  const index = pickNonRepeatingIndex(WINNER_TEMPLATES.length, lastIndex, randomFn);
  const display = formatPlayerList(winnerNames);
  let message = WINNER_TEMPLATES[index].replace(/\[PLAYER\]/g, display);
  if (winnerNames.length > 1) {
    message = `JOINT CHAMPIONS! ${display} share the victory!`;
  }
  return { message, index };
}
