// Lightweight Web Audio API sound effects engine.
// Never autoplays on load; lazily creates/resumes AudioContext only after user interaction.

let sharedAudioCtx: AudioContext | null = null;
let userHasInteracted = false;

export function unlockAudio(): void {
  userHasInteracted = true;
  if (typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new AudioCtx();
    } catch {
      return;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
}

function getReadyContext(): AudioContext | null {
  if (!userHasInteracted || typeof window === 'undefined') return null;
  if (!sharedAudioCtx) {
    unlockAudio();
  }
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') return null;
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playCardTap(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getReadyContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);

  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.06);
}

export function playRoundSubmit(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getReadyContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [392, 523.25, 659.25];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const start = now + i * 0.06;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.08, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.26);
  });
}

export function playEliminationSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getReadyContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Dramatic low boom drop
  const sub = ctx.createOscillator();
  const subGain = ctx.createGain();
  sub.type = 'sawtooth';
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(540, now);
  filter.frequency.exponentialRampToValueAtTime(95, now + 0.72);

  sub.frequency.setValueAtTime(160, now);
  sub.frequency.exponentialRampToValueAtTime(48, now + 0.75);

  subGain.gain.setValueAtTime(0.001, now);
  subGain.gain.linearRampToValueAtTime(0.18, now + 0.03);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

  sub.connect(filter);
  filter.connect(subGain);
  subGain.connect(ctx.destination);
  sub.start(now);
  sub.stop(now + 0.9);

  // Two descending brassy sting hits
  const stingNotes = [293.66, 207.65];
  stingNotes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const start = now + idx * 0.2;
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.93, start + 0.34);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.12, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.38);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.42);
  });
}

export function playVictorySound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getReadyContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const fanfare: Array<{ freq: number; delay: number; dur: number }> = [
    { freq: 523.25, delay: 0.0, dur: 0.22 }, // C5
    { freq: 659.25, delay: 0.11, dur: 0.22 }, // E5
    { freq: 783.99, delay: 0.22, dur: 0.22 }, // G5
    { freq: 1046.5, delay: 0.36, dur: 0.65 }, // C6
    { freq: 783.99, delay: 0.36, dur: 0.65 }, // G5 harmony
    { freq: 659.25, delay: 0.36, dur: 0.65 }, // E5 harmony
  ];

  fanfare.forEach(({ freq, delay, dur }) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const start = now + delay;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.11, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  });
}
