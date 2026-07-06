import { useMemo, useRef, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ScreenQuad } from "@react-three/drei";
import { EffectComposer, Bloom, Noise, Vignette } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import * as THREE from "three";
import { vertexShader, fragmentShader } from "./organShader";
import { REGIMES } from "../regimes";

export interface Descent {
  target: number; // 0..last, set from scroll
  smooth: number; // 0..last, eased every frame
}

export type Override = { ice: number; crack: number } | null;

const LAST = REGIMES.length - 1;

function iceAt(s: number) {
  const c = Math.max(0, Math.min(LAST, s));
  const lo = Math.floor(c);
  const hi = Math.min(LAST, lo + 1);
  const frac = c - lo;
  return REGIMES[lo].ice + (REGIMES[hi].ice - REGIMES[lo].ice) * frac;
}

function Organ({
  descentRef,
  override,
}: {
  descentRef: MutableRefObject<Descent>;
  override: Override;
}) {
  const mat = useRef<THREE.ShaderMaterial>(null!);
  const { size, viewport } = useThree();

  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIce: { value: 0 },
      uCrack: { value: 0 },
      uDepth: { value: 0 },
      uMotion: { value: reducedMotion ? 0 : 1 },
      uRes: { value: new THREE.Vector2(1, 1) },
    }),
    []
  );

  useFrame((_, dt) => {
    if (!mat.current) return;
    uniforms.uTime.value += reducedMotion ? 0 : dt;
    uniforms.uRes.value.set(size.width * viewport.dpr, size.height * viewport.dpr);

    const s = descentRef.current.smooth;
    const targetIce = override ? override.ice : iceAt(s);
    const targetCrack = override ? override.crack : 0;
    const targetDepth = Math.max(0, Math.min(1, s / LAST));

    // descent is already eased upstream; a light follow keeps state changes weighted
    const k = Math.min(1, dt * (reducedMotion ? 8 : 4));
    uniforms.uIce.value += (targetIce - uniforms.uIce.value) * k;
    uniforms.uCrack.value += (targetCrack - uniforms.uCrack.value) * Math.min(1, dt * 2.2);
    uniforms.uDepth.value += (targetDepth - uniforms.uDepth.value) * k;
  });

  return (
    <ScreenQuad>
      <shaderMaterial
        ref={mat}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        depthTest={false}
        depthWrite={false}
      />
    </ScreenQuad>
  );
}

export function OrganScene({
  descentRef,
  override,
}: {
  descentRef: MutableRefObject<Descent>;
  override: Override;
}) {
  return (
    <Canvas
      className="canvas-wrap"
      dpr={[1, 2]}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      orthographic
      camera={{ position: [0, 0, 1], zoom: 1 }}
    >
      <Organ descentRef={descentRef} override={override} />
      <EffectComposer>
        <Bloom
          intensity={0.55}
          luminanceThreshold={0.55}
          luminanceSmoothing={0.3}
          mipmapBlur
        />
        <Noise blendFunction={BlendFunction.OVERLAY} opacity={0.18} />
        <Vignette eskil={false} offset={0.28} darkness={0.85} />
      </EffectComposer>
    </Canvas>
  );
}
