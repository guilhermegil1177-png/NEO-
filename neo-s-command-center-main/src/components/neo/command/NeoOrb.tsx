import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, useMemo } from "react";
import * as THREE from "three";

export type OrbState = "idle" | "thinking" | "speaking";

function WireframeSphere({ state }: { state: OrbState }) {
  const inner = useRef<THREE.Mesh>(null);
  const outer = useRef<THREE.LineSegments>(null);
  const ring1 = useRef<THREE.LineSegments>(null);
  const ring2 = useRef<THREE.LineSegments>(null);

  const cyan = useMemo(() => new THREE.Color("#00E5FF"), []);
  const cyanDim = useMemo(() => new THREE.Color("#0088aa"), []);

  // Geometries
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
    const speed = state === "thinking" ? 1.6 : state === "speaking" ? 1.0 : 0.35;
    if (outer.current) {
      outer.current.rotation.y += dt * speed;
      outer.current.rotation.x += dt * speed * 0.4;
    }
    if (inner.current) {
      inner.current.rotation.y -= dt * speed * 0.6;
      inner.current.rotation.z += dt * speed * 0.3;
      const t = performance.now() / 600;
      const pulse = state === "thinking"
        ? 1 + Math.sin(t * 2) * 0.08
        : 1 + Math.sin(t) * 0.03;
      inner.current.scale.setScalar(pulse);
    }
    if (ring1.current) ring1.current.rotation.z += dt * 0.6;
    if (ring2.current) ring2.current.rotation.x -= dt * 0.4;
  });

  return (
    <group>
      {/* Core glowing sphere */}
      <mesh ref={inner} geometry={innerGeom}>
        <meshBasicMaterial color={cyan} transparent opacity={0.18} />
      </mesh>
      <mesh geometry={innerGeom}>
        <meshBasicMaterial color={cyan} wireframe transparent opacity={0.55} />
      </mesh>

      {/* Outer wireframe icosahedron */}
      <lineSegments ref={outer} geometry={outerGeom}>
        <lineBasicMaterial color={cyan} transparent opacity={0.85} />
      </lineSegments>

      {/* Orbital rings */}
      <lineSegments ref={ring1} geometry={ringGeom} rotation={[Math.PI / 3, 0, 0]}>
        <lineBasicMaterial color={cyan} transparent opacity={0.7} />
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
}

export const NeoOrb = ({ state, label = "NEO", context = "AWAITING COMMAND..." }: NeoOrbProps) => {
  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center select-none">
      {/* Glow halo */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div
          className="h-[70%] aspect-square rounded-full blur-3xl opacity-40"
          style={{ background: "radial-gradient(circle, #00E5FF 0%, transparent 65%)" }}
        />
      </div>

      <div className="relative w-full max-w-[420px] aspect-square">
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0, 4], fov: 45 }}
          gl={{ antialias: true, alpha: true }}
        >
          <ambientLight intensity={0.4} />
          <pointLight position={[3, 3, 3]} intensity={0.8} color="#00E5FF" />
          <WireframeSphere state={state} />
        </Canvas>

        {/* Centered label */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="neo-mono text-2xl font-bold text-primary glow-text tracking-[0.3em]">
            {label}
          </span>
        </div>
      </div>

      <div className="text-center mt-4 z-10">
        <p className="neo-mono text-[11px] uppercase tracking-[0.3em] text-primary glow-text">
          {state === "thinking" ? "PROCESSING..." : state === "speaking" ? "TRANSMITTING..." : `${label} ACTIVE`}
        </p>
        <p className="neo-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground mt-1 animate-flicker">
          {context}
        </p>
      </div>
    </div>
  );
};
