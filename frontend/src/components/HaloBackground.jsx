import { useEffect, useRef } from 'react';

/**
 * Interactive mouse/touch-reactive luminous Halo background
 * styled in TrustVault's deep navy, electric blue, and violet palette.
 */
export default function HaloBackground({ intensity = 1 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const pointer = {
      x: 0.65,
      y: 0.45,
      targetX: 0.65,
      targetY: 0.45,
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth || 600;
      height = parent.clientHeight || 400;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const updatePointer = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.targetX = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      pointer.targetY = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    };

    const onMouseMove = (e) => updatePointer(e.clientX, e.clientY);
    const onTouchMove = (e) => {
      if (e.touches?.[0]) {
        updatePointer(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });

    let t = 0;
    const render = () => {
      t += 0.014;
      pointer.x += (pointer.targetX - pointer.x) * 0.05;
      pointer.y += (pointer.targetY - pointer.y) * 0.05;

      ctx.clearRect(0, 0, width, height);

      const cx = width * pointer.x + Math.sin(t * 0.8) * 24;
      const cy = height * pointer.y + Math.cos(t * 0.7) * 18;
      const baseRadius = Math.max(width, height) * 0.36;

      // Ambient outer purple/blue glow
      const ambient = ctx.createRadialGradient(
        cx,
        cy,
        baseRadius * 0.05,
        cx,
        cy,
        baseRadius * 1.4
      );
      ambient.addColorStop(0, `rgba(139, 92, 246, ${(0.38 * intensity).toFixed(2)})`);
      ambient.addColorStop(0.4, `rgba(37, 99, 235, ${(0.22 * intensity).toFixed(2)})`);
      ambient.addColorStop(1, 'rgba(5, 8, 20, 0)');
      ctx.fillStyle = ambient;
      ctx.fillRect(0, 0, width, height);

      // Luminous concentric halo ribbons
      const rings = 5;
      for (let i = 0; i < rings; i += 1) {
        const phase = t + i * 1.25;
        const rx = baseRadius * (0.42 + i * 0.14) + Math.sin(phase) * 18;
        const ry = rx * (0.68 + Math.cos(phase * 0.7) * 0.08);
        const rot = phase * 0.18;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);

        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);

        const hueAlpha = (0.28 - i * 0.04) * intensity;
        ctx.strokeStyle =
          i % 2 === 0
            ? `rgba(167, 139, 250, ${hueAlpha.toFixed(3)})`
            : `rgba(56, 189, 248, ${hueAlpha.toFixed(3)})`;
        ctx.lineWidth = 2.2 - i * 0.25;
        ctx.stroke();
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [intensity]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
