"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface PetalData {
  position: [number, number, number];
  speed: number;
  swayAmp: number;
  swayFreq: number;
  rotSpeed: [number, number, number];
  scale: number;
  phase: number;
  isGold: boolean;
}

function FloatingPetalsScene({ count, accentColor }: { count: number; accentColor: string }) {
  const groupRef = useRef<THREE.Group>(null);

  const petals = useMemo<PetalData[]>(() => {
    const items: PetalData[] = [];
    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random distribution for consistent elegance
      const seed = (i + 1) * 9301 + 49297;
      const r1 = ((seed * 1.1) % 233280) / 233280;
      const r2 = ((seed * 3.7) % 233280) / 233280;
      const r3 = ((seed * 7.3) % 233280) / 233280;
      const r4 = ((seed * 11.9) % 233280) / 233280;
      items.push({
        position: [(r1 - 0.5) * 14, (r2 - 0.5) * 10, (r3 - 0.5) * 4 - 1],
        speed: 0.14 + r4 * 0.22,
        swayAmp: 0.25 + r2 * 0.4,
        swayFreq: 0.4 + r1 * 0.5,
        rotSpeed: [0.25 + r3 * 0.4, 0.2 + r4 * 0.4, 0.1 + r1 * 0.25],
        scale: i % 3 === 0 ? 0.045 + r3 * 0.035 : 0.08 + r4 * 0.08,
        phase: r2 * Math.PI * 2,
        isGold: i % 3 === 0,
      });
    }
    return items;
  }, [count]);

  const petalGeom = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, -1);
    shape.bezierCurveTo(0.8, -0.5, 0.9, 0.6, 0, 1);
    shape.bezierCurveTo(-0.9, 0.6, -0.8, -0.5, 0, -1);
    return new THREE.ShapeGeometry(shape, 10);
  }, []);

  const dustGeom = useMemo(() => new THREE.CircleGeometry(1, 8), []);

  useEffect(() => {
    return () => {
      petalGeom.dispose();
      dustGeom.dispose();
    };
  }, [petalGeom, dustGeom]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const children = groupRef.current?.children;
    if (!children) return;
    for (let i = 0; i < petals.length; i++) {
      const mesh = children[i] as THREE.Mesh;
      const p = petals[i];
      if (!mesh) continue;
      const yCycle = ((p.position[1] - t * p.speed + 5) % 10 + 10) % 10 - 5;
      mesh.position.y = yCycle;
      mesh.position.x = p.position[0] + Math.sin(t * p.swayFreq + p.phase) * p.swayAmp;
      mesh.rotation.x = t * p.rotSpeed[0] + p.phase;
      mesh.rotation.y = t * p.rotSpeed[1];
      mesh.rotation.z = t * p.rotSpeed[2];
    }
  });

  return (
    <group ref={groupRef}>
      {petals.map((p, idx) => (
        <mesh
          key={idx}
          position={p.position}
          scale={p.isGold ? p.scale : [p.scale * 0.72, p.scale * 1.15, p.scale]}
          geometry={p.isGold ? dustGeom : petalGeom}
        >
          <meshBasicMaterial
            color={p.isGold ? accentColor : idx % 2 === 0 ? "#F6ECE6" : "#DFB7B2"}
            transparent
            opacity={p.isGold ? 0.55 : 0.34}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

export default function AmbientPetalsCanvas({
  accentColor = "#C5A46D",
  density = 30,
  className = "",
}: {
  accentColor?: string;
  density?: number;
  className?: string;
}) {
  const [enabled, setEnabled] = useState(false);
  const [count, setCount] = useState(density);

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;
    const isMobile = window.innerWidth < 768;
    setCount(isMobile ? Math.min(14, density) : density);
    setEnabled(true);
  }, [density]);

  if (!enabled) return null;

  return (
    <div className={`pointer-events-none ${className}`} aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 6], fov: 45 }}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      >
        <FloatingPetalsScene count={count} accentColor={accentColor} />
      </Canvas>
    </div>
  );
}

