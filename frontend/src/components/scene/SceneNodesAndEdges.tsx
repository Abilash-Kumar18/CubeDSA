import { useEffect, useMemo, useRef } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import * as THREE from 'three';
import {
  AlgorithmStep,
  Edge3D,
  EditTool,
  Node3D,
  NodeMetrics,
  NodeVisualState,
  VisualizerMode,
} from '../../types/dsa';
import { NODE_COLORS, ROLE_ACCENTS } from '../../engine/metadata';
import {
  createTooltipCanvasTexture,
  getBadgeTexture,
  TooltipPayload,
} from './webglUtils';

interface SceneNodesAndEdgesProps {
  mode: VisualizerMode;
  nodes: Node3D[];
  edges: Edge3D[];
  step: AlgorithmStep | null;
  hoveredNodeId: string | null;
  onHoverNode: (id: string | null) => void;
  onNodeClick: (node: Node3D) => void;
  editTool: EditTool;
  targetValue?: number;
}

// Module-scoped reusable objects for zero GC inside useFrame
const _targetColor = new THREE.Color();
const _targetEmissive = new THREE.Color();
const _up = new THREE.Vector3(0, 1, 0);

// Shared procedural geometries across all 12 3D DSA visualizations
const sharedGeometries = {
  latticeCore: new THREE.BoxGeometry(0.46, 0.46, 0.46),
  latticeInner: new THREE.OctahedronGeometry(0.24, 0),
  latticeHalo: new THREE.TorusGeometry(0.44, 0.032, 12, 32),
  obstacleBox: new THREE.BoxGeometry(0.62, 0.62, 0.62),
  obstacleEdges: new THREE.EdgesGeometry(new THREE.BoxGeometry(0.66, 0.66, 0.66)),
  bstSphere: new THREE.IcosahedronGeometry(0.44, 2),
  bstRing: new THREE.TorusGeometry(0.56, 0.025, 10, 36),
  maxPyramid: new THREE.ConeGeometry(0.46, 0.72, 6),
  minPyramid: new THREE.ConeGeometry(0.46, 0.72, 6),
  leafBox: new THREE.DodecahedronGeometry(0.38, 0),
  minimaxCollar: new THREE.TorusGeometry(0.48, 0.024, 10, 28),
  // Linked List composite parts
  llMainBox: new THREE.BoxGeometry(0.84, 0.66, 0.64),
  llSocketBox: new THREE.BoxGeometry(0.28, 0.56, 0.56),
  // Stack & Queue composite parts
  stackSlab: new THREE.BoxGeometry(1.78, 0.54, 1.12),
  stackRim: new THREE.BoxGeometry(1.86, 0.1, 1.18),
  queueBlock: new THREE.BoxGeometry(1.1, 0.82, 0.92),
  queueCap: new THREE.BoxGeometry(1.16, 0.1, 0.98),
  // Array pillar unit box (scaled dynamically by barHeight)
  unitPillar: new THREE.BoxGeometry(0.74, 1, 0.74),
  pillarCrown: new THREE.BoxGeometry(0.78, 0.1, 0.78),
  // Edges & Directional Arrowhead
  edgeCylinder: new THREE.CylinderGeometry(1, 1, 1, 8, 1, false),
  arrowCone: new THREE.ConeGeometry(0.11, 0.3, 10),
};

const isPillarMode = (mode: VisualizerMode) =>
  mode === 'binary-search' ||
  mode === 'linear-search' ||
  mode === 'find-min' ||
  mode === 'find-max';

function formatRoleLabel(
  node: Node3D,
  mode: VisualizerMode,
  targetValue?: number,
  metrics?: NodeMetrics
): { text: string; color: string } {
  if (metrics?.pointerTag) {
    return { text: metrics.pointerTag.toUpperCase(), color: '#F2BEBE' };
  }
  if (node.role === 'start') return { text: 'START', color: '#34D399' };
  if (node.role === 'goal') return { text: 'GOAL', color: '#FBBF24' };
  if (node.role === 'obstacle') return { text: 'OBSTACLE', color: '#94A3B8' };
  if (node.role === 'head') return { text: 'HEAD', color: '#34D399' };
  if (node.role === 'tail') return { text: 'TAIL', color: '#FBBF24' };
  if (node.role === 'top') return { text: 'TOP', color: '#FBBF24' };
  if (node.role === 'front') return { text: 'FRONT', color: '#34D399' };
  if (node.role === 'rear') return { text: 'REAR', color: '#FBBF24' };

  if (mode === 'bst') {
    if (targetValue !== undefined && node.value === targetValue) {
      return { text: 'TARGET', color: '#FBBF24' };
    }
    return node.role === 'root'
      ? { text: 'ROOT', color: '#A16EE8' }
      : { text: `DEPTH ${node.depth ?? 0}`, color: '#94A3B8' };
  }
  if (mode === 'heap') {
    return node.role === 'root'
      ? { text: 'HEAP ROOT', color: '#A16EE8' }
      : { text: `INDEX [${node.index ?? 0}]`, color: '#94A3B8' };
  }
  if (mode === 'minimax') {
    if (node.role === 'max') return { text: 'MAX PLAYER', color: '#38BDF8' };
    if (node.role === 'min') return { text: 'MIN PLAYER', color: '#F472B6' };
    return { text: 'LEAF SCORE', color: '#FBBF24' };
  }
  if (isPillarMode(mode)) {
    if (
      (mode === 'binary-search' || mode === 'linear-search') &&
      targetValue !== undefined &&
      node.value === targetValue
    ) {
      return { text: 'TARGET', color: '#FBBF24' };
    }
    return { text: `INDEX [${node.index ?? 0}]`, color: '#94A3B8' };
  }
  return { text: `INDEX [${node.index ?? 0}]`, color: '#94A3B8' };
}

function formatStateLabel(
  state: NodeVisualState,
  isObstacle: boolean
): { text: string; color: string } {
  if (isObstacle) return { text: 'Blocked Wall', color: '#64748B' };
  switch (state) {
    case 'frontier':
      return { text: 'Active Frontier / Range', color: '#A16EE8' };
    case 'current':
      return { text: 'Currently Evaluating', color: '#F2BEBE' };
    case 'visited':
      return { text: 'Already Visited', color: '#38BDF8' };
    case 'path':
      return { text: 'Final Path / Match', color: '#CD5C5C' };
    case 'pruned':
      return { text: 'Pruned / Inactive', color: '#64748B' };
    default:
      return { text: 'Unvisited', color: '#94A3B8' };
  }
}

function fmtInf(v?: number): string {
  if (v === undefined) return '—';
  if (v === Infinity) return '+∞';
  if (v === -Infinity) return '-∞';
  return String(v);
}

interface SingleNodeProps {
  node: Node3D;
  mode: VisualizerMode;
  visualState: NodeVisualState;
  metrics?: NodeMetrics;
  isHovered: boolean;
  isTargetNode: boolean;
  onHover: (id: string | null) => void;
  onClick: (node: Node3D) => void;
}

function SingleNode3D({
  node,
  mode,
  visualState,
  metrics,
  isHovered,
  isTargetNode,
  onHover,
  onClick,
}: SingleNodeProps) {
  const groupRef = useRef<THREE.Group>(null);
  const mainMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);

  const isObstacle = node.role === 'obstacle';
  const isPruned = visualState === 'pruned';
  const isCurrent = visualState === 'current';
  const isPath = visualState === 'path';
  const barHeight = node.barHeight ?? 1.2;

  const displayValue = metrics?.score ?? node.value;

  // Primary floating badge on the node (value or endpoint label)
  const badgeSpec = useMemo(() => {
    if (mode === 'lattice') {
      if (node.role === 'start') {
        return { text: 'START', color: '#34D399', y: 0.72, scale: 0.78 };
      }
      if (node.role === 'goal') {
        return { text: 'GOAL', color: '#FBBF24', y: 0.72, scale: 0.78 };
      }
      return null;
    }
    if (mode === 'bst' || mode === 'heap') {
      return {
        text: String(displayValue ?? ''),
        color: isTargetNode ? '#FBBF24' : '#F8FAFC',
        y: 0.78,
        scale: 0.72,
      };
    }
    if (mode === 'minimax') {
      const scoreStr =
        metrics?.score !== undefined
          ? `${node.role === 'leaf' ? '' : `${node.shortLabel} : `}${metrics.score}`
          : node.shortLabel || '';
      const color =
        node.role === 'leaf'
          ? '#FDE68A'
          : node.role === 'max'
          ? '#BAE6FD'
          : '#FBCFE8';
      return {
        text: scoreStr,
        color,
        y: node.role === 'leaf' ? -0.68 : 0.76,
        scale: node.role === 'leaf' ? 0.64 : 0.78,
      };
    }
    if (mode === 'singly-ll' || mode === 'doubly-ll' || mode === 'queue') {
      return {
        text: String(displayValue ?? ''),
        color: isTargetNode ? '#FBBF24' : '#F8FAFC',
        y: 0.86,
        scale: 0.74,
      };
    }
    if (mode === 'stack') {
      return {
        text: String(displayValue ?? ''),
        color: isTargetNode ? '#FBBF24' : '#F8FAFC',
        y: 0.0,
        x: 1.55,
        scale: 0.68,
      };
    }
    if (isPillarMode(mode)) {
      return {
        text: String(displayValue ?? ''),
        color: isTargetNode ? '#FBBF24' : '#F8FAFC',
        y: barHeight / 2 + 0.52,
        scale: 0.62,
      };
    }
    return null;
  }, [
    mode,
    node.role,
    node.shortLabel,
    displayValue,
    isTargetNode,
    metrics?.score,
    barHeight,
  ]);

  // Secondary live pointer tag (HEAD, TAIL, TOP, FRONT, REAR, LOW, MID, HIGH, MIN, MAX, FOUND)
  const pointerTagSpec = useMemo(() => {
    const tag = metrics?.pointerTag;
    if (!tag) return null;
    const isFound =
      tag.includes('FOUND') ||
      tag.includes('FINAL') ||
      tag.includes('GLOBAL') ||
      tag.includes('NEW');
    const color = isFound
      ? '#FCA5A5'
      : tag.includes('HEAD') || tag.includes('FRONT') || tag.includes('LOW')
      ? '#34D399'
      : tag.includes('TAIL') || tag.includes('REAR') || tag.includes('HIGH')
      ? '#FBBF24'
      : '#F2BEBE';

    if (mode === 'stack') {
      return { text: tag, color, x: -1.78, y: 0 };
    }
    if (isPillarMode(mode)) {
      return { text: tag, color, x: 0, y: barHeight / 2 + 1.15 };
    }
    return { text: tag, color, x: 0, y: -0.82 };
  }, [metrics?.pointerTag, mode, barHeight]);

  const badgeTexture = useMemo(() => {
    if (!badgeSpec) return null;
    return getBadgeTexture(badgeSpec.text, badgeSpec.color, isPruned ? 0.22 : 0.82);
  }, [badgeSpec, isPruned]);

  const pointerTexture = useMemo(() => {
    if (!pointerTagSpec) return null;
    return getBadgeTexture(pointerTagSpec.text, pointerTagSpec.color, 0.88);
  }, [pointerTagSpec]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    if (groupRef.current) {
      let targetScale = 1;
      if (isObstacle) {
        targetScale = isHovered ? 1.08 : 1.0;
      } else if (isPruned) {
        targetScale = isPillarMode(mode) ? 0.84 : 0.7;
      } else if (isCurrent) {
        targetScale = 1.16 + Math.sin(t * 5.0) * 0.04;
      } else if (isPath) {
        targetScale = 1.1;
      } else if (visualState === 'frontier') {
        targetScale = 1.04;
      }
      if (isHovered && !isObstacle) {
        targetScale *= 1.08;
      }

      // For pillars, keep Y scale fixed at 1 so bar height accurately reflects numeric value
      if (isPillarMode(mode)) {
        const nextXZ = THREE.MathUtils.damp(
          groupRef.current.scale.x,
          targetScale,
          9,
          dt
        );
        groupRef.current.scale.set(nextXZ, 1, nextXZ);
      } else {
        const nextScale = THREE.MathUtils.damp(
          groupRef.current.scale.x,
          targetScale,
          9,
          dt
        );
        groupRef.current.scale.setScalar(nextScale);
      }
    }

    if (mainMatRef.current) {
      if (isObstacle) {
        _targetColor.set('#182032');
        _targetEmissive.set('#0F172A');
        mainMatRef.current.color.lerp(_targetColor, 1 - Math.exp(-10 * dt));
        mainMatRef.current.emissive.lerp(_targetEmissive, 1 - Math.exp(-10 * dt));
        mainMatRef.current.emissiveIntensity = THREE.MathUtils.damp(
          mainMatRef.current.emissiveIntensity,
          isHovered ? 0.3 : 0.08,
          10,
          dt
        );
        mainMatRef.current.opacity = THREE.MathUtils.damp(
          mainMatRef.current.opacity,
          0.95,
          10,
          dt
        );
      } else {
        const spec = NODE_COLORS[visualState];
        const baseHex =
          visualState === 'unvisited' && node.role === 'start'
            ? ROLE_ACCENTS.start
            : visualState === 'unvisited' && node.role === 'goal'
            ? ROLE_ACCENTS.goal
            : spec.color;

        _targetColor.set(baseHex);
        _targetEmissive.set(
          visualState === 'unvisited' && node.role === 'start'
            ? '#059669'
            : visualState === 'unvisited' && node.role === 'goal'
            ? '#D97706'
            : spec.emissive
        );

        mainMatRef.current.color.lerp(_targetColor, 1 - Math.exp(-9 * dt));
        mainMatRef.current.emissive.lerp(_targetEmissive, 1 - Math.exp(-9 * dt));

        const desiredEmissive = spec.emissiveIntensity + (isHovered ? 0.35 : 0);
        mainMatRef.current.emissiveIntensity = THREE.MathUtils.damp(
          mainMatRef.current.emissiveIntensity,
          desiredEmissive,
          9,
          dt
        );
        mainMatRef.current.opacity = THREE.MathUtils.damp(
          mainMatRef.current.opacity,
          spec.opacity,
          8,
          dt
        );
      }
    }

    if (ringRef.current) {
      ringRef.current.rotation.z += dt * (isCurrent ? 1.4 : 0.55);
      ringRef.current.rotation.x = Math.PI / 2 + Math.sin(t * 0.9) * 0.14;
    }
  });

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHover(node.id);
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHover(null);
  };

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    pointerDownPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (pointerDownPos.current) {
      const dx = e.clientX - pointerDownPos.current.x;
      const dy = e.clientY - pointerDownPos.current.y;
      if (Math.hypot(dx, dy) > 6) return;
    }
    onClick(node);
  };

  const showRoleRing =
    !isObstacle &&
    !isPillarMode(mode) &&
    mode !== 'stack' &&
    mode !== 'queue' &&
    mode !== 'singly-ll' &&
    mode !== 'doubly-ll' &&
    (node.role === 'start' ||
      node.role === 'goal' ||
      isTargetNode ||
      isCurrent ||
      ((mode === 'bst' || mode === 'heap') && !isPruned));

  const ringColor =
    node.role === 'start'
      ? ROLE_ACCENTS.start
      : node.role === 'goal' || isTargetNode
      ? ROLE_ACCENTS.goal
      : isCurrent
      ? '#F2BEBE'
      : '#64748B';

  return (
    <group position={node.position}>
      <group
        ref={groupRef}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onPointerDown={handlePointerDown}
        onClick={handleClick}
      >
        {/* 1. Lattice Pathfinding Nodes */}
        {mode === 'lattice' && isObstacle && (
          <group>
            <mesh geometry={sharedGeometries.obstacleBox}>
              <meshStandardMaterial
                ref={mainMatRef}
                color="#182032"
                roughness={0.82}
                metalness={0.25}
                transparent
                opacity={0.95}
              />
            </mesh>
            <lineSegments geometry={sharedGeometries.obstacleEdges}>
              <lineBasicMaterial color="#475569" transparent opacity={0.65} />
            </lineSegments>
          </group>
        )}

        {mode === 'lattice' && !isObstacle && (
          <group>
            <mesh geometry={sharedGeometries.latticeCore}>
              <meshStandardMaterial
                ref={mainMatRef}
                color={NODE_COLORS.unvisited.color}
                emissive={NODE_COLORS.unvisited.emissive}
                emissiveIntensity={0.2}
                roughness={0.28}
                metalness={0.42}
                transparent
                opacity={0.92}
              />
            </mesh>
            <mesh geometry={sharedGeometries.latticeInner}>
              <meshStandardMaterial
                color="#F8FAFC"
                emissive={NODE_COLORS[visualState].color}
                emissiveIntensity={isCurrent || isPath ? 1.1 : 0.35}
                roughness={0.12}
                metalness={0.75}
                transparent
                opacity={isPruned ? 0.1 : 0.65}
              />
            </mesh>
          </group>
        )}

        {/* 2. BST & Min/Max Heap Crystalline Nodes */}
        {(mode === 'bst' || mode === 'heap') && (
          <mesh geometry={sharedGeometries.bstSphere}>
            <meshStandardMaterial
              ref={mainMatRef}
              color={NODE_COLORS.unvisited.color}
              emissive={NODE_COLORS.unvisited.emissive}
              emissiveIntensity={0.25}
              roughness={0.22}
              metalness={0.48}
              transparent
              opacity={0.95}
            />
          </mesh>
        )}

        {/* 3. Minimax Distinct Player Silhouettes */}
        {mode === 'minimax' && (
          <group>
            {node.role === 'max' && (
              <mesh geometry={sharedGeometries.maxPyramid}>
                <meshStandardMaterial
                  ref={mainMatRef}
                  color={NODE_COLORS.unvisited.color}
                  emissive={NODE_COLORS.unvisited.emissive}
                  emissiveIntensity={0.25}
                  roughness={0.22}
                  metalness={0.5}
                  transparent
                  opacity={0.95}
                />
              </mesh>
            )}
            {node.role === 'min' && (
              <mesh
                geometry={sharedGeometries.minPyramid}
                rotation={[Math.PI, 0, 0]}
              >
                <meshStandardMaterial
                  ref={mainMatRef}
                  color={NODE_COLORS.unvisited.color}
                  emissive={NODE_COLORS.unvisited.emissive}
                  emissiveIntensity={0.25}
                  roughness={0.22}
                  metalness={0.5}
                  transparent
                  opacity={0.95}
                />
              </mesh>
            )}
            {node.role === 'leaf' && (
              <mesh geometry={sharedGeometries.leafBox}>
                <meshStandardMaterial
                  ref={mainMatRef}
                  color={NODE_COLORS.unvisited.color}
                  emissive={NODE_COLORS.unvisited.emissive}
                  emissiveIntensity={0.25}
                  roughness={0.28}
                  metalness={0.42}
                  transparent
                  opacity={0.95}
                />
              </mesh>
            )}
            {!isPruned && (
              <mesh
                geometry={sharedGeometries.minimaxCollar}
                rotation={[Math.PI / 2, 0, 0]}
                position={[
                  0,
                  node.role === 'max' ? -0.18 : node.role === 'min' ? 0.18 : 0,
                  0,
                ]}
              >
                <meshStandardMaterial
                  color={
                    node.role === 'max'
                      ? '#38BDF8'
                      : node.role === 'min'
                      ? '#F472B6'
                      : '#FBBF24'
                  }
                  emissive={
                    node.role === 'max'
                      ? '#0284C7'
                      : node.role === 'min'
                      ? '#DB2777'
                      : '#D97706'
                  }
                  emissiveIntensity={0.45}
                  roughness={0.35}
                  metalness={0.7}
                />
              </mesh>
            )}
          </group>
        )}

        {/* 4. Singly Linked List: Data Compartment + Right-Side `next` Pointer Socket */}
        {mode === 'singly-ll' && (
          <group>
            <mesh
              position={[-0.14, 0, 0]}
              geometry={sharedGeometries.llMainBox}
            >
              <meshStandardMaterial
                ref={mainMatRef}
                color={NODE_COLORS.unvisited.color}
                emissive={NODE_COLORS.unvisited.emissive}
                emissiveIntensity={0.25}
                roughness={0.24}
                metalness={0.48}
                transparent
                opacity={0.95}
              />
            </mesh>
            <mesh
              position={[0.42, 0, 0]}
              geometry={sharedGeometries.llSocketBox}
            >
              <meshStandardMaterial
                color="#1E293B"
                emissive={isCurrent || isPath ? '#A16EE8' : '#334155'}
                emissiveIntensity={0.5}
                roughness={0.45}
                metalness={0.75}
              />
            </mesh>
          </group>
        )}

        {/* 5. Doubly Linked List: `prev` Socket | Data Core | `next` Socket */}
        {mode === 'doubly-ll' && (
          <group>
            <mesh geometry={sharedGeometries.llMainBox}>
              <meshStandardMaterial
                ref={mainMatRef}
                color={NODE_COLORS.unvisited.color}
                emissive={NODE_COLORS.unvisited.emissive}
                emissiveIntensity={0.25}
                roughness={0.24}
                metalness={0.48}
                transparent
                opacity={0.95}
              />
            </mesh>
            <mesh
              position={[-0.56, -0.1, 0]}
              geometry={sharedGeometries.llSocketBox}
            >
              <meshStandardMaterial
                color="#312E81"
                emissive="#F472B6"
                emissiveIntensity={0.35}
                roughness={0.4}
                metalness={0.75}
              />
            </mesh>
            <mesh
              position={[0.56, 0.1, 0]}
              geometry={sharedGeometries.llSocketBox}
            >
              <meshStandardMaterial
                color="#1E293B"
                emissive="#38BDF8"
                emissiveIntensity={0.4}
                roughness={0.4}
                metalness={0.75}
              />
            </mesh>
          </group>
        )}

        {/* 6. Stack (LIFO): Wide Horizontal Crystal Slab + Metallic Rim */}
        {mode === 'stack' && (
          <group>
            <mesh geometry={sharedGeometries.stackSlab}>
              <meshStandardMaterial
                ref={mainMatRef}
                color={NODE_COLORS.unvisited.color}
                emissive={NODE_COLORS.unvisited.emissive}
                emissiveIntensity={0.25}
                roughness={0.25}
                metalness={0.48}
                transparent
                opacity={0.95}
              />
            </mesh>
            <mesh position={[0, 0.27, 0]} geometry={sharedGeometries.stackRim}>
              <meshStandardMaterial
                color={isTargetNode ? '#FBBF24' : '#94A3B8'}
                emissive={isCurrent ? '#F2BEBE' : isPath ? '#CD5C5C' : '#1E293B'}
                emissiveIntensity={isPruned ? 0.05 : 0.45}
                roughness={0.3}
                metalness={0.8}
                transparent
                opacity={isPruned ? 0.15 : 0.9}
              />
            </mesh>
          </group>
        )}

        {/* 7. Queue (FIFO): Sculpted Cargo Block + Top Cap */}
        {mode === 'queue' && (
          <group>
            <mesh geometry={sharedGeometries.queueBlock}>
              <meshStandardMaterial
                ref={mainMatRef}
                color={NODE_COLORS.unvisited.color}
                emissive={NODE_COLORS.unvisited.emissive}
                emissiveIntensity={0.25}
                roughness={0.25}
                metalness={0.46}
                transparent
                opacity={0.95}
              />
            </mesh>
            <mesh position={[0, 0.42, 0]} geometry={sharedGeometries.queueCap}>
              <meshStandardMaterial
                color={isTargetNode ? '#FBBF24' : '#CBD5E1'}
                emissive={isCurrent ? '#F2BEBE' : isPath ? '#CD5C5C' : '#334155'}
                emissiveIntensity={isPruned ? 0.05 : 0.4}
                roughness={0.28}
                metalness={0.78}
                transparent
                opacity={isPruned ? 0.15 : 0.9}
              />
            </mesh>
          </group>
        )}

        {/* 8. Array Search & Min/Max: Height-Scaled 3D Data Pillar + Crown */}
        {isPillarMode(mode) && (
          <group>
            <mesh
              scale={[1, barHeight, 1]}
              geometry={sharedGeometries.unitPillar}
            >
              <meshStandardMaterial
                ref={mainMatRef}
                color={NODE_COLORS.unvisited.color}
                emissive={NODE_COLORS.unvisited.emissive}
                emissiveIntensity={0.25}
                roughness={0.25}
                metalness={0.44}
                transparent
                opacity={0.95}
              />
            </mesh>
            <mesh
              position={[0, barHeight / 2 + 0.05, 0]}
              geometry={sharedGeometries.pillarCrown}
            >
              <meshStandardMaterial
                color={isTargetNode ? '#FBBF24' : '#E2E8F0'}
                emissive={
                  isTargetNode
                    ? '#D97706'
                    : isCurrent
                    ? '#F2BEBE'
                    : isPath
                    ? '#CD5C5C'
                    : '#1E293B'
                }
                emissiveIntensity={isPruned ? 0.05 : 0.65}
                roughness={0.2}
                metalness={0.82}
                transparent
                opacity={isPruned ? 0.15 : 0.96}
              />
            </mesh>
          </group>
        )}

        {/* Orbital accent ring for Lattice Start/Goal, BST, and Heap */}
        {showRoleRing && (
          <mesh
            ref={ringRef}
            geometry={
              mode === 'bst' || mode === 'heap'
                ? sharedGeometries.bstRing
                : sharedGeometries.latticeHalo
            }
          >
            <meshStandardMaterial
              color={ringColor}
              emissive={ringColor}
              emissiveIntensity={isCurrent ? 0.9 : 0.45}
              roughness={0.25}
              metalness={0.75}
              transparent
              opacity={
                node.role === 'start' ||
                node.role === 'goal' ||
                isTargetNode ||
                isCurrent
                  ? 0.92
                  : 0.3
              }
            />
          </mesh>
        )}
      </group>

      {/* Compact Value / Endpoint Billboard */}
      {badgeSpec && badgeTexture && (
        <Billboard
          position={[badgeSpec.x ?? 0, badgeSpec.y, 0]}
          follow
        >
          <mesh renderOrder={5}>
            <planeGeometry args={[badgeSpec.scale * 2.2, badgeSpec.scale * 0.82]} />
            <meshBasicMaterial
              map={badgeTexture}
              transparent
              depthWrite={false}
              opacity={isPruned ? 0.25 : 0.96}
            />
          </mesh>
        </Billboard>
      )}

      {/* Live Pointer Tag Billboard (HEAD, TAIL, TOP, FRONT, REAR, LOW, MID, HIGH, MIN, MAX) */}
      {pointerTagSpec && pointerTexture && (
        <Billboard position={[pointerTagSpec.x, pointerTagSpec.y, 0]} follow>
          <mesh renderOrder={6}>
            <planeGeometry args={[1.48, 0.54]} />
            <meshBasicMaterial
              map={pointerTexture}
              transparent
              depthWrite={false}
              opacity={0.96}
            />
          </mesh>
        </Billboard>
      )}
    </group>
  );
}

function ActiveEdgeBeam({
  from,
  to,
  color,
  radius,
  opacity,
  directed,
}: {
  from: [number, number, number];
  to: [number, number, number];
  color: string;
  radius: number;
  opacity: number;
  directed?: boolean;
}) {
  const { midpoint, arrowPos, quaternion, length } = useMemo(() => {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = Math.max(0.001, dir.length());
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    const arrow = new THREE.Vector3().lerpVectors(start, end, 0.66);
    const quat = new THREE.Quaternion().setFromUnitVectors(
      _up,
      dir.clone().normalize()
    );
    return {
      midpoint: [mid.x, mid.y, mid.z] as [number, number, number],
      arrowPos: [arrow.x, arrow.y, arrow.z] as [number, number, number],
      quaternion: quat,
      length: len,
    };
  }, [from, to]);

  return (
    <group>
      <mesh
        position={midpoint}
        quaternion={quaternion}
        scale={[radius, length, radius]}
        geometry={sharedGeometries.edgeCylinder}
      >
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.8}
          roughness={0.25}
          metalness={0.3}
          transparent
          opacity={opacity}
        />
      </mesh>
      {directed && (
        <mesh
          position={arrowPos}
          quaternion={quaternion}
          geometry={sharedGeometries.arrowCone}
        >
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={0.95}
            roughness={0.2}
            metalness={0.4}
            transparent
            opacity={opacity}
          />
        </mesh>
      )}
    </group>
  );
}

function HoveredTooltipBillboard({
  node,
  mode,
  visualState,
  metrics,
  editTool,
  targetValue,
}: {
  node: Node3D;
  mode: VisualizerMode;
  visualState: NodeVisualState;
  metrics?: NodeMetrics;
  editTool: EditTool;
  targetValue?: number;
}) {
  const payload = useMemo<TooltipPayload>(() => {
    const role = formatRoleLabel(node, mode, targetValue, metrics);
    const state = formatStateLabel(visualState, node.role === 'obstacle');
    const rows: Array<{ label: string; value: string }> = [];

    if (mode === 'lattice') {
      if (node.role !== 'obstacle') {
        rows.push({
          label: 'Path Cost g(n)',
          value: metrics?.g !== undefined ? String(metrics.g) : '—',
        });
        if (metrics?.h !== undefined) {
          rows.push({ label: 'Heuristic h(n)', value: String(metrics.h) });
          rows.push({ label: 'Total Cost f(n)', value: String(metrics.f ?? '—') });
        }
      } else {
        rows.push({ label: 'Traversable', value: 'No (Wall)' });
      }
    } else if (mode === 'bst') {
      rows.push({ label: 'Key Value', value: String(node.value ?? '—') });
      rows.push({ label: 'Tree Depth', value: `Level ${node.depth ?? 0}` });
      if (metrics?.visitOrder !== undefined) {
        rows.push({ label: 'In-Order Index', value: `#${metrics.visitOrder}` });
      }
    } else if (mode === 'heap') {
      rows.push({
        label: 'Current Value',
        value: String(metrics?.score ?? node.value ?? '—'),
      });
      rows.push({ label: 'Array Index', value: `[${node.index ?? 0}]` });
      rows.push({ label: 'Tree Depth', value: `Level ${node.depth ?? 0}` });
    } else if (mode === 'minimax') {
      rows.push({
        label: 'Minimax Score',
        value:
          metrics?.score !== undefined
            ? String(metrics.score)
            : node.value !== undefined
            ? String(node.value)
            : 'Pending',
      });
      if (metrics?.alpha !== undefined || metrics?.beta !== undefined) {
        rows.push({ label: 'Alpha (α)', value: fmtInf(metrics.alpha) });
        rows.push({ label: 'Beta (β)', value: fmtInf(metrics.beta) });
      }
    } else {
      rows.push({
        label: 'Element Value',
        value: String(metrics?.score ?? node.value ?? '—'),
      });
      rows.push({ label: 'Index', value: `[${node.index ?? 0}]` });
      if (metrics?.pointerTag) {
        rows.push({ label: 'Active Pointer', value: metrics.pointerTag });
      }
    }

    let hint = '';
    if (mode === 'lattice') {
      hint =
        editTool === 'wall'
          ? 'Click to toggle Obstacle wall'
          : editTool === 'start'
          ? 'Click to move Start here'
          : 'Click to move Goal here';
    } else if (
      mode === 'bst' ||
      mode === 'singly-ll' ||
      mode === 'doubly-ll' ||
      mode === 'stack' ||
      mode === 'queue' ||
      mode === 'binary-search' ||
      mode === 'linear-search'
    ) {
      hint = 'Click to set as Search Target';
    } else if (mode === 'find-min' || mode === 'find-max' || mode === 'heap') {
      hint = 'Click to adjust node value';
    } else if (mode === 'minimax' && node.role === 'leaf') {
      hint = 'Click to cycle Leaf utility score';
    }

    return {
      title: node.label,
      roleText: role.text,
      roleColor: role.color,
      stateText: state.text,
      stateColor: state.color,
      rows,
      hint: hint || undefined,
    };
  }, [node, mode, visualState, metrics, editTool, targetValue]);

  const { texture, aspect } = useMemo(
    () => createTooltipCanvasTexture(payload),
    [payload]
  );

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  const billboardWidth = 3.15;
  const billboardHeight = billboardWidth / aspect;
  const yOffset = isPillarMode(mode)
    ? (node.barHeight ?? 1.2) / 2 + 1.9
    : 1.55;

  return (
    <Billboard
      position={[
        node.position[0],
        node.position[1] + yOffset,
        node.position[2],
      ]}
      follow
    >
      <mesh renderOrder={20}>
        <planeGeometry args={[billboardWidth, billboardHeight]} />
        <meshBasicMaterial
          map={texture}
          transparent
          depthTest={false}
          depthWrite={false}
        />
      </mesh>
    </Billboard>
  );
}

export function SceneNodesAndEdges({
  mode,
  nodes,
  edges,
  step,
  hoveredNodeId,
  onHoverNode,
  onNodeClick,
  editTool,
  targetValue,
}: SceneNodesAndEdgesProps) {
  const activeEdgeSet = useMemo(
    () => new Set(step?.activeEdgeIds ?? []),
    [step]
  );
  const pathEdgeSet = useMemo(
    () => new Set(step?.pathEdgeIds ?? []),
    [step]
  );
  const prunedEdgeSet = useMemo(
    () => new Set(step?.prunedEdgeIds ?? []),
    [step]
  );

  const isDirectedMode =
    mode === 'singly-ll' || mode === 'doubly-ll' || mode === 'queue';

  // Batch undirected regular/pruned edges into efficient LineSegments
  const { baseEdgeGeo, prunedEdgeGeo } = useMemo(() => {
    const basePositions: number[] = [];
    const prunedPositions: number[] = [];

    for (const edge of edges) {
      if (isDirectedMode) continue;
      if (pathEdgeSet.has(edge.id) || activeEdgeSet.has(edge.id)) continue;
      if (prunedEdgeSet.has(edge.id)) {
        prunedPositions.push(...edge.fromPos, ...edge.toPos);
      } else {
        basePositions.push(...edge.fromPos, ...edge.toPos);
      }
    }

    const baseGeo = new THREE.BufferGeometry();
    baseGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(basePositions, 3)
    );

    const prunedGeo = new THREE.BufferGeometry();
    prunedGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(prunedPositions, 3)
    );

    return { baseEdgeGeo: baseGeo, prunedEdgeGeo: prunedGeo };
  }, [edges, isDirectedMode, pathEdgeSet, activeEdgeSet, prunedEdgeSet]);

  useEffect(() => {
    return () => {
      baseEdgeGeo.dispose();
      prunedEdgeGeo.dispose();
    };
  }, [baseEdgeGeo, prunedEdgeGeo]);

  const highlightedEdges = useMemo(() => {
    if (isDirectedMode) return edges;
    return edges.filter(
      (e) => pathEdgeSet.has(e.id) || activeEdgeSet.has(e.id)
    );
  }, [edges, isDirectedMode, pathEdgeSet, activeEdgeSet]);

  const hoveredNode = useMemo(
    () => nodes.find((n) => n.id === hoveredNodeId) ?? null,
    [nodes, hoveredNodeId]
  );

  // Subtle horizontal spatial reference rings for tree modes
  const depthRings = useMemo(() => {
    if (mode === 'bst') {
      return [
        { y: 3.2, r: 0.9 },
        { y: 1.15, r: 3.6 },
        { y: -0.9, r: 5.2 },
        { y: -2.95, r: 6.4 },
      ];
    }
    if (mode === 'minimax') {
      return [
        { y: 3.3, r: 0.9 },
        { y: 1.1, r: 3.1 },
        { y: -1.05, r: 4.7 },
        { y: -3.1, r: 5.65 },
      ];
    }
    if (mode === 'heap') {
      return [
        { y: 3.1, r: 0.9 },
        { y: 1.15, r: 3.1 },
        { y: -0.85, r: 4.9 },
        { y: -2.8, r: 6.1 },
      ];
    }
    return [];
  }, [mode]);

  return (
    <group>
      {/* Subtle spatial depth guide rings in tree modes */}
      {depthRings.map((ring, idx) => (
        <mesh
          key={`depth-ring-${idx}`}
          position={[0, ring.y, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[ring.r - 0.015, ring.r + 0.015, 72]} />
          <meshBasicMaterial
            color="#64748B"
            transparent
            opacity={0.14}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* Stack Pedestal Base */}
      {mode === 'stack' && (
        <mesh position={[0, -3.25, 0]}>
          <boxGeometry args={[2.6, 0.16, 1.85]} />
          <meshStandardMaterial
            color="#1E293B"
            emissive="#A16EE8"
            emissiveIntensity={0.18}
            roughness={0.4}
            metalness={0.7}
          />
        </mesh>
      )}

      {/* Queue Horizontal Channel Guide Rails */}
      {mode === 'queue' && (
        <group>
          <mesh position={[0, -0.5, 0.72]}>
            <boxGeometry args={[12.4, 0.08, 0.08]} />
            <meshStandardMaterial
              color="#334155"
              emissive="#38BDF8"
              emissiveIntensity={0.25}
              roughness={0.35}
              metalness={0.75}
            />
          </mesh>
          <mesh position={[0, -0.5, -0.72]}>
            <boxGeometry args={[12.4, 0.08, 0.08]} />
            <meshStandardMaterial
              color="#334155"
              emissive="#38BDF8"
              emissiveIntensity={0.25}
              roughness={0.35}
              metalness={0.75}
            />
          </mesh>
        </group>
      )}

      {/* Array Floor Stage Plate for Pillar Modes */}
      {isPillarMode(mode) && (
        <mesh position={[0, -2.48, 0]}>
          <boxGeometry args={[14.4, 0.12, 1.8]} />
          <meshStandardMaterial
            color="#0F172A"
            emissive="#1E293B"
            emissiveIntensity={0.3}
            roughness={0.5}
            metalness={0.65}
          />
        </mesh>
      )}

      {/* Base graph / lattice edges */}
      {!isDirectedMode && (
        <>
          <lineSegments geometry={baseEdgeGeo}>
            <lineBasicMaterial
              color={mode === 'lattice' ? '#475569' : '#64748B'}
              transparent
              opacity={mode === 'lattice' ? 0.24 : 0.42}
              depthWrite={false}
            />
          </lineSegments>

          <lineSegments geometry={prunedEdgeGeo}>
            <lineBasicMaterial
              color="#334155"
              transparent
              opacity={0.1}
              depthWrite={false}
            />
          </lineSegments>
        </>
      )}

      {/* Glowing tubular beams + directional arrowheads for linked lists, queue, and active/path edges */}
      {highlightedEdges.map((edge) => {
        const isPath = pathEdgeSet.has(edge.id);
        const isActive = activeEdgeSet.has(edge.id);
        const isPruned = prunedEdgeSet.has(edge.id);

        let color = '#64748B';
        let radius = 0.028;
        let opacity = 0.52;

        if (isPath) {
          color = '#CD5C5C';
          radius = 0.062;
          opacity = 0.96;
        } else if (isActive) {
          color = '#F2BEBE';
          radius = 0.048;
          opacity = 0.88;
        } else if (isPruned) {
          color = '#334155';
          radius = 0.018;
          opacity = 0.14;
        } else if (edge.directionHint === 'next') {
          color = '#38BDF8';
          radius = 0.028;
          opacity = 0.58;
        } else if (edge.directionHint === 'prev') {
          color = '#F472B6';
          radius = 0.026;
          opacity = 0.5;
        }

        return (
          <ActiveEdgeBeam
            key={edge.id}
            from={edge.fromPos}
            to={edge.toPos}
            color={color}
            radius={radius}
            opacity={opacity}
            directed={edge.directed}
          />
        );
      })}

      {/* 3D Interactive Nodes */}
      {nodes.map((node) => {
        const visualState = step?.nodeStates[node.id] ?? 'unvisited';
        const metrics = step?.nodeMetrics[node.id];
        const isTargetNode =
          targetValue !== undefined &&
          (mode === 'bst' ||
            mode === 'singly-ll' ||
            mode === 'doubly-ll' ||
            mode === 'stack' ||
            mode === 'queue' ||
            mode === 'binary-search' ||
            mode === 'linear-search') &&
          node.value === targetValue;

        return (
          <SingleNode3D
            key={node.id}
            node={node}
            mode={mode}
            visualState={visualState}
            metrics={metrics}
            isHovered={hoveredNodeId === node.id}
            isTargetNode={isTargetNode}
            onHover={onHoverNode}
            onClick={onNodeClick}
          />
        );
      })}

      {/* Floating 3D Billboard Hover Tooltip */}
      {hoveredNode && (
        <HoveredTooltipBillboard
          node={hoveredNode}
          mode={mode}
          visualState={step?.nodeStates[hoveredNode.id] ?? 'unvisited'}
          metrics={step?.nodeMetrics[hoveredNode.id]}
          editTool={editTool}
          targetValue={targetValue}
        />
      )}
    </group>
  );
}
