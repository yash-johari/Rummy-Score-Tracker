import { useEffect, useRef } from 'react';
import { Crown, Trophy } from 'lucide-react';
import type { WinnerCelebrationState } from '../types';
import { formatPlayerList } from '../utils/announcements';

interface WinnerCelebrationOverlayProps {
  celebration: WinnerCelebrationState;
  onContinue: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vr: number;
  life: number;
  maxLife: number;
  shape: 'rect' | 'circle' | 'spark';
}

const CELEBRATION_COLORS = ['#fbbf24', '#f59e0b', '#10b981', '#34d399', '#fef08a', '#ffffff'];

export function WinnerCelebrationOverlay({
  celebration,
  onContinue,
}: WinnerCelebrationOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const particles: Particle[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const spawnBurst = (originX: number, originY: number, count: number, speed: number, shape: Particle['shape'] = 'rect') => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const mag = speed * (0.35 + Math.random() * 0.75);
        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag - (shape === 'rect' ? 2.8 : 0.6),
          size: shape === 'spark' ? 3 + Math.random() * 3 : 6 + Math.random() * 6,
          color: CELEBRATION_COLORS[Math.floor(Math.random() * CELEBRATION_COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.25,
          life: 0,
          maxLife: 85 + Math.random() * 75,
          shape,
        });
      }
    };

    const spawnPopper = (fromLeft: boolean) => {
      const startX = fromLeft ? 0 : canvas.width;
      const startY = canvas.height * (0.72 + Math.random() * 0.16);
      const baseAngle = fromLeft ? -Math.PI / 3.4 : -Math.PI + Math.PI / 3.4;

      for (let i = 0; i < 38; i++) {
        const spread = (Math.random() - 0.5) * 0.75;
        const speed = 7 + Math.random() * 10;
        particles.push({
          x: startX,
          y: startY,
          vx: Math.cos(baseAngle + spread) * speed,
          vy: Math.sin(baseAngle + spread) * speed,
          size: 7 + Math.random() * 6,
          color: CELEBRATION_COLORS[Math.floor(Math.random() * CELEBRATION_COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.3,
          life: 0,
          maxLife: 110 + Math.random() * 60,
          shape: i % 3 === 0 ? 'circle' : 'rect',
        });
      }
    };

    // Initial party poppers from both sides + center firework
    spawnPopper(true);
    spawnPopper(false);
    spawnBurst(canvas.width * 0.5, canvas.height * 0.34, 48, 8.5, 'spark');

    const popperTimer = window.setInterval(() => {
      spawnPopper(Math.random() > 0.5);
      spawnBurst(
        canvas.width * (0.2 + Math.random() * 0.6),
        canvas.height * (0.18 + Math.random() * 0.32),
        34,
        6.8,
        'spark'
      );
    }, 1150);

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.vy += p.shape === 'spark' ? 0.08 : 0.16;
        p.vx *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vr;

        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.shape === 'rect') {
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.55);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', resize);
      window.clearInterval(popperTimer);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  const displayWinners = formatPlayerList(celebration.winnerNames);

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label={`Winner celebration for ${displayWinners}`}
      className="fixed inset-0 z-[75] flex flex-col items-center justify-center overflow-hidden bg-[#070b12]/72 p-6 backdrop-blur-[3px] animate-fade-in"
    >
      {/* Confetti, Fireworks & Party Poppers Canvas */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 h-full w-full"
        aria-hidden="true"
      />

      {/* Ambient gold & emerald radial glow */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(245,158,11,0.24)_0%,rgba(16,185,129,0.16)_38%,transparent_72%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-xl text-center animate-winner-rise">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-amber-400/30 to-emerald-500/25 ring-2 ring-amber-300/60 animate-gold-shimmer">
          {celebration.isJoint ? (
            <Trophy className="h-12 w-12 text-amber-300 animate-crown-float" aria-hidden="true" />
          ) : (
            <Crown className="h-12 w-12 text-amber-300 animate-crown-float" aria-hidden="true" />
          )}
        </div>

        <p className="mt-5 text-sm font-semibold text-emerald-300">
          {celebration.isManualEnd
            ? celebration.isJoint
              ? 'Game Ended · Joint Winners'
              : 'Game Ended · Winner'
            : celebration.isJoint
              ? 'Joint Champions'
              : 'Champion'}
        </p>

        <h2
          className="mt-2 text-4xl sm:text-6xl font-bold bg-gradient-to-r from-amber-200 via-yellow-300 to-emerald-200 bg-clip-text text-transparent break-words leading-tight"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {displayWinners}
        </h2>

        <p className="mt-5 text-lg sm:text-xl font-medium text-slate-50 leading-relaxed max-w-md mx-auto">
          {celebration.message}
        </p>

        <button
          type="button"
          onClick={onContinue}
          className="mt-9 inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-emerald-500 px-8 text-base font-semibold text-slate-950 shadow-xl shadow-amber-950/40 hover:brightness-110 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
        >
          <span>View Final Standings</span>
        </button>
      </div>
    </div>
  );
}
