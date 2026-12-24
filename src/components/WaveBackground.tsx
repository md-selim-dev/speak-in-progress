/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';

interface WaveBackgroundProps {
  accentHex?: string;
  intensity?: 'hero' | 'subtle';
}

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

interface StarParticle {
  nx: number;
  ny: number;
  radius: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
  driftX: number;
  tint: 'white' | 'accent' | 'soft';
}

function hexToRgb(hex: string): RgbColor {
  const clean = hex.replace('#', '').trim();
  const expanded =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(expanded, 16);
  if (Number.isNaN(num) || expanded.length !== 6) {
    return { r: 16, g: 185, b: 129 }; // Emerald Spark fallback
  }
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function mixRgb(a: RgbColor, b: RgbColor, weightB: number): RgbColor {
  const w = Math.max(0, Math.min(1, weightB));
  return {
    r: Math.round(a.r * (1 - w) + b.r * w),
    g: Math.round(a.g * (1 - w) + b.g * w),
    b: Math.round(a.b * (1 - w) + b.b * w),
  };
}

/**
 * Deterministic starfield generator keeping bright dust away from the hero title core.
 */
function createStarField(count: number): StarParticle[] {
  const stars: StarParticle[] = [];
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const nx = rand();
    const ny = rand();
    const distFromHeadline = Math.hypot((nx - 0.5) * 1.4, (ny - 0.28) * 1.8);
    const quietFactor = distFromHeadline < 0.36 ? 0.28 : 1;

    const rRoll = rand();
    const tint: StarParticle['tint'] =
      rRoll > 0.78 ? 'accent' : rRoll > 0.55 ? 'soft' : 'white';

    stars.push({
      nx,
      ny,
      radius: 0.45 + rand() * 1.2,
      baseAlpha: (0.14 + rand() * 0.44) * quietFactor,
      twinkleSpeed: 0.6 + rand() * 1.7,
      phase: rand() * Math.PI * 2,
      driftX: (rand() - 0.5) * 0.002,
      tint,
    });
  }
  return stars;
}

/**
 * Brand-matched deep-space wave background for Speak in Progress.
 * Uses restrained desaturated dark tones derived from the active brand accent
 * so the waves feel cohesive with Botanical Obsidian + Emerald Spark without washing out titles.
 */
export const WaveBackground: React.FC<WaveBackgroundProps> = ({
  accentHex = '#10B981',
  intensity = 'hero',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const brandAccent = hexToRgb(accentHex);
    const charcoal: RgbColor = { r: 15, g: 24, b: 23 };
    const coolSlate: RgbColor = { r: 62, g: 92, b: 88 };
    const pureSoftWhite: RgbColor = { r: 232, g: 244, b: 240 };

    // Sophisticated, desaturated brand palette (matches Emerald Spark / Cobalt / Amber presets cleanly)
    const deepShade = mixRgb(charcoal, brandAccent, 0.28);
    const mutedSage = mixRgb(coolSlate, brandAccent, 0.26);
    const softHighlight = mixRgb(pureSoftWhite, brandAccent, 0.2);

    const scale = intensity === 'hero' ? 1 : 0.45;
    const speedMult = intensity === 'hero' ? 1 : 0.62;
    const stars = createStarField(intensity === 'hero' ? 105 : 60);

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = reducedMotionQuery.matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let animationId: number | null = null;
    let isTabHidden = document.hidden;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawStars = (t: number) => {
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const x = (((s.nx + t * s.driftX) % 1) + 1) % 1 * width;
        const y = s.ny * height;
        const twinkle = 0.62 + 0.38 * Math.sin(t * s.twinkleSpeed + s.phase);
        const alpha = s.baseAlpha * twinkle * (intensity === 'hero' ? 1 : 0.58);

        const col =
          s.tint === 'accent'
            ? brandAccent
            : s.tint === 'soft'
            ? softHighlight
            : pureSoftWhite;

        ctx.beginPath();
        ctx.arc(x, y, s.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${col.r}, ${col.g}, ${col.b}, ${alpha})`;
        ctx.fill();

        if (s.radius > 1.2) {
          ctx.beginPath();
          ctx.arc(x, y, s.radius * 2.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${col.r}, ${col.g}, ${col.b}, ${alpha * 0.14})`;
          ctx.fill();
        }
      }
    };

    const drawSpaceRibbon = (
      t: number,
      baseY: number,
      archDip: number,
      amp: number,
      freq: number,
      phase: number,
      speed: number,
      thickness: number,
      primaryCol: RgbColor,
      secondaryCol: RgbColor,
      fillAlpha: number,
      strokeAlpha: number
    ) => {
      const steps = Math.max(90, Math.min(180, Math.floor(width / 9)));
      const topPts: { x: number; y: number }[] = [];
      const botPts: { x: number; y: number }[] = [];

      for (let i = 0; i <= steps; i++) {
        const nx = i / steps;
        const x = nx * width;
        const centerDist = (nx - 0.5) * 2;
        const arch = (1 - centerDist * centerDist) * archDip;
        const env = 0.25 + 0.75 * Math.pow(Math.sin(nx * Math.PI), 0.9);

        const wave =
          Math.sin(nx * Math.PI * 2 * freq + t * speed + phase) * 0.68 +
          Math.cos(nx * Math.PI * 2 * (freq * 1.55) - t * (speed * 0.65) + phase * 1.2) * 0.32;

        const y = baseY + arch + wave * amp * env;
        const localThick = thickness * (0.35 + env * 0.65);

        topPts.push({ x, y: y - localThick * 0.5 });
        botPts.push({ x, y: y + localThick * 0.5 });
      }

      const hGrad = ctx.createLinearGradient(0, 0, width, 0);
      hGrad.addColorStop(0, `rgba(${primaryCol.r}, ${primaryCol.g}, ${primaryCol.b}, 0)`);
      hGrad.addColorStop(0.24, `rgba(${primaryCol.r}, ${primaryCol.g}, ${primaryCol.b}, ${fillAlpha * scale})`);
      hGrad.addColorStop(0.52, `rgba(${secondaryCol.r}, ${secondaryCol.g}, ${secondaryCol.b}, ${fillAlpha * 1.05 * scale})`);
      hGrad.addColorStop(0.78, `rgba(${primaryCol.r}, ${primaryCol.g}, ${primaryCol.b}, ${fillAlpha * scale})`);
      hGrad.addColorStop(1, `rgba(${primaryCol.r}, ${primaryCol.g}, ${primaryCol.b}, 0)`);

      ctx.beginPath();
      ctx.moveTo(topPts[0].x, topPts[0].y);
      for (let i = 1; i < topPts.length; i++) {
        ctx.lineTo(topPts[i].x, topPts[i].y);
      }
      for (let i = botPts.length - 1; i >= 0; i--) {
        ctx.lineTo(botPts[i].x, botPts[i].y);
      }
      ctx.closePath();
      ctx.fillStyle = hGrad;
      ctx.fill();

      const strokeGrad = ctx.createLinearGradient(0, 0, width, 0);
      strokeGrad.addColorStop(0, `rgba(${softHighlight.r}, ${softHighlight.g}, ${softHighlight.b}, 0)`);
      strokeGrad.addColorStop(0.25, `rgba(${primaryCol.r}, ${primaryCol.g}, ${primaryCol.b}, ${strokeAlpha * 0.72 * scale})`);
      strokeGrad.addColorStop(0.52, `rgba(${softHighlight.r}, ${softHighlight.g}, ${softHighlight.b}, ${strokeAlpha * scale})`);
      strokeGrad.addColorStop(0.78, `rgba(${secondaryCol.r}, ${secondaryCol.g}, ${secondaryCol.b}, ${strokeAlpha * 0.72 * scale})`);
      strokeGrad.addColorStop(1, `rgba(${softHighlight.r}, ${softHighlight.g}, ${softHighlight.b}, 0)`);

      ctx.beginPath();
      ctx.moveTo(topPts[0].x, topPts[0].y);
      for (let i = 1; i < topPts.length; i++) {
        ctx.lineTo(topPts[i].x, topPts[i].y);
      }
      ctx.strokeStyle = strokeGrad;
      ctx.lineWidth = intensity === 'hero' ? 1.05 : 0.85;
      ctx.stroke();
    };

    const drawCosmicHorizon = (
      t: number,
      baseY: number,
      amp: number,
      freq: number,
      phase: number,
      speed: number,
      topCol: RgbColor,
      midCol: RgbColor,
      fillAlphaTop: number,
      strokeAlpha: number
    ) => {
      const steps = Math.max(80, Math.min(180, Math.floor(width / 10)));
      const pts: { x: number; y: number }[] = [];

      for (let i = 0; i <= steps; i++) {
        const nx = i / steps;
        const x = nx * width;
        const y =
          baseY +
          Math.sin(nx * Math.PI * 2 * freq + t * speed + phase) * amp +
          Math.cos(nx * Math.PI * 2 * (freq * 0.55) - t * (speed * 0.5) + phase * 0.7) * (amp * 0.4);
        pts.push({ x, y });
      }

      const vGrad = ctx.createLinearGradient(0, baseY - amp * 1.4, 0, height);
      vGrad.addColorStop(0, `rgba(${topCol.r}, ${topCol.g}, ${topCol.b}, ${fillAlphaTop * scale})`);
      vGrad.addColorStop(0.5, `rgba(${midCol.r}, ${midCol.g}, ${midCol.b}, ${fillAlphaTop * 0.4 * scale})`);
      vGrad.addColorStop(1, 'rgba(4, 9, 8, 0)');

      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let i = 0; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = vGrad;
      ctx.fill();

      const hStroke = ctx.createLinearGradient(0, 0, width, 0);
      hStroke.addColorStop(0, `rgba(${topCol.r}, ${topCol.g}, ${topCol.b}, 0)`);
      hStroke.addColorStop(0.28, `rgba(${topCol.r}, ${topCol.g}, ${topCol.b}, ${strokeAlpha * 0.75 * scale})`);
      hStroke.addColorStop(0.5, `rgba(${softHighlight.r}, ${softHighlight.g}, ${softHighlight.b}, ${strokeAlpha * scale})`);
      hStroke.addColorStop(0.72, `rgba(${midCol.r}, ${midCol.g}, ${midCol.b}, ${strokeAlpha * 0.75 * scale})`);
      hStroke.addColorStop(1, `rgba(${midCol.r}, ${midCol.g}, ${midCol.b}, 0)`);

      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.strokeStyle = hStroke;
      ctx.lineWidth = 0.95;
      ctx.stroke();
    };

    const drawOrbitContour = (
      t: number,
      baseY: number,
      archDip: number,
      amp: number,
      freq: number,
      phase: number,
      speed: number,
      col: RgbColor,
      alpha: number
    ) => {
      const steps = Math.max(80, Math.min(180, Math.floor(width / 10)));
      const hGrad = ctx.createLinearGradient(0, 0, width, 0);
      hGrad.addColorStop(0, `rgba(${col.r}, ${col.g}, ${col.b}, 0)`);
      hGrad.addColorStop(0.22, `rgba(${col.r}, ${col.g}, ${col.b}, ${alpha * 0.7 * scale})`);
      hGrad.addColorStop(0.5, `rgba(${softHighlight.r}, ${softHighlight.g}, ${softHighlight.b}, ${alpha * scale})`);
      hGrad.addColorStop(0.78, `rgba(${col.r}, ${col.g}, ${col.b}, ${alpha * 0.7 * scale})`);
      hGrad.addColorStop(1, `rgba(${col.r}, ${col.g}, ${col.b}, 0)`);

      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const nx = i / steps;
        const x = nx * width;
        const centerDist = (nx - 0.5) * 2;
        const arch = (1 - centerDist * centerDist) * archDip;
        const y =
          baseY +
          arch +
          (Math.sin(nx * Math.PI * 2 * freq + t * speed + phase) +
            Math.cos(nx * Math.PI * 2 * (freq * 1.4) - t * speed * 0.5) * 0.35) *
            amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = hGrad;
      ctx.lineWidth = 0.75;
      ctx.stroke();
    };

    const renderFrame = (timeSec: number) => {
      ctx.clearRect(0, 0, width, height);

      // 1. Crisp twinkling starfield tinted softly toward mint-silver & brand accent
      drawStars(timeSec);

      // 2. Curved space-wave ribbons framing below the hero title (obsidian-teal / muted sage / thin accent rim)
      const midY = height * (intensity === 'hero' ? 0.44 : 0.42);
      drawSpaceRibbon(timeSec, midY, 120, 18, 1.05, 0.3, 0.24, 34, deepShade, mutedSage, 0.08, 0.16);
      drawSpaceRibbon(timeSec, midY + 28, 138, 22, 1.32, 2.0, -0.2, 24, mutedSage, deepShade, 0.055, 0.14);
      drawSpaceRibbon(timeSec, midY + 52, 110, 15, 1.58, 3.8, 0.3, 10, mutedSage, brandAccent, 0.032, 0.18);

      // 3. Fine orbital contour threads adding deep-space depth
      drawOrbitContour(timeSec, height * 0.16, 175, 11, 0.9, 0.6, 0.14, mutedSage, 0.11);
      drawOrbitContour(timeSec, height * 0.59, 95, 15, 1.25, 2.4, -0.18, brandAccent, 0.09);

      // 4. Rolling obsidian-teal horizon waves along the bottom viewport
      drawCosmicHorizon(timeSec, height * 0.73, 24, 0.85, 0.5, 0.18, deepShade, mutedSage, 0.1, 0.13);
      drawCosmicHorizon(timeSec, height * 0.81, 28, 1.12, 2.2, -0.22, mutedSage, deepShade, 0.068, 0.14);
      drawCosmicHorizon(timeSec, height * 0.89, 22, 1.38, 4.1, 0.26, mutedSage, brandAccent, 0.048, 0.15);
    };

    const startTime = performance.now();
    const animate = (now: number) => {
      if (isTabHidden) {
        animationId = null;
        return;
      }
      const elapsed = ((now - startTime) / 1000) * speedMult;
      renderFrame(elapsed);
      animationId = requestAnimationFrame(animate);
    };

    const handleVisibilityChange = () => {
      isTabHidden = document.hidden;
      if (!isTabHidden && !prefersReducedMotion && animationId === null) {
        animationId = requestAnimationFrame(animate);
      }
    };

    const handleReducedMotionChange = (e: MediaQueryListEvent) => {
      prefersReducedMotion = e.matches;
      if (prefersReducedMotion && animationId !== null) {
        cancelAnimationFrame(animationId);
        animationId = null;
        renderFrame(1.6);
      } else if (!prefersReducedMotion && !isTabHidden && animationId === null) {
        animationId = requestAnimationFrame(animate);
      }
    };

    const handleResize = () => {
      resize();
      if (prefersReducedMotion || isTabHidden) {
        renderFrame(1.6);
      }
    };

    resize();
    renderFrame(1.6);

    if (!prefersReducedMotion) {
      animationId = requestAnimationFrame(animate);
    }

    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    if (typeof reducedMotionQuery.addEventListener === 'function') {
      reducedMotionQuery.addEventListener('change', handleReducedMotionChange);
    }

    return () => {
      if (animationId !== null) cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (typeof reducedMotionQuery.removeEventListener === 'function') {
        reducedMotionQuery.removeEventListener('change', handleReducedMotionChange);
      }
    };
  }, [accentHex, intensity]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
    >
      {/* Subtle desaturated teal-slate side glows on wings (matches brand, never washes out the title) */}
      <div
        className="absolute -top-28 -left-24 w-[52vw] max-w-[720px] h-[360px] rounded-full blur-[140px] transition-colors duration-1000"
        style={{
          backgroundColor: accentHex,
          opacity: intensity === 'hero' ? 0.065 : 0.03,
        }}
      />
      <div
        className="absolute -top-24 -right-24 w-[50vw] max-w-[700px] h-[350px] rounded-full blur-[140px]"
        style={{
          backgroundColor: '#2E5C55',
          opacity: intensity === 'hero' ? 0.12 : 0.05,
        }}
      />

      {/* Quiet brand accent glow at the distant bottom horizon */}
      <div
        className="absolute -bottom-36 left-1/2 -translate-x-1/2 w-[90vw] max-w-[1100px] h-[280px] rounded-full blur-[140px] transition-colors duration-1000"
        style={{
          backgroundColor: accentHex,
          opacity: intensity === 'hero' ? 0.075 : 0.035,
        }}
      />

      {/* Animated brand-matched space waves & subtle starfield */}
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Clean obsidian contrast pocket behind the hero headline so titles stay razor-sharp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            intensity === 'hero'
              ? 'radial-gradient(ellipse 68% 36% at 50% 24%, rgba(4, 9, 8, 0.78) 0%, rgba(4, 9, 8, 0.2) 65%, transparent 100%)'
              : 'radial-gradient(ellipse 75% 45% at 50% 22%, rgba(4, 9, 8, 0.45) 0%, transparent 100%)',
        }}
      />
    </div>
  );
};
