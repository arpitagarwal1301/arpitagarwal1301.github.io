import { useEffect, useRef } from "react";

/** Slow drifting fireflies that lean toward the pointer. Decorative only. */
export default function Fireflies({ count = 34 }: { count?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    let w = 0;
    let h = 0;
    let raf = 0;
    const pointer = { x: -999, y: -999 };
    const flies = Array.from({ length: count }, (_, i) => ({
      x: Math.random(),
      y: 0.25 + Math.random() * 0.65,
      vx: 0,
      vy: 0,
      phase: Math.random() * 6.28,
      speed: 0.4 + Math.random() * 0.7,
      size: 1.2 + Math.random() * 1.6,
      seed: i * 7.3,
    }));
    const fit = () => {
      const box = canvas.getBoundingClientRect();
      w = canvas.width = box.width;
      h = canvas.height = box.height;
    };
    const move = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      pointer.x = e.clientX - box.left;
      pointer.y = e.clientY - box.top;
    };
    const frame = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flies) {
        const time = t / 1000;
        let px = f.x * w + Math.sin(time * 0.31 * f.speed + f.seed) * 60;
        let py = f.y * h + Math.cos(time * 0.27 * f.speed + f.seed * 1.7) * 44;
        const dx = pointer.x - px;
        const dy = pointer.y - py;
        const d = Math.hypot(dx, dy);
        const pull = d < 260 ? (1 - d / 260) * 0.9 : 0;
        f.vx += (dx * pull * 0.02 - f.vx) * 0.06;
        f.vy += (dy * pull * 0.02 - f.vy) * 0.06;
        px += f.vx * 26;
        py += f.vy * 26;
        const glow = 0.35 + 0.65 * Math.max(0, Math.sin(time * 1.4 * f.speed + f.phase));
        const g = ctx.createRadialGradient(px, py, 0, px, py, f.size * 7);
        g.addColorStop(0, `rgba(226,230,150,${0.85 * glow})`);
        g.addColorStop(0.25, `rgba(206,214,120,${0.3 * glow})`);
        g.addColorStop(1, "rgba(206,214,120,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, f.size * 7, 0, 6.3);
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    fit();
    window.addEventListener("resize", fit);
    window.addEventListener("pointermove", move);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", fit);
      window.removeEventListener("pointermove", move);
    };
  }, [count]);

  return <canvas ref={ref} className="flies" aria-hidden="true" />;
}
