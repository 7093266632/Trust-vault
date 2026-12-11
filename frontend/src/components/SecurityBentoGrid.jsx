import { ArrowRight, Lock, ShieldCheck } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

function ConnectedSphereCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const points = Array.from({ length: 70 }, () => {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      return {
        x: Math.sin(phi) * Math.cos(theta),
        y: Math.sin(phi) * Math.sin(theta),
        z: Math.cos(phi),
      };
    });

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth || 300;
      height = parent.clientHeight || 300;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    let angleY = 0;
    let angleX = 0.2;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      angleY += 0.004;
      angleX += 0.0015;

      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);
      const cosX = Math.cos(angleX);
      const sinX = Math.sin(angleX);
      const radius = Math.min(width, height) * 0.38;
      const cx = width * 0.55;
      const cy = height * 0.52;

      const projected = points.map((p) => {
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.z * cosY + p.x * sinY;
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = z1 * cosX + p.y * sinX;
        const scale = 2.6 / (2.6 - z2);
        return {
          x: cx + x1 * radius * scale,
          y: cy + y2 * radius * scale,
          z: z2,
        };
      });

      ctx.lineWidth = 0.8;
      for (let i = 0; i < projected.length; i += 1) {
        for (let j = i + 1; j < projected.length; j += 1) {
          const dx = projected[i].x - projected[j].x;
          const dy = projected[i].y - projected[j].y;
          const dist = Math.hypot(dx, dy);
          if (dist < radius * 0.55) {
            const alpha = (1 - dist / (radius * 0.55)) * 0.35;
            ctx.strokeStyle = `rgba(15, 23, 42, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(projected[i].x, projected[i].y);
            ctx.lineTo(projected[j].x, projected[j].y);
            ctx.stroke();
          }
        }
      }

      rafId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="h-full w-full opacity-75" />;
}

function HalftoneWaveCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth || 400;
      height = parent.clientHeight || 300;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    let time = 0;
    const render = () => {
      ctx.clearRect(0, 0, width, height);
      time += 0.035;

      const spacing = 16;
      const cols = Math.ceil(width / spacing);
      const rows = Math.ceil(height / spacing);
      const cx = width * 0.55;
      const cy = height * 0.5;

      for (let gx = 0; gx <= cols; gx += 1) {
        for (let gy = 0; gy <= rows; gy += 1) {
          const x = gx * spacing;
          const y = gy * spacing;
          const dist = Math.hypot(x - cx, y - cy) * 0.035;
          const wave = Math.sin(dist - time) * 0.5 + 0.5;
          const r = 1 + wave * 2.8;
          const mix = gy / Math.max(1, rows);
          ctx.fillStyle =
            mix > 0.5
              ? `rgba(139, 92, 246, ${(0.25 + wave * 0.65).toFixed(2)})`
              : `rgba(59, 130, 246, ${(0.25 + wave * 0.65).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="h-full w-full" />;
}

export default function SecurityBentoGrid() {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {/* Card 1: Light / Abstract Network Sphere */}
      <article className="relative flex min-h-[340px] flex-col justify-between overflow-hidden rounded-[2rem] border border-slate-200 bg-slate-50 p-7 text-navy-900 shadow-soft">
        <div className="pointer-events-none absolute inset-0 top-10">
          <ConnectedSphereCanvas />
        </div>

        <header className="relative z-10 flex items-center justify-between text-xs font-mono tracking-tight">
          <span className="inline-flex items-center gap-1.5 font-semibold text-navy-900">
            <Lock className="h-4 w-4 text-blue-600" />
            trustvault
          </span>
          <span className="uppercase tracking-widest text-slate-400">
            Sector.01
          </span>
        </header>

        <div className="relative z-10 mt-auto">
          <h3 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
            Private by default.
            <br />
            Zero public URLs.
          </h3>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-600">
            Storage paths stay hidden server-side and files live outside the public web root.
          </p>
        </div>
      </article>

      {/* Card 2: Blue-Purple Grid / Adaptive Permissions */}
      <article className="relative flex min-h-[340px] flex-col justify-between overflow-hidden rounded-[2rem] border border-blue-500/30 bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 p-7 text-white shadow-glow">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
            backgroundSize: '1.5rem 1.5rem',
          }}
        />

        <header className="relative z-10 flex items-center justify-between text-xs font-mono tracking-tight">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <ShieldCheck className="h-4 w-4 text-blue-200" />
            trustvault
          </span>
          <span className="uppercase tracking-widest text-white/70">
            Sector.02
          </span>
        </header>

        <div className="relative z-10 mt-auto">
          <h3 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Scoped permissions.
            <br />
            Instant revocation.
          </h3>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-blue-100">
            Every view and download queries MongoDB live—revoked recipients lose access immediately.
          </p>
        </div>
      </article>

      {/* Card 3: Dark Animated Halftone / Tamper-Evident Audit */}
      <article className="relative col-span-1 flex min-h-[290px] flex-col justify-between overflow-hidden rounded-[2rem] border border-purple-500/20 bg-[#050814] p-8 text-white shadow-2xl md:col-span-2 md:flex-row">
        <div className="pointer-events-none absolute inset-0 md:left-1/3">
          <HalftoneWaveCanvas />
        </div>

        <header className="relative z-10 flex items-center justify-between gap-4 text-xs font-mono text-white/90 md:flex-col md:items-start md:justify-start">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <ShieldCheck className="h-4 w-4 text-purple-400" />
            trustvault
          </span>
          <span className="uppercase tracking-widest text-slate-400">
            Sector.03
          </span>
        </header>

        <div className="relative z-10 mt-auto max-w-md md:mt-0 md:self-end md:text-right">
          <h3 className="text-3xl font-extrabold uppercase tracking-tight sm:text-4xl">
            SHA-256
            <br />
            Audit Chain.
          </h3>
          <p className="mt-3 text-xs leading-relaxed text-slate-300 md:ml-auto md:max-w-[260px]">
            Append-only sequence-numbered logs with real-time cryptographic integrity verification.
          </p>
          <div className="mt-5 md:flex md:justify-end">
            <Link to="/audit-logs" className="tv-btn-primary text-xs">
              Inspect Audit Console
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </article>
    </div>
  );
}
