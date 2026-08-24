// NEO AI — Thought Cloud: rede neural viva em canvas 2D
// Substitui o NeoOrb 3D por uma nuvem de pensamentos que pulsa e reage em tempo real.
// Mantém a mesma interface (OrbState, props) para que o CommandCenter só precise
// de trocar o import.
import { useEffect, useRef } from "react";
import { Mic, MicOff, Volume2 } from "lucide-react";

export type OrbState = "idle" | "listening" | "thinking" | "speaking";

interface Node {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
  speed: number;
  core: boolean;
}

const CYAN = "0, 229, 255";
const GREEN = "0, 255, 136";

function useThoughtNetwork(canvasRef: React.RefObject<HTMLCanvasElement>, state: OrbState) {
  const nodesRef = useRef<Node[]>([]);
  const rafRef = useRef<number>();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;

    function resize() {
      const rect = canvas!.getBoundingClientRect();
      canvas!.width = rect.width * dpr;
      canvas!.height = rect.height * dpr;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    const rect = canvas.getBoundingClientRect();
    const NODE_COUNT = Math.max(28, Math.floor((rect.width * rect.height) / 4200));
    nodesRef.current = Array.from({ length: NODE_COUNT }, (_, i) => ({
      x: Math.random() * rect.width,
      y: Math.random() * rect.height,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.22,
      r: 1.2 + Math.random() * 1.6,
      phase: Math.random() * Math.PI * 2,
      speed: 0.02 + Math.random() * 0.03,
      core: i < 5,
    }));

    function tick() {
      const r2 = canvas!.getBoundingClientRect();
      ctx!.clearRect(0, 0, r2.width, r2.height);

      const color = state === "listening" ? GREEN : CYAN;
      const intensity =
        state === "thinking" ? 1 : state === "listening" ? 0.85 : state === "speaking" ? 0.6 : 0.2;
      const speedFactor = 0.35 + intensity * 1.5;

      const nodes = nodesRef.current;
      nodes.forEach((n) => {
        n.x += n.vx * speedFactor;
        n.y += n.vy * speedFactor;
        if (n.x < 0 || n.x > r2.width) n.vx *= -1;
        if (n.y < 0 || n.y > r2.height) n.vy *= -1;
        n.phase += n.speed * speedFactor;
      });

      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const maxDist = Math.min(r2.width, r2.height) * 0.22;
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * (0.08 + intensity * 0.3);
            ctx!.strokeStyle = `rgba(${color}, ${alpha})`;
            ctx!.lineWidth = 0.6;
            ctx!.beginPath();
            ctx!.moveTo(a.x, a.y);
            ctx!.lineTo(b.x, b.y);
            ctx!.stroke();
          }
        }
      }

      nodes.forEach((n) => {
        const pulse = 0.5 + Math.sin(n.phase) * 0.5;
        const baseAlpha = n.core ? 0.95 : 0.55;
        ctx!.beginPath();
        ctx!.arc(n.x, n.y, n.r + pulse * (n.core ? 1.8 : 0.8), 0, Math.PI * 2);
        ctx!.fillStyle = n.core
          ? `rgba(${color}, ${baseAlpha * pulse})`
          : `rgba(${color}, ${baseAlpha * pulse * 0.6})`;
        ctx!.shadowColor = `rgba(${color}, 0.9)`;
        ctx!.shadowBlur = n.core ? 10 : 3;
        ctx!.fill();
      });
      ctx!.shadowBlur = 0;

      rafRef.current = requestAnimationFrame(tick);
    }
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  // Burst de novos nós quando o estado muda para thinking/speaking — simula
  // um novo pensamento a formar-se.
  const prevState = useRef<OrbState>(state);
  useEffect(() => {
    if (prevState.current === state) return;
    prevState.current = state;
    const canvas = canvasRef.current;
    if (!canvas || (state !== "thinking" && state !== "speaking")) return;
    const rect = canvas.getBoundingClientRect();
    const burst: Node[] = Array.from({ length: 6 }, () => ({
      x: rect.width / 2 + (Math.random() - 0.5) * rect.width * 0.3,
      y: rect.height / 2 + (Math.random() - 0.5) * rect.height * 0.3,
      vx: (Math.random() - 0.5) * 1,
      vy: (Math.random() - 0.5) * 1,
      r: 1.6 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
      speed: 0.05,
      core: true,
    }));
    nodesRef.current = [...nodesRef.current.slice(6), ...burst];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
}

interface ThoughtCloudProps {
  state: OrbState;
  label?: string;
  context?: string;
  onVoiceStart?: () => void;
  onVoiceStop?: () => void;
  voiceActive?: boolean;
}

export const ThoughtCloud = ({
  state,
  label = "NEO",
  context = "AWAITING COMMAND...",
  onVoiceStart,
  onVoiceStop,
  voiceActive = false,
}: ThoughtCloudProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useThoughtNetwork(canvasRef, state);

  const statusText =
    state === "thinking"
      ? "A PENSAR..."
      : state === "listening"
      ? "A OUVIR..."
      : state === "speaking"
      ? "A TRANSMITIR..."
      : `${label} ATIVO`;

  const glowColor = state === "listening" ? "#00FF88" : "#00E5FF";

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center select-none">
      <div className="relative w-full flex-1 min-h-[180px]">
        <canvas ref={canvasRef} className="w-full h-full block" />

        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span
            className="neo-mono text-lg sm:text-xl font-bold tracking-[0.3em] transition-colors duration-300"
            style={{ color: glowColor, textShadow: `0 0 12px ${glowColor}99` }}
          >
            {label}
          </span>
        </div>

        {(onVoiceStart || onVoiceStop) && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 pointer-events-auto">
            <button
              onMouseDown={onVoiceStart}
              onMouseUp={onVoiceStop}
              onTouchStart={(e) => {
                e.preventDefault();
                onVoiceStart?.();
              }}
              onTouchEnd={(e) => {
                e.preventDefault();
                onVoiceStop?.();
              }}
              disabled={state === "thinking"}
              className="group relative h-11 w-11 rounded-full border flex items-center justify-center transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
              style={{
                borderColor: voiceActive ? "#00FF88" : "#00E5FF44",
                background: voiceActive ? "rgba(0,255,136,0.15)" : "rgba(0,229,255,0.05)",
                boxShadow: voiceActive ? "0 0 20px #00FF8866" : "none",
              }}
              title={voiceActive ? "Soltar para processar" : "Segurar para falar"}
            >
              {state === "speaking" ? (
                <Volume2 className="h-4 w-4" style={{ color: glowColor }} />
              ) : voiceActive ? (
                <Mic className="h-4 w-4 text-green-400 animate-pulse" />
              ) : (
                <MicOff className="h-4 w-4 text-primary/60 group-hover:text-primary transition-colors" />
              )}
            </button>
          </div>
        )}
      </div>

      <div className="text-center mt-2 z-10 px-2">
        <p
          className="neo-mono text-[10px] sm:text-[11px] uppercase tracking-[0.25em] transition-colors duration-300"
          style={{ color: glowColor, textShadow: `0 0 8px ${glowColor}88` }}
        >
          {statusText}
        </p>
        <p className="neo-mono text-[9px] sm:text-[10px] uppercase tracking-[0.2em] text-muted-foreground mt-1 animate-flicker truncate max-w-[280px] mx-auto">
          {context}
        </p>
      </div>
    </div>
  );
};
