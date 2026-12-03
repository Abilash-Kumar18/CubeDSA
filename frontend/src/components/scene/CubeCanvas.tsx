import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  AlgorithmStep,
  Edge3D,
  EditTool,
  Node3D,
  VisualizerMode,
} from '../../types/dsa';
import { Starfield } from './Starfield';
import { SceneNodesAndEdges } from './SceneNodesAndEdges';
import { isSoftwareWebGL } from './webglUtils';

interface CubeCanvasProps {
  mode: VisualizerMode;
  nodes: Node3D[];
  edges: Edge3D[];
  step: AlgorithmStep | null;
  editTool: EditTool;
  targetValue?: number;
  resetCameraSignal: number;
  onNodeClick: (node: Node3D) => void;
}

const CAMERA_PRESETS: Record<
  VisualizerMode,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  lattice: { pos: [9.2, 6.8, 10.6], target: [0, 0, 0] },
  bst: { pos: [1.8, 1.5, 13.8], target: [0, 0.2, 0] },
  minimax: { pos: [7.6, 4.4, 11.2], target: [0, 0.1, 0] },
  heap: { pos: [1.8, 1.8, 12.8], target: [0, 0.2, 0] },
  'singly-ll': { pos: [0.4, 2.5, 13.8], target: [0, 0, 0] },
  'doubly-ll': { pos: [0.4, 2.4, 13.2], target: [0, 0, 0] },
  stack: { pos: [5.6, 1.6, 8.8], target: [0, 0, 0] },
  queue: { pos: [0.4, 3.0, 12.6], target: [0, 0, 0] },
  'binary-search': { pos: [0.2, 2.5, 14.2], target: [0, -0.3, 0] },
  'linear-search': { pos: [0.2, 2.5, 13.4], target: [0, -0.3, 0] },
  'find-min': { pos: [0.2, 2.5, 13.4], target: [0, -0.3, 0] },
  'find-max': { pos: [0.2, 2.5, 13.4], target: [0, -0.3, 0] },
};

function StudioEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    return () => {
      scene.environment = null;
      envTarget.dispose();
    };
  }, [gl, scene]);

  return null;
}

function CameraRig({
  mode,
  resetSignal,
  isSoftwareGl,
}: {
  mode: VisualizerMode;
  resetSignal: number;
  isSoftwareGl: boolean;
}) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS[mode].pos));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS[mode].target));
  const isTransitioning = useRef(false);

  useEffect(() => {
    const preset = CAMERA_PRESETS[mode];
    desiredPos.current.set(...preset.pos);
    desiredTarget.current.set(...preset.target);
    isTransitioning.current = true;
  }, [mode, resetSignal]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const handleStart = () => {
      isTransitioning.current = false;
    };
    controls.addEventListener('start', handleStart);
    return () => {
      controls.removeEventListener('start', handleStart);
    };
  }, []);

  useFrame((_, rawDelta) => {
    if (!isTransitioning.current || !controlsRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    const alpha = 1 - Math.exp(-5.5 * dt);

    camera.position.lerp(desiredPos.current, alpha);
    controlsRef.current.target.lerp(desiredTarget.current, alpha);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.04 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.04
    ) {
      camera.position.copy(desiredPos.current);
      controlsRef.current.target.copy(desiredTarget.current);
      controlsRef.current.update();
      isTransitioning.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={!isSoftwareGl}
      dampingFactor={0.06}
      rotateSpeed={0.85}
      zoomSpeed={0.9}
      panSpeed={0.75}
      minDistance={5}
      maxDistance={28}
    />
  );
}

export function CubeCanvas({
  mode,
  nodes,
  edges,
  step,
  editTool,
  targetValue,
  resetCameraSignal,
  onNodeClick,
}: CubeCanvasProps) {
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const isSoftwareGl = useMemo(() => isSoftwareWebGL(), []);

  useEffect(() => {
    document.body.style.cursor = hoveredNodeId ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hoveredNodeId]);

  useEffect(() => {
    setHoveredNodeId(null);
  }, [mode]);

  if (contextLost) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#07070F] text-slate-300">
        <div className="rounded-xl border border-white/10 bg-slate-900/80 px-6 py-5 text-center">
          <p className="text-base font-semibold text-white">3D Viewport Paused</p>
          <p className="mt-1 text-sm text-slate-400">
            WebGL context was interrupted. Reloading graphics context…
          </p>
          <button
            type="button"
            onClick={() => setContextLost(false)}
            className="mt-4 rounded-lg bg-violet-500/20 px-4 py-2 text-xs font-medium text-violet-200 hover:bg-violet-500/30 transition-colors"
          >
            Restore 3D Viewport
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 h-full w-full bg-[#07070F]">
      <Canvas
        dpr={isSoftwareGl ? 1 : [1, 2]}
        camera={{
          position: CAMERA_PRESETS.lattice.pos,
          fov: 46,
          near: 0.1,
          far: 160,
        }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onCreated={({ gl }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          const dom = gl.domElement;
          dom.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
          dom.addEventListener('webglcontextrestored', () => {
            setContextLost(false);
          });
        }}
      >
        <color attach="background" args={['#07070F']} />
        <fogExp2 attach="fog" args={['#07070F', 0.015]} />

        <StudioEnvironment />

        <ambientLight intensity={0.48} color="#CBD5E1" />
        <hemisphereLight args={['#C4B5FD', '#0F172A', 0.65]} />
        <pointLight
          position={[12, 14, 12]}
          intensity={95}
          distance={48}
          decay={1.7}
          color="#FDE8E8"
        />
        <pointLight
          position={[-12, -8, -10]}
          intensity={70}
          distance={48}
          decay={1.7}
          color="#BAE6FD"
        />
        <pointLight
          position={[0, 10, -14]}
          intensity={45}
          distance={42}
          decay={1.7}
          color="#A16EE8"
        />

        <Starfield count={1050} />

        <SceneNodesAndEdges
          mode={mode}
          nodes={nodes}
          edges={edges}
          step={step}
          hoveredNodeId={hoveredNodeId}
          onHoverNode={setHoveredNodeId}
          onNodeClick={onNodeClick}
          editTool={editTool}
          targetValue={targetValue}
        />

        <CameraRig
          mode={mode}
          resetSignal={resetCameraSignal}
          isSoftwareGl={isSoftwareGl}
        />
      </Canvas>
    </div>
  );
}
