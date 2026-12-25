/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';

import { AppTheme } from '../lib/theme';

interface WaveBackgroundProps {
  accentHex?: string;
  intensity?: 'hero' | 'subtle';
  theme?: AppTheme;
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
  theme = 'obsidian',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isLight = theme === 'sage-mist';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const brandAccent = hexToRgb(accentHex);
    const charcoal: RgbColor = { r: 18, g: 46, b: 42 };
    const coolSlate: RgbColor = { r: 78, g: 138, b: 126 };
    const pureSoftWhite: RgbColor = { r: 232, g: 248, b: 243 };

    // Light Soft Sage Mist palette vs Obsidian dark palette
    const sageDeep: RgbColor = { r: 22, g: 82, b: 65 };
    const sageMid: RgbColor = { r: 63, g: 130, b: 108 };
    const sageAccent = mixRgb(sageDeep, { r: 11, g: 128, b: 95 }, 0.55);
    const sageHighlight: RgbColor = { r: 11, g: 128, b: 95 };

    const deepShade = isLight
      ? mixRgb(sageDeep, brandAccent, 0.16)
      : mixRgb(charcoal, brandAccent, 0.34);
    const mutedSage = isLight
      ? mixRgb(sageMid, brandAccent, 0.15)
      : mixRgb(coolSlate, brandAccent, 0.32);
    const softHighlight = isLight
      ? sageHighlight
      : mixRgb(pureSoftWhite, brandAccent, 0.38);

    const scale = intensity === 'hero' ? 1 : isLight ? 0.45 : 0.62;
    const speedMult = intensity === 'hero' ? 1 : 0.72;
    const stars = createStarField(intensity === 'hero' ? 115 : 68);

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

    const drawStars = (t: number, isMobile: boolean) => {
      const mobileStarBoost = !isLight && isMobile ? 1.25 : 1;
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const x = (((s.nx + t * s.driftX) % 1) + 1) % 1 * width;
        const y = s.ny * height;
        const twinkle = 0.58 + 0.42 * Math.sin(t * s.twinkleSpeed + s.phase);
        const alpha =
          s.baseAlpha * twinkle * (intensity === 'hero' ? 1 : 0.66) * (isLight ? 1 : 1.32) * mobileStarBoost;

        const col = isLight
          ? s.tint === 'accent'
            ? sageAccent
            : s.tint === 'soft'
            ? sageMid
            : sageDeep
          : s.tint === 'accent'
          ? brandAccent
          : s.tint === 'soft'
          ? softHighlight
          : pureSoftWhite;

        const particleAlpha = isLight ? Math.min(0.68, alpha * 0.95) : Math.min(0.92, alpha);

        ctx.beginPath();
        ctx.arc(x, y, isLight ? s.radius * 1.15 : s.radius * (isMobile ? 1.2 : 1.08), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${col.r}, ${col.g}, ${col.b}, ${particleAlpha})`;
        ctx.fill();

        if (s.radius > 0.98) {
          ctx.beginPath();
          ctx.arc(x, y, s.radius * (isLight ? 2.8 : 3.2), 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${col.r}, ${col.g}, ${col.b}, ${particleAlpha * (isLight ? 0.2 : 0.24)})`;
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
      strokeAlpha: number,
      isMobile: boolean
    ) => {
      const steps = Math.max(90, Math.min(180, Math.floor(width / 8)));
      const topPts: { x: number; y: number }[] = [];
      const botPts: { x: number; y: number }[] = [];
      const effectiveDip = isMobile ? archDip * 0.42 : archDip;
      const effectiveBoost = !isLight && isMobile ? 1.24 : 1;

      for (let i = 0; i <= steps; i++) {
        const nx = i / steps;
        const x = nx * width;
        const centerDist = (nx - 0.5) * 2;
        const arch = (1 - centerDist * centerDist) * effectiveDip;
        const envBase = isMobile && !isLight ? 0.58 : 0.28;
        const env = envBase + (1 - envBase) * Math.pow(Math.sin(nx * Math.PI), 0.85);

        const wave =
          Math.sin(nx * Math.PI * 2 * freq + t * speed + phase) * 0.68 +
          Math.cos(nx * Math.PI * 2 * (freq * 1.55) - t * (speed * 0.65) + phase * 1.2) * 0.32;

        const y = baseY + arch + wave * amp * env;
        const localThick = thickness * (0.4 + env * 0.6);

        topPts.push({ x, y: y - localThick * 0.5 });
        botPts.push({ x, y: y + localThick * 0.5 });
      }

      const stopIn = isMobile && !isLight ? 0.06 : 0.22;
      const stopOut = isMobile && !isLight ? 0.94 : 0.78;
      const edgeAlpha = isMobile && !isLight ? fillAlpha * 0.38 * scale : 0;

      const hGrad = ctx.createLinearGradient(0, 0, width, 0);
      hGrad.addColorStop(0, `rgba(${primaryCol.r}, ${primaryCol.g}, ${primaryCol.b}, ${edgeAlpha})`);
      hGrad.addColorStop(stopIn, `rgba(${primaryCol.r}, ${primaryCol.g}, ${primaryCol.b}, ${Math.min(0.42, fillAlpha * effectiveBoost * scale)})`);
      hGrad.addColorStop(0.52, `rgba(${secondaryCol.r}, ${secondaryCol.g}, ${secondaryCol.b}, ${Math.min(0.46, fillAlpha * 1.12 * effectiveBoost * scale)})`);
      hGrad.addColorStop(stopOut, `rgba(${primaryCol.r}, ${primaryCol.g}, ${primaryCol.b}, ${Math.min(0.42, fillAlpha * effectiveBoost * scale)})`);
      hGrad.addColorStop(1, `rgba(${primaryCol.r}, ${primaryCol.g}, ${primaryCol.b}, ${edgeAlpha})`);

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

      const strokeEdgeAlpha = isMobile && !isLight ? strokeAlpha * 0.32 * scale : 0;
      const strokeGrad = ctx.createLinearGradient(0, 0, width, 0);
      strokeGrad.addColorStop(0, `rgba(${softHighlight.r}, ${softHighlight.g}, ${softHighlight.b}, ${strokeEdgeAlpha})`);
      strokeGrad.addColorStop(stopIn, `rgba(${primaryCol.r}, ${primaryCol.g}, ${primaryCol.b}, ${Math.min(0.75, strokeAlpha * 0.78 * effectiveBoost * scale)})`);
      strokeGrad.addColorStop(0.52, `rgba(${softHighlight.r}, ${softHighlight.g}, ${softHighlight.b}, ${Math.min(0.88, strokeAlpha * effectiveBoost * scale)})`);
      strokeGrad.addColorStop(stopOut, `rgba(${secondaryCol.r}, ${secondaryCol.g}, ${secondaryCol.b}, ${Math.min(0.75, strokeAlpha * 0.78 * effectiveBoost * scale)})`);
      strokeGrad.addColorStop(1, `rgba(${softHighlight.r}, ${softHighlight.g}, ${softHighlight.b}, ${strokeEdgeAlpha})`);

      ctx.beginPath();
      ctx.moveTo(topPts[0].x, topPts[0].y);
      for (let i = 1; i < topPts.length; i++) {
        ctx.lineTo(topPts[i].x, topPts[i].y);
      }

      // Soft luminous glow pass beneath crisp crest filament in Obsidian mode
      if (!isLight) {
        const glowGrad = ctx.createLinearGradient(0, 0, width, 0);
        glowGrad.addColorStop(0, `rgba(${brandAccent.r}, ${brandAccent.g}, ${brandAccent.b}, 0)`);
        glowGrad.addColorStop(0.5, `rgba(${brandAccent.r}, ${brandAccent.g}, ${brandAccent.b}, ${Math.min(0.28, strokeAlpha * 0.42 * effectiveBoost * scale)})`);
        glowGrad.addColorStop(1, `rgba(${brandAccent.r}, ${brandAccent.g}, ${brandAccent.b}, 0)`);
        ctx.strokeStyle = glowGrad;
        ctx.lineWidth = intensity === 'hero' ? (isMobile ? 5.5 : 4.5) : 3.2;
        ctx.stroke();
      }

      ctx.strokeStyle = strokeGrad;
      ctx.lineWidth = isLight
        ? intensity === 'hero' ? 1.55 : 1.15
        : intensity === 'hero' ? (isMobile ? 1.75 : 1.45) : 1.1;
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
      strokeAlpha: number,
      isMobile: boolean
    ) => {
      const steps = Math.max(80, Math.min(180, Math.floor(width / 9)));
      const pts: { x: number; y: number }[] = [];
      const effectiveBoost = !isLight && isMobile ? 1.24 : 1;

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
      vGrad.addColorStop(0, `rgba(${topCol.r}, ${topCol.g}, ${topCol.b}, ${Math.min(0.45, fillAlphaTop * effectiveBoost * scale)})`);
      vGrad.addColorStop(0.55, `rgba(${midCol.r}, ${midCol.g}, ${midCol.b}, ${Math.min(0.24, fillAlphaTop * 0.48 * effectiveBoost * scale)})`);
      vGrad.addColorStop(1, isLight ? 'rgba(238, 243, 240, 0)' : 'rgba(4, 9, 8, 0.08)');

      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let i = 0; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = vGrad;
      ctx.fill();

      const stopIn = isMobile && !isLight ? 0.08 : 0.24;
      const stopOut = isMobile && !isLight ? 0.92 : 0.76;
      const edgeStroke = isMobile && !isLight ? strokeAlpha * 0.35 * scale : 0;

      const hStroke = ctx.createLinearGradient(0, 0, width, 0);
      hStroke.addColorStop(0, `rgba(${topCol.r}, ${topCol.g}, ${topCol.b}, ${edgeStroke})`);
      hStroke.addColorStop(stopIn, `rgba(${topCol.r}, ${topCol.g}, ${topCol.b}, ${Math.min(0.68, strokeAlpha * 0.8 * effectiveBoost * scale)})`);
      hStroke.addColorStop(0.5, `rgba(${softHighlight.r}, ${softHighlight.g}, ${softHighlight.b}, ${Math.min(0.8, strokeAlpha * effectiveBoost * scale)})`);
      hStroke.addColorStop(stopOut, `rgba(${midCol.r}, ${midCol.g}, ${midCol.b}, ${Math.min(0.68, strokeAlpha * 0.8 * effectiveBoost * scale)})`);
      hStroke.addColorStop(1, `rgba(${midCol.r}, ${midCol.g}, ${midCol.b}, ${edgeStroke})`);

      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }

      if (!isLight) {
        ctx.strokeStyle = `rgba(${brandAccent.r}, ${brandAccent.g}, ${brandAccent.b}, ${Math.min(0.22, strokeAlpha * 0.38 * effectiveBoost * scale)})`;
        ctx.lineWidth = isMobile ? 4.5 : 3.5;
        ctx.stroke();
      }

      ctx.strokeStyle = hStroke;
      ctx.lineWidth = isLight ? 0.95 : isMobile ? 1.5 : 1.25;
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
      alpha: number,
      isMobile: boolean
    ) => {
      const steps = Math.max(80, Math.min(180, Math.floor(width / 9)));
      const effectiveDip = isMobile ? archDip * 0.42 : archDip;
      const effectiveBoost = !isLight && isMobile ? 1.2 : 1;
      const edgeAlpha = isMobile && !isLight ? alpha * 0.3 * scale : 0;

      const hGrad = ctx.createLinearGradient(0, 0, width, 0);
      hGrad.addColorStop(0, `rgba(${col.r}, ${col.g}, ${col.b}, ${edgeAlpha})`);
      hGrad.addColorStop(isMobile && !isLight ? 0.08 : 0.22, `rgba(${col.r}, ${col.g}, ${col.b}, ${Math.min(0.55, alpha * 0.78 * effectiveBoost * scale)})`);
      hGrad.addColorStop(0.5, `rgba(${softHighlight.r}, ${softHighlight.g}, ${softHighlight.b}, ${Math.min(0.65, alpha * effectiveBoost * scale)})`);
      hGrad.addColorStop(isMobile && !isLight ? 0.92 : 0.78, `rgba(${col.r}, ${col.g}, ${col.b}, ${Math.min(0.55, alpha * 0.78 * effectiveBoost * scale)})`);
      hGrad.addColorStop(1, `rgba(${col.r}, ${col.g}, ${col.b}, ${edgeAlpha})`);

      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const nx = i / steps;
        const x = nx * width;
        const centerDist = (nx - 0.5) * 2;
        const arch = (1 - centerDist * centerDist) * effectiveDip;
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
      ctx.lineWidth = isLight ? 0.75 : isMobile ? 1.25 : 1.05;
      ctx.stroke();
    };

    const renderFrame = (timeSec: number) => {
      const isMobile = width < 768;
      ctx.clearRect(0, 0, width, height);

      // 1. Crisp twinkling starfield tinted softly toward mint-silver & brand accent
      drawStars(timeSec, isMobile);

      // 2. Curved space-wave ribbons framing below the hero title
      const midY = height * (intensity === 'hero' ? (isMobile && !isLight ? 0.34 : 0.42) : 0.4);
      if (isLight) {
        drawSpaceRibbon(timeSec, midY, 128, 22, 1.05, 0.3, 0.28, 48, sageMid, sageDeep, 0.16, 0.34, isMobile);
        drawSpaceRibbon(timeSec, midY + 34, 144, 26, 1.32, 2.0, -0.22, 34, sageDeep, sageMid, 0.12, 0.28, isMobile);
        drawSpaceRibbon(timeSec, midY + 62, 114, 18, 1.58, 3.8, 0.34, 16, sageMid, sageAccent, 0.095, 0.36, isMobile);

        // 3. Fine orbital contour threads adding airy botanical depth
        drawOrbitContour(timeSec, height * 0.14, 175, 13, 0.9, 0.6, 0.16, sageMid, 0.3, isMobile);
        drawOrbitContour(timeSec, height * 0.57, 98, 18, 1.25, 2.4, -0.2, sageAccent, 0.26, isMobile);

        // 4. Rolling soft eucalyptus horizon waves along the bottom viewport
        drawCosmicHorizon(timeSec, height * 0.68, 28, 0.85, 0.5, 0.22, sageMid, sageDeep, 0.18, 0.3, isMobile);
        drawCosmicHorizon(timeSec, height * 0.78, 30, 1.12, 2.2, -0.24, sageDeep, sageMid, 0.13, 0.28, isMobile);
        drawCosmicHorizon(timeSec, height * 0.87, 24, 1.38, 4.1, 0.28, sageMid, sageAccent, 0.1, 0.3, isMobile);
      } else {
        drawSpaceRibbon(timeSec, midY, 120, isMobile ? 24 : 22, 1.05, 0.3, 0.36, isMobile ? 56 : 50, deepShade, mutedSage, 0.2, 0.52, isMobile);
        drawSpaceRibbon(timeSec, midY + (isMobile ? 34 : 32), 138, isMobile ? 28 : 26, 1.32, 2.0, -0.29, isMobile ? 42 : 36, mutedSage, deepShade, 0.145, 0.44, isMobile);
        drawSpaceRibbon(timeSec, midY + (isMobile ? 64 : 60), 110, isMobile ? 20 : 18, 1.58, 3.8, 0.42, isMobile ? 22 : 18, mutedSage, brandAccent, 0.11, 0.58, isMobile);

        // 3. Fine orbital contour threads adding deep-space depth
        drawOrbitContour(timeSec, height * (isMobile ? 0.15 : 0.16), 175, isMobile ? 14 : 13, 0.9, 0.6, 0.24, mutedSage, 0.32, isMobile);
        drawOrbitContour(timeSec, height * (isMobile ? 0.52 : 0.56), 95, isMobile ? 18 : 17, 1.25, 2.4, -0.28, brandAccent, 0.3, isMobile);

        // 4. Rolling luminous obsidian-teal horizon waves along the bottom viewport
        drawCosmicHorizon(timeSec, height * (isMobile ? 0.64 : 0.7), isMobile ? 26 : 28, 0.85, 0.5, 0.28, deepShade, mutedSage, 0.22, 0.38, isMobile);
        drawCosmicHorizon(timeSec, height * (isMobile ? 0.75 : 0.79), isMobile ? 28 : 30, 1.12, 2.2, -0.31, mutedSage, deepShade, 0.16, 0.36, isMobile);
        drawCosmicHorizon(timeSec, height * (isMobile ? 0.86 : 0.88), isMobile ? 22 : 24, 1.38, 4.1, 0.35, mutedSage, brandAccent, 0.12, 0.42, isMobile);
      }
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
  }, [accentHex, intensity, isLight]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
    >
      {/* Subtle luminous emerald-slate side glows (responsive so mobile stays rich & balanced) */}
      <div
        className="absolute -top-24 -left-16 sm:-left-24 w-[78vw] sm:w-[56vw] max-w-[760px] h-[360px] rounded-full blur-[110px] sm:blur-[130px] transition-colors duration-1000"
        style={{
          backgroundColor: isLight ? '#7BB8A2' : accentHex,
          opacity: isLight
            ? intensity === 'hero' ? 0.38 : 0.22
            : intensity === 'hero' ? 0.2 : 0.11,
        }}
      />
      <div
        className="absolute -top-20 -right-16 sm:-right-24 w-[76vw] sm:w-[54vw] max-w-[740px] h-[350px] rounded-full blur-[110px] sm:blur-[130px]"
        style={{
          backgroundColor: isLight ? '#A1CEBE' : '#2E786A',
          opacity: isLight
            ? intensity === 'hero' ? 0.44 : 0.26
            : intensity === 'hero' ? 0.26 : 0.14,
        }}
      />

      {/* Luminous brand accent glow at the distant bottom horizon */}
      <div
        className="absolute -bottom-28 left-1/2 -translate-x-1/2 w-[110vw] sm:w-[92vw] max-w-[1160px] h-[320px] rounded-full blur-[110px] sm:blur-[130px] transition-colors duration-1000"
        style={{
          backgroundColor: isLight ? '#76B59E' : accentHex,
          opacity: isLight
            ? intensity === 'hero' ? 0.42 : 0.24
            : intensity === 'hero' ? 0.22 : 0.12,
        }}
      />

      {/* Animated brand-matched space waves & subtle starfield/mist */}
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Gentle contrast pocket behind the hero headline without smothering the wave animation */}
      <div
        className="absolute inset-0"
        style={{
          background: isLight
            ? intensity === 'hero'
              ? 'radial-gradient(ellipse 58% 30% at 50% 21%, rgba(238, 243, 240, 0.54) 0%, rgba(238, 243, 240, 0.14) 68%, transparent 100%)'
              : 'radial-gradient(ellipse 68% 36% at 50% 20%, rgba(238, 243, 240, 0.28) 0%, transparent 100%)'
            : intensity === 'hero'
            ? 'radial-gradient(ellipse 56% 24% at 50% 20%, rgba(4, 9, 8, 0.36) 0%, rgba(4, 9, 8, 0.08) 65%, transparent 100%)'
            : 'radial-gradient(ellipse 64% 30% at 50% 18%, rgba(4, 9, 8, 0.22) 0%, transparent 100%)',
        }}
      />
    </div>
  );
};
