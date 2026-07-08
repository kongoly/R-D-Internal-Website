/**
 * src/components/ModelViewer.js
 * Shared 3D viewer for the website.
 * It supports brand models (Yated/Contact) and product models (popup).
 *
 * Modes:
 * - Dual logo mode: swaps between two logos while rotating.
 * - Single logo mode: shows one logo.
 * - Product model mode: shows one product model.
 *
 * Core tuning props:
 * - scale: size of model.
 * - zoomOut: camera distance.
 * - controls: user drag on/off.
 * - isLogo: uses logo interaction rules.
 */
import React, { Suspense, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { resolveTxtValue } from '../config/runtimeConfig';

// First point where dual logos swap.
const INITIAL_COIN_ROTATION = 2.5 * Math.PI;
// Then swap every full turn.
const LOOP_ROTATION = 2 * Math.PI;
const NEGATIVE_INFINITY = -Number.MAX_VALUE;
const SWAP_EPSILON = 1e-6;

const normalizeAngle = (a) => {
  let out = a % (2 * Math.PI);
  if (out > Math.PI) out -= 2 * Math.PI;
  if (out < -Math.PI) out += 2 * Math.PI;
  return out;
};

const shortestAngleDelta = (next, prev) => {
  let d = next - prev;
  if (d > Math.PI) d -= 2 * Math.PI;
  if (d < -Math.PI) d += 2 * Math.PI;
  return d;
};

function DualLogoModel({
  modelPathA,
  modelPathB,
  orbitControlsRef,
  autoSpin,
  lastTimestamp,
  modelScale,
}) {
  const { scene: sourceA } = useGLTF(modelPathA);
  const { scene: sourceB } = useGLTF(modelPathB);
  const sceneA = useMemo(() => sourceA.clone(true), [sourceA]);
  const sceneB = useMemo(() => sourceB.clone(true), [sourceB]);

  const groupRef = useRef();
  const refA = useRef();
  const refB = useRef();

  const [centerA, setCenterA] = useState([0, 0, 0]);
  const [centerB, setCenterB] = useState([0, 0, 0]);

  const activeModel = useRef('A');
  const nextForwardSwap = useRef(INITIAL_COIN_ROTATION);
  const nextBackwardSwap = useRef(NEGATIVE_INFINITY);
  // Keeps full rotation history for stable swapping.
  const continuousAngle = useRef(0);
  const prevEffectiveAngle = useRef(null);

  useLayoutEffect(() => {
    if (!groupRef.current || !refA.current || !refB.current) return;

    // Start in the same direction as other modes.
    groupRef.current.rotation.set(0, Math.PI, 0);

    const getBounds = (obj) => {
      const box = new THREE.Box3().setFromObject(obj);
      const center = box.getCenter(new THREE.Vector3());
      return { box, center };
    };

    const boundsA = getBounds(refA.current);
    const boundsB = getBounds(refB.current);

    // Make both models sit at the same visible height.
    const centerAAlignedY = -boundsA.center.y;
    const minAAfterCenter = boundsA.box.min.y - boundsA.center.y;
    const minBAfterCenter = boundsB.box.min.y - boundsB.center.y;
    const bYCorrection = minAAfterCenter - minBAfterCenter;

    setCenterA([-boundsA.center.x, centerAAlignedY, -boundsA.center.z]);
    setCenterB([
      -boundsB.center.x,
      -boundsB.center.y + bYCorrection,
      -boundsB.center.z,
    ]);

    refA.current.visible = true;
    refB.current.visible = false;

    activeModel.current = 'A';
    nextForwardSwap.current = INITIAL_COIN_ROTATION;
    nextBackwardSwap.current = NEGATIVE_INFINITY;
    continuousAngle.current = 0;
    prevEffectiveAngle.current = null;
  }, [sceneA, sceneB]);

  const swapModels = () => {
    if (activeModel.current === 'A') {
      activeModel.current = 'B';
      if (refA.current) refA.current.visible = false;
      if (refB.current) refB.current.visible = true;
      return;
    }
    activeModel.current = 'A';
    if (refB.current) refB.current.visible = false;
    if (refA.current) refA.current.visible = true;
  };

  useFrame((_, delta) => {
    if (!groupRef.current) return;

    const camAzimuth = orbitControlsRef.current?.getAzimuthalAngle?.() ?? 0;

    if (autoSpin) {
      const now = Date.now();
      // Smooth speed ramp after drag.
      const rampSlow = Math.min(now - lastTimestamp, 500) / 500;
      const rampFast = Math.min(now - lastTimestamp, 4000) / 4000;
      const baseSpeed = 0.6 * rampSlow;
      const angleDelta =
        Math.abs((((groupRef.current.rotation.y - camAzimuth) % (2 * Math.PI)) - Math.PI)) / Math.PI;
      const speedAdd = 7 * angleDelta * angleDelta * rampFast;
      groupRef.current.rotation.y += (baseSpeed + speedAdd) * delta;
    }

    const effectiveAngle = normalizeAngle(groupRef.current.rotation.y - camAzimuth - Math.PI);

    if (prevEffectiveAngle.current === null) {
      prevEffectiveAngle.current = effectiveAngle;
      return;
    }

    const step = shortestAngleDelta(effectiveAngle, prevEffectiveAngle.current);
    prevEffectiveAngle.current = effectiveAngle;
    continuousAngle.current += step;

    let angle = continuousAngle.current;

    // Swap when crossing checkpoints in either direction.
    if (step > 0) {
      while (angle >= nextForwardSwap.current - SWAP_EPSILON) {
        swapModels();
        nextBackwardSwap.current = nextForwardSwap.current;
        nextForwardSwap.current += LOOP_ROTATION;
        angle = continuousAngle.current;
      }
    } else if (step < 0) {
      while (angle <= nextBackwardSwap.current + SWAP_EPSILON) {
        swapModels();
        nextForwardSwap.current = nextBackwardSwap.current;
        nextBackwardSwap.current -= LOOP_ROTATION;
        angle = continuousAngle.current;
      }
    }
  });

  return (
    <group ref={groupRef} scale={modelScale}>
      <directionalLight position={[0, 0, -10]} intensity={1.1} />
      <directionalLight position={[0, 0, 10]} intensity={0.03} />
      <primitive ref={refA} object={sceneA} position={centerA} />
      <primitive ref={refB} object={sceneB} position={centerB} />
    </group>
  );
}

function LogoModel({ modelPath, orbitControlsRef, autoSpin, lastTimestamp, modelScale }) {
  const { scene } = useGLTF(modelPath);
  const groupRef = useRef();
  const modelRef = useRef();
  const [center, setCenter] = useState([0, 0, 0]);

  useLayoutEffect(() => {
    if (modelRef.current) {
      const box = new THREE.Box3().setFromObject(modelRef.current);
      const centerVec = box.getCenter(new THREE.Vector3());
      setCenter([-centerVec.x, -centerVec.y, -centerVec.z]);
      // Same start direction as other modes.
      groupRef.current.rotation.set(0, Math.PI, 0);
    }
  }, [scene]);

  useFrame((_, delta) => {
    if (groupRef.current && autoSpin) {
      const now = Date.now();
      const speedAddSpeedMult = Math.min(now - lastTimestamp, 4000) / 4000;
      const baseSpeedSpeedMult = Math.min(now - lastTimestamp, 500) / 500;
      const diff = orbitControlsRef.current?.getAzimuthalAngle?.() ?? 0;
      const baseSpeed = 0.6 * baseSpeedSpeedMult;
      const angleDelta =
        Math.abs((((groupRef.current.rotation.y - diff) % (2 * Math.PI)) - Math.PI)) / Math.PI;
      const speedAdd = 7 * angleDelta * angleDelta * speedAddSpeedMult;
      groupRef.current.rotation.y += (baseSpeed + speedAdd) * delta;
    }
  });

  return (
    <group ref={groupRef} scale={modelScale}>
      <directionalLight position={[0, 0, -10]} intensity={1.1} />
      <directionalLight position={[0, 0, 10]} intensity={0.03} />
      <primitive ref={modelRef} object={scene} position={center} />
    </group>
  );
}

function ProductModel({ modelPath, autoSpin, spinAxis, modelScale }) {
  const { scene } = useGLTF(modelPath);
  const groupRef = useRef();
  const modelRef = useRef();
  const [center, setCenter] = useState([0, 0, 0]);

  useLayoutEffect(() => {
    if (modelRef.current) {
      const box = new THREE.Box3().setFromObject(modelRef.current);
      const centerVec = box.getCenter(new THREE.Vector3());
      setCenter([-centerVec.x, -centerVec.y, -centerVec.z]);
      // Same start direction as logo modes.
      groupRef.current.rotation.set(0, Math.PI, 0);
      if (spinAxis.current === null) {
        // Default spin axis.
        spinAxis.current = new THREE.Vector3(0, 1, 0).normalize();
      }
    }
  }, [scene, spinAxis]);

  useFrame((_, delta) => {
    if (groupRef.current && autoSpin) {
      groupRef.current.rotateOnAxis(spinAxis.current, 0.7 * delta);
    }
  });

  return (
    <group ref={groupRef} scale={modelScale}>
      <primitive ref={modelRef} object={scene} position={center} />
    </group>
  );
}

function CameraReturner({
  orbitControlsRef,
  initialCamPos,
  initialTarget,
  releaseCamPos,
  releaseTarget,
  returning,
}) {
  const t = useRef(0);

  useFrame((_, delta) => {
    if (returning.current && orbitControlsRef.current && initialCamPos.current) {
      const cam = orbitControlsRef.current.object;
      t.current += delta;
      const alpha = Math.min(t.current / 1.0, 1);
      // Camera returns in about 1 second.

      cam.position.lerpVectors(releaseCamPos.current, initialCamPos.current, alpha);
      orbitControlsRef.current.target.lerpVectors(releaseTarget.current, initialTarget.current, alpha);
      orbitControlsRef.current.update();

      if (alpha >= 1) {
        returning.current = false;
        t.current = 0;
      }
    }
  });

  return null;
}

const ModelViewer = ({
  modelUrl,
  modelUrlB = null,
  scale = 1,
  zoomOut = 1,
  controls = true,
  isLogo = false,
  onDragStart = null,
  onDragEnd = null,
}) => {
  const [autoSpin, setAutoSpin] = useState(true);
  const [lastTimestamp, setLastTimestamp] = useState(() => Date.now());

  const orbitControlsRef = useRef();
  const spinAxis = useRef(null);
  const initialCamPos = useRef(null);
  const initialTarget = useRef(null);
  const releaseCamPos = useRef(null);
  const releaseTarget = useRef(null);
  const returning = useRef(false);

  const handleCreated = ({ camera }) => {
    if (!initialCamPos.current) {
      // Save initial camera for return animation in product mode.
      initialCamPos.current = camera.position.clone();
      initialTarget.current = new THREE.Vector3(0, 0, 0);
    }
  };

  const isDual = Boolean(isLogo && modelUrlB);
  const environmentFile = resolveTxtValue('links.txt', 'assets.backgrounds.environment_hdr', '');

  return (
    // zoomOut changes camera distance.
    <Canvas camera={{ position: [0, 0, 100 * zoomOut], fov: 15 }} onCreated={handleCreated}>
      <ambientLight intensity={0.7} />
      <Suspense fallback={null}>
        {isDual ? (
          <DualLogoModel
            modelPathA={modelUrl}
            modelPathB={modelUrlB}
            orbitControlsRef={orbitControlsRef}
            autoSpin={autoSpin}
            lastTimestamp={lastTimestamp}
            modelScale={scale}
          />
        ) : isLogo ? (
          <LogoModel
            modelPath={modelUrl}
            orbitControlsRef={orbitControlsRef}
            autoSpin={autoSpin}
            lastTimestamp={lastTimestamp}
            modelScale={scale}
          />
        ) : (
          <ProductModel
            modelPath={modelUrl}
            autoSpin={autoSpin}
            spinAxis={spinAxis}
            modelScale={scale}
          />
        )}

        {environmentFile ? <Environment files={environmentFile} /> : null}
      </Suspense>

      {!isLogo && (
        <CameraReturner
          orbitControlsRef={orbitControlsRef}
          initialCamPos={initialCamPos}
          initialTarget={initialTarget}
          releaseCamPos={releaseCamPos}
          releaseTarget={releaseTarget}
          returning={returning}
        />
      )}

      {controls && (
        <OrbitControls
          ref={orbitControlsRef}
          enablePan={false}
          enableZoom={false}
          enableRotate={true}
          minPolarAngle={isLogo ? Math.PI / 2 : 0}
          maxPolarAngle={isLogo ? Math.PI / 2 : Math.PI}
          minAzimuthAngle={-Infinity}
          maxAzimuthAngle={Infinity}
          onStart={() => {
            // Pause auto-spin while dragging.
            setAutoSpin(false);
            onDragStart?.();
          }}
          onEnd={() => {
            if (isLogo) {
              // Logo mode: just resume spin.
              setAutoSpin(true);
              setLastTimestamp(Date.now());
              onDragEnd?.();
              return;
            }
            // Product mode: return camera to starting view.
            releaseCamPos.current = orbitControlsRef.current.object.position.clone();
            releaseTarget.current = orbitControlsRef.current.target.clone();
            returning.current = true;
            setAutoSpin(true);
            onDragEnd?.();
          }}
        />
      )}
    </Canvas>
  );
};

export default ModelViewer;

