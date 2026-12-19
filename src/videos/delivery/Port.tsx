// "The Package That Wouldn't Fit" — beat 1. Same post chain as the crane short: InkPass -> lens (DOF) ->
// [bloom + NEUTRAL tone map + grade] merged EffectPass.
import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree, useFrame } from "@react-three/fiber";
import { EffectComposer as PPComposer, RenderPass, EffectPass, BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World } from "./world";
import { InkPass, noInkFallback } from "../crane/ink";
import { LensBlur } from "../crane/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "../crane/grade";
import type { Effect } from "postprocessing";
import { BEAT1 } from "./story";

export const DELIVERY_FRAMES = BEAT1;

type PostToggles = { ink: boolean; lens: boolean; bloom: boolean; grade: boolean; msaa: number; inkDebug?: number; inkW?: number; inkWF?: number; shadows?: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: true, bloom: true, grade: true, msaa: 0, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.42, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 5, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const Inner: React.FC<{ world: World }> = ({ world }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl } = useThree();
  // one line per render so a CI calibration can prove which GL backend Chrome actually used
  const loggedGl = useRef(false);
  useEffect(() => {
    if (loggedGl.current) return;
    loggedGl.current = true;
    const c = gl.getContext() as WebGL2RenderingContext;
    const ext = c.getExtension("WEBGL_debug_renderer_info");
    console.log("WEBGL_RENDERER=" + (ext ? c.getParameter(ext.UNMASKED_RENDERER_WEBGL) : c.getParameter(c.RENDERER)));
  }, [gl]);
  const target = useMemo(() => new THREE.Vector3(), []);
  const on = useMemo(toggles, []);
  const rig = useMemo(() => {
    const ink = new InkPass(scene, camera as THREE.PerspectiveCamera);
    ink.needsSwap = true;
    if (on.inkW) ink.set({ widthNear: on.inkW, widthFar: on.inkWF ?? on.inkW * 0.65 });
    const lens = new LensBlur({ maxCoC: 22, nearScale: 1.2 });
    const bloom = makeBloom();
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
    const grade = new GradeEffect(GRADES.day, GRADE_STRENGTH.day);
    const comp = new PPComposer(gl, { multisampling: on.msaa, frameBufferType: THREE.HalfFloatType });
    comp.addPass(new RenderPass(scene, camera as THREE.PerspectiveCamera));
    if (on.ink) comp.addPass(ink);
    if (on.lens) { comp.addPass(new EffectPass(camera as THREE.PerspectiveCamera, lens.pre)); comp.addPass(new EffectPass(camera as THREE.PerspectiveCamera, lens.main)); }
    const merged: Effect[] = [tone];
    if (on.bloom) merged.unshift(bloom);
    if (on.grade) merged.push(grade);
    comp.addPass(new EffectPass(camera as THREE.PerspectiveCamera, ...merged));
    return { comp, ink, lens, bloom, tone, grade };
  }, [gl, scene, camera, on]);
  useEffect(() => () => rig.ink.dispose(), [rig]);
  useEffect(() => { gl.shadowMap.enabled = on.shadows !== false; }, [gl, on]);
  useFrame(() => {
    rig.comp.setSize(gl.domElement.width, gl.domElement.height);
    rig.comp.render();
  }, 1);
  const cam = camera as THREE.PerspectiveCamera;
  target.copy(world.update(f, cam, scene));
  noInkFallback(world.root);
  cam.getWorldDirection(fwd);
  fpt.copy(target);
  rig.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  rig.lens.cInf = 9;
  gradeFor(rig.grade, "day");
  rig.ink.debug = on.inkDebug ?? 0;
  return <primitive object={world.root} dispose={null} />;
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

export const DeliveryBeat1: React.FC = () => {
  const [world, setWorld] = useState<World | null>(null);
  const [handle] = useState(() => delayRender("lobby world"));
  useEffect(() => { setWorld(new World()); continueRender(handle); }, [handle]);
  if (!world) return null;
  return (
    <AbsoluteFill style={{ background: "#e9dfcc" }}>
      <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 45, near: 0.1, far: 400 }}>
        <Inner world={world} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
