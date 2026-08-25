import React, { useEffect, useRef } from "react";

export type NeoState = "idle" | "thinking" | "speaking";

interface ThoughtCloudProps {
  state?: NeoState;
  className?: string;
}

export default function ThoughtCloud({ state = "idle", className = "" }: ThoughtCloudProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<NeoState>(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf: number;
    let w = 0, h = 0, cx = 0, cy = 0;
    const dpr = window.devicePixelRatio || 1;

    function resize() {
      const rect = canvas!.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas!.width = w * dpr;
      canvas!.height = h * dpr;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      cx = w / 2;
      cy = h / 2;
    }
    resize();
    window.addEventListener("resize", resize);

    // --- Brain silhouette (anatomically-inspired point cloud) ---
    interface BrainPoint { x0: number; y0: number; z0: number; glow: number }
    const brainPoints: BrainPoint[] = [];
    const NB = 420;

    function brainRadius(theta: number, phi: number) {
      let r = 1;
      r *= 1 + 0.12 * Math.cos(phi);
      r += 0.14 * Math.exp(-Math.pow(theta / 0.9, 2)) * Math.cos(phi) * 0.8;
      r += 0.14 * Math.exp(-Math.pow((theta - Math.PI * 2) / 0.9, 2)) * Math.cos(phi) * 0.8;
      r -= 0.10 * Math.exp(-Math.pow((theta - Math.PI) / 0.6, 2)) * Math.max(0, Math.cos(phi));
      const sideBulge =
        Math.exp(-Math.pow((theta - Math.PI / 2) / 0.5, 2)) +
        Math.exp(-Math.pow((theta - 1.5 * Math.PI) / 0.5, 2));
      r += 0.13 * sideBulge * Math.exp(-Math.pow((phi + 0.35) / 0.35, 2));
      r += 0.22 * Math.exp(-Math.pow((theta - Math.PI) / 0.35, 2)) * Math.exp(-Math.pow((phi + 0.55) / 0.3, 2));
      if (phi < -0.55) r *= 0.9;
      r +=
        0.045 * Math.sin(theta * 9 + phi * 5) +
        0.035 * Math.sin(theta * 14 - phi * 7 + 1.3) +
        0.03 * Math.sin(theta * 5 + phi * 11 + 2.1) +
        0.025 * Math.sin(theta * 20 + phi * 3);
      return r;
    }

    function brainShape(theta: number, phi: number, hemisphereSign: number) {
      const r = brainRadius(theta, phi);
      let x = Math.cos(phi) * Math.cos(theta) * r;
      let y = Math.sin(phi) * r * 0.92;
      let z = Math.cos(phi) * Math.sin(theta) * r;
      x += hemisphereSign * 0.05;
      return { x, y, z };
    }

    for (let i = 0; i < NB; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() * 2 - 1) * Math.PI * 0.5;
      const hemisphereSign = Math.cos(theta) >= 0 ? 1 : -1;
      const p = brainShape(theta, phi, hemisphereSign);
      const glow = Math.exp(-((p.x + 0.15) ** 2 + (p.y + 0.05) ** 2 + p.z ** 2) / 0.35);
      brainPoints.push({ x0: p.x, y0: p.y, z0: p.z, glow });
    }

    // Loose outer plexus network
    interface Point3 { x0: number; y0: number; z0: number }
    const plexusPoints: Point3[] = [];
    const NP = 260;
    for (let i = 0; i < NP; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() * 2 - 1) * Math.PI * 0.5;
      const rad = 1.4 + Math.random() * 0.9;
      plexusPoints.push({
        x0: Math.cos(phi) * Math.cos(theta) * rad,
        y0: Math.sin(phi) * rad * 0.9,
        z0: Math.cos(phi) * Math.sin(theta) * rad,
      });
    }

    // Nebula fog particles (built once)
    interface NebulaPoint { x0: number; y0: number; z0: number; tw: number; tws: number; size: number }
    const nebula: NebulaPoint[] = [];
    const NN = 260;
    for (let i = 0; i < NN; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() * 2 - 1) * Math.PI * 0.5;
      const rad = Math.pow(Math.random(), 1.5) * 0.75;
      const cx0 = -0.15, cy0 = -0.05, cz0 = 0.05;
      nebula.push({
        x0: cx0 + Math.cos(phi) * Math.cos(theta) * rad,
        y0: cy0 + Math.sin(phi) * rad * 0.85,
        z0: cz0 + Math.cos(phi) * Math.sin(theta) * rad,
        tw: Math.random() * Math.PI * 2,
        tws: 0.02 + Math.random() * 0.05,
        size: 0.5 + Math.random() * 1.4,
      });
    }

    interface Spark { p: BrainPoint; life: number; maxLife: number }
    const sparks: Spark[] = [];
    function spawnSpark(pool: BrainPoint[]) {
      const p = pool[Math.floor(Math.random() * pool.length)];
      sparks.push({ p, life: 0, maxLife: 15 + Math.random() * 18 });
    }

    let t = 0;
    let rotY = 0;

    function project(px: number, py: number, pz: number, baseR: number, rY: number, rX: number) {
      let x = px * Math.cos(rY) - pz * Math.sin(rY);
      let z = px * Math.sin(rY) + pz * Math.cos(rY);
      let y = py * Math.cos(rX) - z * Math.sin(rX);
      z = py * Math.sin(rX) + z * Math.cos(rX);
      const perspective = 1 / (2 - z * 0.55);
      return { x: cx + x * baseR * perspective, y: cy + y * baseR * perspective, z, depth: perspective };
    }

    function draw() {
      t += 1;
      const st = stateRef.current;
      const intensity = st === "thinking" ? 1.5 : st === "speaking" ? 1.9 : 1;
      const speed = st === "thinking" ? 0.006 : st === "speaking" ? 0.01 : 0.003;

      ctx!.fillStyle = "rgba(2,5,9,0.32)";
      ctx!.fillRect(0, 0, w, h);

      rotY += speed;
      const rotX = 0.1 + Math.sin(t * 0.002) * 0.03;

      const baseR = Math.min(w, h) * 0.32;
      const pulse = 1 + Math.sin(t * 0.05) * 0.015 * intensity;

      // Nebula fog (starry mist, no hard core)
      nebula.forEach((n) => {
        const proj = project(n.x0, n.y0, n.z0, baseR * pulse, rotY, rotX);
        if (proj.depth < 0.4) return;
        n.tw += n.tws;
        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(n.tw));
        const alpha = 0.5 * twinkle * proj.depth * intensity * 0.55;
        ctx!.fillStyle = `rgba(180,235,255,${alpha})`;
        ctx!.beginPath();
        ctx!.arc(proj.x, proj.y, n.size * proj.depth, 0, Math.PI * 2);
        ctx!.fill();
      });

      // Loose outer plexus network
      const plexusProj = plexusPoints.map((p) => project(p.x0, p.y0, p.z0, baseR * pulse, rotY * 0.5, rotX));
      ctx!.lineWidth = 0.5;
      for (let i = 0; i < plexusProj.length; i++) {
        for (let j = i + 1; j < plexusProj.length; j++) {
          const a = plexusProj[i], b = plexusProj[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < (baseR * 0.5) * (baseR * 0.5)) {
            const avgDepth = (a.depth + b.depth) / 2;
            const alpha = Math.max(0, Math.min(1, (avgDepth - 0.5) * 1.1)) * 0.13;
            if (alpha <= 0.008) continue;
            ctx!.strokeStyle = `rgba(70,190,215,${alpha})`;
            ctx!.beginPath();
            ctx!.moveTo(a.x, a.y);
            ctx!.lineTo(b.x, b.y);
            ctx!.stroke();
          }
        }
      }
      plexusProj.forEach((p) => {
        if (p.depth < 0.45) return;
        ctx!.fillStyle = `rgba(120,220,235,${0.4 * p.depth})`;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, 1.1 * p.depth, 0, Math.PI * 2);
        ctx!.fill();
      });

      // Brain mesh
      const brainProj = brainPoints.map((p) => {
        const proj = project(p.x0, p.y0, p.z0, baseR * pulse, rotY, rotX);
        return { ...proj, glow: p.glow };
      });
      ctx!.lineWidth = 0.6;
      for (let i = 0; i < brainProj.length; i++) {
        for (let j = i + 1; j < brainProj.length; j++) {
          const a = brainProj[i], b = brainProj[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < (baseR * 0.16) * (baseR * 0.16)) {
            const avgDepth = (a.depth + b.depth) / 2;
            const avgGlow = (a.glow + b.glow) / 2;
            const alpha = Math.max(0, Math.min(1, (avgDepth - 0.5) * 1.3)) * (0.28 + avgGlow * 0.4);
            if (alpha <= 0.015) continue;
            ctx!.strokeStyle =
              avgGlow > 0.35 ? `rgba(210,250,255,${alpha})` : `rgba(60,190,215,${alpha * 0.8})`;
            ctx!.beginPath();
            ctx!.moveTo(a.x, a.y);
            ctx!.lineTo(b.x, b.y);
            ctx!.stroke();
          }
        }
      }
      brainProj.forEach((p, i) => {
        if (p.depth < 0.45) return;
        const size = (0.7 + p.glow * 1.6) * p.depth * intensity;
        ctx!.fillStyle =
          p.glow > 0.3 ? `rgba(230,255,255,${(0.5 + p.glow * 0.4) * p.depth})` : `rgba(90,215,230,${0.4 * p.depth})`;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, size, 0, Math.PI * 2);
        ctx!.fill();
      });

      // Sparks
      if (Math.random() < 0.28) spawnSpark(brainPoints);
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += 1;
        if (s.life >= s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        const proj = project(s.p.x0, s.p.y0, s.p.z0, baseR * pulse, rotY, rotX);
        if (proj.depth < 0.42) continue;
        const alpha = 1 - s.life / s.maxLife;
        ctx!.fillStyle = `rgba(200,250,255,${alpha * 0.9})`;
        ctx!.beginPath();
        ctx!.arc(proj.x, proj.y, 1.6 * proj.depth, 0, Math.PI * 2);
        ctx!.fill();
      }

      raf = requestAnimationFrame(draw);
    }
    draw();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div className={`relative w-full aspect-square ${className}`}>
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
