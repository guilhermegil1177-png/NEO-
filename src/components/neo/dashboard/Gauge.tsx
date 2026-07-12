import { motion } from "framer-motion";

interface GaugeProps {
  label: string;
  value: number;       // 0..100
  display?: string;    // text under the dial
  size?: number;
}

/**
 * Half-circle neon gauge.
 */
export const Gauge = ({ label, value, display, size = 78 }: GaugeProps) => {
  const v = Math.max(0, Math.min(100, value));
  const r = size / 2 - 6;
  const cx = size / 2;
  const cy = size / 2;
  const circ = Math.PI * r; // half-circle perimeter
  const dash = (circ * v) / 100;

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={size} height={size / 2 + 10} viewBox={`0 0 ${size} ${size / 2 + 10}`}>
        {/* Track */}
        <path
          d={`M ${6} ${cy} A ${r} ${r} 0 0 1 ${size - 6} ${cy}`}
          fill="none"
          stroke="hsl(var(--primary) / 0.15)"
          strokeWidth={4}
          strokeLinecap="round"
        />
        {/* Active */}
        <motion.path
          d={`M ${6} ${cy} A ${r} ${r} 0 0 1 ${size - 6} ${cy}`}
          fill="none"
          stroke="hsl(var(--primary))"
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ}`}
          initial={{ strokeDasharray: `0 ${circ}` }}
          animate={{ strokeDasharray: `${dash} ${circ}` }}
          transition={{ duration: 1, ease: "easeOut" }}
          style={{ filter: "drop-shadow(0 0 6px hsl(var(--primary) / 0.8))" }}
        />
        {/* Tick marks */}
        {[0, 25, 50, 75, 100].map((t) => {
          const a = Math.PI - (Math.PI * t) / 100;
          const x1 = cx + Math.cos(a) * (r - 5);
          const y1 = cy - Math.sin(a) * (r - 5);
          const x2 = cx + Math.cos(a) * (r + 1);
          const y2 = cy - Math.sin(a) * (r + 1);
          return (
            <line
              key={t}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="hsl(var(--primary) / 0.5)"
              strokeWidth={1}
            />
          );
        })}
      </svg>
      <div className="flex flex-col items-center -mt-1">
        <span className="neo-mono text-[11px] font-bold text-primary glow-text leading-none">
          {display ?? `${Math.round(v)}%`}
        </span>
        <span className="neo-mono text-[8px] uppercase tracking-[0.2em] text-muted-foreground mt-0.5">
          {label}
        </span>
      </div>
    </div>
  );
};
