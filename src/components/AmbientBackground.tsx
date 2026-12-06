import {useEffect, useRef} from 'react';

export const AMBIENT_SCENE_COUNT = 4;

interface AmbientBackgroundProps {
  scene: number;
  enabled: boolean;
  isFocus: boolean;
  isDark: boolean;
}

interface MistPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radiusRatio: number;
  phase: number;
  speed: number;
  tone: 0 | 1 | 2;
}

interface RainDrop {
  x: number;
  y: number;
  vy: number;
  vx: number;
  length: number;
  targetY: number;
  alpha: number;
}

interface RainRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  pulseSpeed: number;
  tone: 'amber' | 'teal' | 'sage';
}

interface Palette {
  mist: [string, string, string];
  rainDrop: string;
  rainRipple: string;
  aurora: [string, string, string];
  motes: {
    amber: string;
    teal: string;
    sage: string;
  };
}

function getPalette(isFocus: boolean, isDark: boolean): Palette {
  if (isDark) {
    return {
      mist: isFocus
        ? ['20, 148, 138', '100, 125, 152', '196, 150, 92']
        : ['58, 138, 82', '94, 158, 132', '100, 125, 152'],
      rainDrop: isFocus ? '148, 210, 204' : '156, 214, 174',
      rainRipple: isFocus ? '94, 234, 212' : '110, 231, 183',
      aurora: isFocus
        ? ['20, 148, 138', '82, 110, 142', '58, 138, 82']
        : ['58, 138, 82', '20, 148, 138', '82, 110, 142'],
      motes: {
        amber: '234, 184, 102',
        teal: '94, 234, 212',
        sage: '110, 231, 183',
      },
    };
  }

  return {
    mist: isFocus
      ? ['15, 118, 110', '100, 116, 139', '186, 134, 72']
      : ['46, 111, 64', '86, 142, 112', '100, 116, 139'],
    rainDrop: isFocus ? '15, 118, 110' : '46, 111, 64',
    rainRipple: isFocus ? '15, 118, 110' : '46, 111, 64',
    aurora: isFocus
      ? ['15, 118, 110', '71, 96, 122', '46, 111, 64']
      : ['46, 111, 64', '15, 118, 110', '71, 96, 122'],
    motes: {
      amber: '204, 132, 42',
      teal: '15, 118, 110',
      sage: '46, 111, 64',
    },
  };
}

function createMistPuffs(): MistPuff[] {
  return Array.from({length: 8}, (_, i) => ({
    x: (i / 8 + Math.random() * 0.12) % 1,
    y: 0.12 + ((i * 0.21) % 0.76),
    vx: (i % 2 === 0 ? 1 : -1) * (0.000045 + Math.random() * 0.000035),
    vy: (Math.random() - 0.5) * 0.000014,
    radiusRatio: 0.28 + Math.random() * 0.18,
    phase: Math.random() * Math.PI * 2,
    speed: 0.0003 + Math.random() * 0.00025,
    tone: (i % 3) as 0 | 1 | 2,
  }));
}

function createRainDrops(): RainDrop[] {
  return Array.from({length: 28}, () => ({
    x: Math.random(),
    y: Math.random(),
    vy: 0.002 + Math.random() * 0.0014,
    vx: -0.00018,
    length: 22 + Math.random() * 20,
    targetY: 0.28 + Math.random() * 0.65,
    alpha: 0.16 + Math.random() * 0.12,
  }));
}

function createInitialRipples(width: number, height: number): RainRipple[] {
  return Array.from({length: 5}, (_, i) => ({
    x: (0.15 + i * 0.18 + Math.random() * 0.08) * width,
    y: (0.35 + ((i * 0.19) % 0.55)) * height,
    radius: 6 + i * 10,
    maxRadius: 46 + Math.random() * 34,
    alpha: 0.24,
  }));
}

function createDustMotes(): DustMote[] {
  const tones: Array<'amber' | 'teal' | 'sage'> = ['amber', 'amber', 'teal', 'sage'];
  return Array.from({length: 40}, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    vx: (Math.random() - 0.5) * 0.000055,
    vy: -(0.000045 + Math.random() * 0.00006),
    radius: 2.8 + Math.random() * 4.4,
    phase: Math.random() * Math.PI * 2,
    pulseSpeed: 0.0008 + Math.random() * 0.0009,
    tone: tones[i % tones.length],
  }));
}

export function AmbientBackground({scene, enabled, isFocus, isDark}: AmbientBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const stateRef = useRef({
    scene,
    prevScene: scene,
    fadeProgress: 1,
    fadeStartTime: 0,
    enabled,
    isFocus,
    isDark,
  });

  const simRef = useRef({
    mist: createMistPuffs(),
    drops: createRainDrops(),
    ripples: [] as RainRipple[],
    motes: createDustMotes(),
  });

  const scheduleFrameRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const prev = stateRef.current;
    if (prev.scene !== scene) {
      prev.prevScene = prev.scene;
      prev.scene = scene;
      prev.fadeProgress = 0;
      prev.fadeStartTime = performance.now();

      if (scene === 1 && simRef.current.ripples.length === 0 && typeof window !== 'undefined') {
        simRef.current.ripples = createInitialRipples(window.innerWidth, window.innerHeight);
      }
    }
    prev.enabled = enabled;
    prev.isFocus = isFocus;
    prev.isDark = isDark;
    scheduleFrameRef.current?.();
  }, [enabled, isDark, isFocus, scene]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = window.innerWidth;
    let height = window.innerHeight;

    const updateSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    updateSize();
    if (stateRef.current.scene === 1 && simRef.current.ripples.length === 0) {
      simRef.current.ripples = createInitialRipples(width, height);
    }

    window.addEventListener('resize', updateSize);

    let rafId = 0;
    let lastTime = performance.now();

    const drawMist = (alphaScale: number, time: number, dt: number, palette: Palette, animate: boolean) => {
      const baseDim = Math.max(width, height);
      const baseOpacity = stateRef.current.isDark ? 0.22 : 0.17;

      for (const puff of simRef.current.mist) {
        if (animate) {
          puff.x += puff.vx * dt;
          puff.y += puff.vy * dt;
          if (puff.x < -0.3) puff.x = 1.3;
          if (puff.x > 1.3) puff.x = -0.3;
          if (puff.y < -0.2) puff.y = 1.2;
          if (puff.y > 1.2) puff.y = -0.2;
        }

        const cx = puff.x * width;
        const cy = puff.y * height + Math.sin(time * puff.speed + puff.phase) * 18;
        const r = baseDim * puff.radiusRatio;
        const breathe = 0.85 + 0.15 * Math.sin(time * puff.speed * 1.3 + puff.phase);
        const alpha = baseOpacity * breathe * alphaScale;
        const rgb = palette.mist[puff.tone];

        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        grad.addColorStop(0, `rgba(${rgb}, ${alpha})`);
        grad.addColorStop(0.5, `rgba(${rgb}, ${alpha * 0.48})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawRain = (alphaScale: number, dt: number, palette: Palette, animate: boolean) => {
      const sim = simRef.current;
      const dropBoost = stateRef.current.isDark ? 1.15 : 1.0;

      ctx.lineCap = 'round';

      for (const drop of sim.drops) {
        if (animate) {
          drop.x += drop.vx * dt * 0.08;
          drop.y += drop.vy * dt * 0.08;

          if (drop.y >= drop.targetY) {
            if (sim.ripples.length < 12) {
              sim.ripples.push({
                x: drop.x * width,
                y: drop.y * height,
                radius: 3,
                maxRadius: 42 + Math.random() * 38,
                alpha: stateRef.current.isDark ? 0.28 : 0.24,
              });
            }
            drop.x = Math.random();
            drop.y = -0.06 - Math.random() * 0.15;
            drop.targetY = 0.28 + Math.random() * 0.65;
          }
        }

        const x = drop.x * width;
        const y = drop.y * height;
        ctx.strokeStyle = `rgba(${palette.rainDrop}, ${drop.alpha * dropBoost * alphaScale})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + drop.vx * 1800, y + drop.length);
        ctx.stroke();
      }

      for (let i = sim.ripples.length - 1; i >= 0; i--) {
        const ripple = sim.ripples[i];
        if (animate) {
          ripple.radius += 0.032 * dt;
        }
        const life = 1 - ripple.radius / ripple.maxRadius;
        if (life <= 0) {
          sim.ripples.splice(i, 1);
          continue;
        }

        ctx.strokeStyle = `rgba(${palette.rainRipple}, ${ripple.alpha * life * alphaScale})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(ripple.x, ripple.y, ripple.radius, ripple.radius * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    const drawAurora = (alphaScale: number, time: number, palette: Palette, animate: boolean) => {
      const t = animate ? time * 0.00028 : 1.2;
      const layerOpacity = stateRef.current.isDark ? 0.21 : 0.15;

      const waves = [
        {baseY: 0.28, amp: 68, freq: 0.0022, speed: 1.0, phase: 0, thickness: 240, tone: 0},
        {baseY: 0.5, amp: 84, freq: 0.0017, speed: -0.8, phase: 2.1, thickness: 280, tone: 1},
        {baseY: 0.72, amp: 62, freq: 0.0025, speed: 0.7, phase: 4.2, thickness: 230, tone: 2},
      ];

      for (const w of waves) {
        const rgb = palette.aurora[w.tone];
        const centerY = height * w.baseY;
        const grad = ctx.createLinearGradient(0, centerY - w.thickness, 0, centerY + w.thickness);
        grad.addColorStop(0, `rgba(${rgb}, 0)`);
        grad.addColorStop(0.5, `rgba(${rgb}, ${layerOpacity * alphaScale})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();

        const step = Math.max(20, Math.floor(width / 32));
        ctx.moveTo(0, centerY + w.thickness);
        for (let x = 0; x <= width + step; x += step) {
          const y =
            centerY +
            Math.sin(x * w.freq + t * w.speed + w.phase) * w.amp +
            Math.cos(x * w.freq * 0.55 - t * w.speed * 0.7) * (w.amp * 0.45);
          ctx.lineTo(x, y - w.thickness * 0.55);
        }
        for (let x = width + step; x >= 0; x -= step) {
          const y =
            centerY +
            Math.sin(x * w.freq + t * w.speed + w.phase) * w.amp +
            Math.cos(x * w.freq * 0.55 - t * w.speed * 0.7) * (w.amp * 0.45);
          ctx.lineTo(x, y + w.thickness * 0.7);
        }
        ctx.closePath();
        ctx.fill();
      }
    };

    const drawMotes = (alphaScale: number, time: number, dt: number, palette: Palette, animate: boolean) => {
      const peakAlpha = stateRef.current.isDark ? 0.48 : 0.38;

      for (const mote of simRef.current.motes) {
        if (animate) {
          mote.x += (mote.vx + Math.sin(time * 0.0004 + mote.phase) * 0.000022) * dt;
          mote.y += mote.vy * dt;

          if (mote.y < -0.05) {
            mote.y = 1.05;
            mote.x = Math.random();
          }
          if (mote.x < -0.05) mote.x = 1.05;
          if (mote.x > 1.05) mote.x = -0.05;
        }

        const cx = mote.x * width;
        const cy = mote.y * height;
        const pulse = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(time * mote.pulseSpeed + mote.phase));
        const alpha = peakAlpha * pulse * alphaScale;
        const rgb = palette.motes[mote.tone];
        const glowRadius = mote.radius * 4.5;

        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowRadius);
        grad.addColorStop(0, `rgba(${rgb}, ${alpha})`);
        grad.addColorStop(0.35, `rgba(${rgb}, ${alpha * 0.48})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, glowRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawScene = (
      sceneIndex: number,
      alphaScale: number,
      time: number,
      dt: number,
      palette: Palette,
      animate: boolean
    ) => {
      if (alphaScale <= 0.002) {
        return;
      }
      const normalized = ((sceneIndex % AMBIENT_SCENE_COUNT) + AMBIENT_SCENE_COUNT) % AMBIENT_SCENE_COUNT;
      if (normalized === 0) {
        drawMist(alphaScale, time, dt, palette, animate);
      } else if (normalized === 1) {
        drawRain(alphaScale, dt, palette, animate);
      } else if (normalized === 2) {
        drawAurora(alphaScale, time, palette, animate);
      } else {
        drawMotes(alphaScale, time, dt, palette, animate);
      }
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(64, Math.max(0, now - lastTime));
      lastTime = now;

      const current = stateRef.current;
      const animate = !reducedMotionQuery.matches && !document.hidden;
      const palette = getPalette(current.isFocus, current.isDark);

      if (current.fadeProgress < 1) {
        const elapsed = now - current.fadeStartTime;
        current.fadeProgress = Math.min(1, elapsed / 1200);
      }

      ctx.clearRect(0, 0, width, height);

      if (current.fadeProgress < 1 && current.prevScene !== current.scene) {
        const ease =
          current.fadeProgress < 0.5
            ? 2 * current.fadeProgress * current.fadeProgress
            : 1 - Math.pow(-2 * current.fadeProgress + 2, 2) / 2;

        drawScene(current.prevScene, 1 - ease, now, dt, palette, animate);
        drawScene(current.scene, ease, now, dt, palette, animate);
      } else {
        drawScene(current.scene, 1, now, dt, palette, animate);
      }

      if (!reducedMotionQuery.matches || current.fadeProgress < 1) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        rafId = 0;
      }
    };

    const scheduleFrame = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    scheduleFrameRef.current = scheduleFrame;
    rafId = window.requestAnimationFrame(renderFrame);

    const handleMotionChange = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(renderFrame);
    };

    reducedMotionQuery.addEventListener('change', handleMotionChange);

    return () => {
      scheduleFrameRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateSize);
      reducedMotionQuery.removeEventListener('change', handleMotionChange);
    };
  }, [enabled]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed inset-0 z-0 pointer-events-none transition-opacity duration-700 ease-out ${
        enabled ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
}
