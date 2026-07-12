import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, useMemo } from "react";
import * as THREE from "three";
import { Mic, MicOff, Volume2 } from "lucide-react";

export type OrbState = "idle" | "listening" | "thinking" | "speaking";

function WireframeSphere({ state }: { state: OrbState }) {
  const inner = useRef<THREE.Mesh>(null);
  const outer = useRef<THREE.LineSegments>(null);
  const ring1 = useRef<THREE.LineSegments>(null);
  const ring2 = useRef<THREE.LineSegments>(null);

  const cyan = useMemo(() => new THREE.Color("#00E5FF"), []);
  const cyanDim = useMemo(() => new THREE.Color("#0088aa"), []);
  const green = useMemo(() => new THREE.Color("#00FF88"), []);

  const innerGeom = useMemo(() => new THREE.IcosahedronGeometry(0.85, 1), []);
  const outerGeom = useMemo(
    () => new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.25, 1)),
    []
  );
  const ringGeom = useMemo(
    () => new THREE.EdgesGeometry(new THREE.TorusGeometry(1.55, 0.01, 8, 64)),
    []
  );

  useFrame((_, dt) => {
    const speed =
      state === "thinking" ? 1.6 :
      state === "listening" ? 2.2 :
      state === "speaking" ? 1.0 : 0.35;

    if (outer.current) {
      outer.current.rotation.y += dt * speed;
      outer.current.rotation.x += dt * speed * 0.4;
      const mat = outer.current.material as THREE.LineBasicMaterial;
      mat.color = state === "listening" ? green : cyan;
    }
    if (inner.current) {
      inner.current.rotation.y -= dt * speed * 0.6;
      inner.current.rotation.z += dt * speed * 0.3;
      const t = performance.now() / 600;
      const pulse =
        state === "thinking" ? 1 + Math.sin(t * 2) * 0.08 :
        state === "listening" ? 1 + Math.sin(t * 3) * 0.12 :
        1 + Math.sin(t) * 0.03;
      inner.current.scale.setScalar(pulse);
      const mat = inner.current.material as THREE.MeshBasicMaterial;
      mat.color = state === "listening" ? green : cyan;
    }
    if (ring1.current) ring1.current.rotation.z += dt * (state === "listening" ? 1.2 : 0.6);
    if (ring2.current) ring2.current.rotation.x -= dt * (state === "listening" ? 0.9 : 0.4);
  });

  return (
    <group>
      <mesh ref={inner} geometry={innerGeom}>
        <meshBasicMaterial color={state === "listening" ? green : cyan} transparent opacity={0.18} />
      </mesh>
      <mesh geometry={innerGeom}>
        <meshBasicMaterial color={state === "listening" ? green : cyan} wireframe transparent opacity={0.55} />
      </mesh>
      <lineSegments ref={outer} geometry={outerGeom}>
        <lineBasicMaterial color={state === "listening" ? green : cyan} transparent opacity={0.85} />
      </lineSegments>
      <lineSegments ref={ring1} geometry={ringGeom} rotation={[Math.PI / 3, 0, 0]}>
        <lineBasicMaterial color={state === "listening" ? green : cyan} transparent opacity={0.7} />
      </lineSegments>
      <lineSegments ref={ring2} geometry={ringGeom} rotation={[0, Math.PI / 4, Math.PI / 2.5]}>
        <lineBasicMaterial color={cyanDim} transparent opacity={0.55} />
      </lineSegments>
    </group>
  );
}

interface NeoOrbProps {
  state: OrbState;
  label?: string;
  context?: string;
  onVoiceStart?: () => void;
  onVoiceStop?: () => void;
  voiceActive?: boolean;
}

export const NeoOrb = ({
  state,
  label = "NEO",
  context = "AWAITING COMMAND...",
  onVoiceStart,
  onVoiceStop,
  voiceActive = false,
}: NeoOrbProps) => {
  const statusText =
    state === "thinking" ? "PROCESSING..." :
    state === "listening" ? "LISTENING..." :
    state === "speaking" ? "TRANSMITTING..." :
    `${label} ACTIVE`;

  const glowColor = state === "listening" ? "#00FF88" : "#00E5FF";

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center select-none">
      {/* Glow halo */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div
          className="h-[70%] aspect-square rounded-full blur-3xl transition-all duration-500"
          style={{
            background: `radial-gradient(circle, ${glowColor} 0%, transparent 65%)`,
            opacity: state === "listening" ? 0.55 : 0.4,
          }}
        />
      </div>

      <div className="relative w-full max-w-[420px] aspect-square">
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0, 4], fov: 45 }}
          gl={{ antialias: true, alpha: true }}
        >
          <ambientLight intensity={0.4} />
          <pointLight position={[3, 3, 3]} intensity={0.8} color={glowColor} />
          <WireframeSphere state={state} />
        </Canvas>

        {/* Center label */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span
            className="neo-mono text-2xl font-bold tracking-[0.3em] transition-colors duration-300"
            style={{
              color: glowColor,
              textShadow: `0 0 12px ${glowColor}99`,
            }}
          >
            {label}
          </span>
        </div>

        {/* Voice button — bottom of orb */}
        {(onVoiceStart || onVoiceStop) && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 pointer-events-auto">
            <button
              onMouseDown={onVoiceStart}
              onMouseUp={onVoiceStop}
              onTouchStart={(e) => { e.preventDefault(); onVoiceStart?.(); }}
              onTouchEnd={(e) => { e.preventDefault(); onVoiceStop?.(); }}
              disabled={state === "thinking"}
              className="group relative h-10 w-10 rounded-full border flex items-center justify-center transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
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

      <div className="text-center mt-4 z-10">
        <p
          className="neo-mono text-[11px] uppercase tracking-[0.3em] transition-colors duration-300"
          style={{ color: glowColor, textShadow: `0 0 8px ${glowColor}88` }}
        >
          {statusText}
        </p>
        <p className="neo-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground mt-1 animate-flicker">
          {context}
        </p>
      </div>
    </div>
  );
};
