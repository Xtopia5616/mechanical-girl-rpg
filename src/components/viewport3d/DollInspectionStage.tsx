import { Html, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ArrowLeft, CheckCircle2, Eye, Sparkles, Wrench } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { evaluatePartCompatibility, getAnchorGrades } from '../../engine/compatibility';
import { useGameStore } from '../../store/useGameStore';
import { AccessoryGroupId, PartItem, StandardSlotId, VisualStyle } from '../../types/parts';
import { formatDisguise, formatFrame, formatGrade, formatHeartType } from '../../utils/formatters';

type LayerId = 'core_network' | 'skeleton' | 'limbs_base' | 'bionic_skin' | 'accessories';

interface SlotMeta {
  id: StandardSlotId | AccessoryGroupId;
  label: string;
  layer: LayerId;
  anchor: [number, number, number];
  side: 'left' | 'right';
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  highlightZone: 'head' | 'torso' | 'core' | 'arm_left' | 'arm_right' | 'legs' | 'waist';
  isAccessoryGroup?: boolean;
}

const LAYER_META: {
  id: LayerId;
  label: string;
  sub: string;
  anchor: [number, number, number];
  side: 'left' | 'right';
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  xrayOuter?: boolean;
}[] = [
  {
    id: 'core_network',
    label: '核心与管网',
    sub: '心核 · 动力 · 魔导回路',
    anchor: [0.06, 0.22, 0.22],
    side: 'right',
    cameraPos: [0.65, 0.28, 2.25],
    cameraTarget: [0, 0.16, 0],
    xrayOuter: true,
  },
  {
    id: 'skeleton',
    label: '主体骨架',
    sub: '体型尺度 · 承重钢骨',
    anchor: [-0.08, -0.05, 0.16],
    side: 'left',
    cameraPos: [-0.55, 0.05, 2.45],
    cameraTarget: [0, -0.05, 0],
    xrayOuter: true,
  },
  {
    id: 'limbs_base',
    label: '躯干与四肢',
    sub: '机械肢体 · 武装基底',
    anchor: [0.34, 0.08, 0.06],
    side: 'right',
    cameraPos: [0.85, 0.15, 2.35],
    cameraTarget: [0.08, 0.08, 0],
  },
  {
    id: 'bionic_skin',
    label: '仿生表皮',
    sub: '拟真蒙皮 · 曲线体态',
    anchor: [-0.22, 0.56, 0.16],
    side: 'left',
    cameraPos: [-0.45, 0.42, 2.2],
    cameraTarget: [0, 0.3, 0],
  },
  {
    id: 'accessories',
    label: '外置配件',
    sub: '屏蔽器 · 备用储能盒',
    anchor: [-0.26, -0.22, 0.18],
    side: 'left',
    cameraPos: [-0.6, -0.1, 2.35],
    cameraTarget: [0, -0.1, 0],
  },
];

const SLOT_METAS: SlotMeta[] = [
  {
    id: 'power_heart',
    label: '主动力心脏',
    layer: 'core_network',
    anchor: [0, 0.2, -0.22],
    side: 'right',
    // 特写自动绕转到背后观察发条钥匙孔！
    cameraPos: [0.75, 0.26, -2.0],
    cameraTarget: [0, 0.18, 0],
    highlightZone: 'core',
  },
  {
    id: 'processing_core',
    label: '处理核心',
    layer: 'core_network',
    anchor: [0, 0.68, 0.12],
    side: 'left',
    cameraPos: [-0.35, 0.65, 1.85],
    cameraTarget: [0, 0.65, 0],
    highlightZone: 'head',
  },
  {
    id: 'magic_circuit',
    label: '全身魔导回路',
    layer: 'core_network',
    anchor: [0.16, 0.05, 0.2],
    side: 'right',
    cameraPos: [0.55, 0.18, 2.1],
    cameraTarget: [0, 0.12, 0],
    highlightZone: 'core',
  },
  {
    id: 'skel_torso',
    label: '躯干主骨架',
    layer: 'skeleton',
    anchor: [0, 0.1, 0.14],
    side: 'right',
    cameraPos: [0.55, 0.12, 2.1],
    cameraTarget: [0, 0.08, 0],
    highlightZone: 'torso',
  },
  {
    id: 'skel_leg_left',
    label: '下肢钢骨',
    layer: 'skeleton',
    anchor: [-0.14, -0.55, 0.1],
    side: 'left',
    cameraPos: [-0.45, -0.35, 2.2],
    cameraTarget: [0, -0.5, 0],
    highlightZone: 'legs',
  },
  {
    id: 'base_arm_left',
    label: '左臂机械基底',
    layer: 'limbs_base',
    anchor: [-0.33, 0.1, 0.05],
    side: 'left',
    cameraPos: [-1.1, 0.2, 1.95],
    cameraTarget: [-0.25, 0.1, 0],
    highlightZone: 'arm_left',
  },
  {
    id: 'base_arm_right',
    label: '右臂机械基底',
    layer: 'limbs_base',
    anchor: [0.33, 0.1, 0.05],
    side: 'right',
    cameraPos: [1.1, 0.2, 1.95],
    cameraTarget: [0.25, 0.1, 0],
    highlightZone: 'arm_right',
  },
  {
    id: 'skin_torso',
    label: '胸腹拟真覆层',
    layer: 'bionic_skin',
    anchor: [0.12, 0.18, 0.24],
    side: 'right',
    cameraPos: [0.5, 0.22, 1.85],
    cameraTarget: [0, 0.16, 0],
    highlightZone: 'torso',
  },
  {
    id: 'skin_head_neck',
    label: '头颈面容覆层',
    layer: 'bionic_skin',
    anchor: [-0.12, 0.72, 0.22],
    side: 'left',
    cameraPos: [-0.4, 0.7, 1.75],
    cameraTarget: [0, 0.68, 0],
    highlightZone: 'head',
  },
  {
    id: 'acc_stealth_anti_detect',
    label: '隐匿与反检测槽',
    layer: 'accessories',
    anchor: [-0.22, -0.18, 0.2],
    side: 'left',
    cameraPos: [-0.65, -0.05, 1.95],
    cameraTarget: [0, -0.1, 0],
    highlightZone: 'waist',
    isAccessoryGroup: true,
  },
  {
    id: 'acc_power_cooling',
    label: '动力与散热挂件槽',
    layer: 'accessories',
    anchor: [0.22, -0.18, 0.2],
    side: 'right',
    cameraPos: [0.65, -0.05, 1.95],
    cameraTarget: [0, -0.1, 0],
    highlightZone: 'waist',
    isAccessoryGroup: true,
  },
];

const STYLE_COLOR: Record<VisualStyle, string> = {
  raw_brass: '#c49646',
  heavy_armor: '#475569',
  sleek_alloy: '#94a3b8',
  magic_arcane: '#7dd3fc',
  bionic_low: '#e5c6b3',
  bionic_high: '#f7d7c4',
};

/** 丝滑相机聚焦控制器 */
function CameraRig({
  targetPos,
  lookAt,
  isCustomizing,
}: {
  targetPos: [number, number, number];
  lookAt: [number, number, number];
  isCustomizing: boolean;
}) {
  const { camera } = useThree();
  const controlsRef = useRef<any>(null);
  const desiredPos = useMemo(() => new THREE.Vector3(...targetPos), [targetPos]);
  const desiredLook = useMemo(() => new THREE.Vector3(...lookAt), [lookAt]);

  useFrame((_, delta) => {
    const speed = Math.min(1, delta * 4.5);
    if (isCustomizing) {
      camera.position.lerp(desiredPos, speed);
      if (controlsRef.current) {
        controlsRef.current.target.lerp(desiredLook, speed);
        controlsRef.current.update();
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      minDistance={1.55}
      maxDistance={4.4}
      enableDamping
      dampingFactor={0.08}
    />
  );
}

/** 3D 空间牵引指线标签 */
function CalloutPin({
  position,
  label,
  sub,
  side,
  active,
  onClick,
}: {
  position: [number, number, number];
  label: string;
  sub?: string;
  side: 'left' | 'right';
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <Html position={position} center zIndexRange={[20, 0]}>
      <div
        className={`flex items-center select-none pointer-events-auto ${
          side === 'left' ? 'flex-row-reverse -translate-x-[52%]' : 'flex-row translate-x-[52%]'
        }`}
      >
        {/* 锚点光珠 */}
        <span
          className={`w-2.5 h-2.5 rounded-full shrink-0 border ${
            active
              ? 'bg-sky-300 border-white shadow-[0_0_12px_#38bdf8]'
              : 'bg-brass-300 border-brass-500 shadow-[0_0_8px_rgba(212,168,79,0.8)]'
          }`}
        />
        {/* 细黄铜/青光引导线 */}
        <span
          className={`h-[1px] w-10 shrink-0 ${
            active ? 'bg-sky-300/90' : 'bg-gradient-to-r from-brass-400/90 to-brass-400/35'
          }`}
        />
        {/* 典雅文字铭牌 */}
        <button
          type="button"
          onClick={onClick}
          className={`px-2.5 py-1.5 rounded border backdrop-blur-md text-left whitespace-nowrap transition hover:scale-105 ${
            active
              ? 'border-sky-400 bg-[#0d1929]/90 text-sky-100 shadow-[0_0_14px_rgba(56,189,248,0.28)]'
              : 'border-brass-500/60 bg-[#121623]/88 text-brass-100 hover:border-brass-300'
          }`}
        >
          <div className="text-[11px] font-semibold tracking-wide">{label}</div>
          {sub && <div className="text-[9px] text-slate-400 mt-0.5">{sub}</div>}
        </button>
      </div>
    </Html>
  );
}

function InteractiveDollModel({
  inspectMode,
  selectedLayer,
  selectedSlot,
  onSelectLayer,
  onSelectSlot,
}: {
  inspectMode: 'view' | 'layers' | 'slots' | 'slot_detail';
  selectedLayer: LayerId | null;
  selectedSlot: SlotMeta | null;
  onSelectLayer: (id: LayerId) => void;
  onSelectSlot: (slot: SlotMeta) => void;
}) {
  const { character, derived } = useGameStore();
  const rootRef = useRef<THREE.Group>(null);
  const chestGroupRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const hairBackRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const windKeyRef = useRef<THREE.Group>(null);
  const magicRingRef = useRef<THREE.Mesh>(null);

  const frameScale =
    derived.dominantFrame === 'petite' ? 0.87 : derived.dominantFrame === 'tall' ? 1.12 : 1.0;

  const { chest, waist, hip, limb } = derived.bodyVolume;
  const torsoStyle =
    character.parts.skin_torso?.visualStyle ??
    character.parts.skel_torso?.visualStyle ??
    'raw_brass';
  const headStyle = character.parts.skin_head_neck?.visualStyle ?? 'bionic_low';
  const leftArmStyle = character.parts.base_arm_left?.visualStyle ?? 'raw_brass';
  const rightArmStyle = character.parts.base_arm_right?.visualStyle ?? 'raw_brass';
  const legStyle = character.parts.skel_leg_left?.visualStyle ?? 'raw_brass';

  const isStiff = derived.isConsciousStiff;
  const isOverclock = character.coreOs.mode === 'combat_overclock';
  const heat = character.systems.heat;
  const hasMagic = character.systems.magicInstalled;
  const isClockwork = character.systems.powerHeartType === 'clockwork';

  // 是否开启外层 X-Ray 蓝图透视（当选中深层心核或骨架时自动触发！）
  const isXrayActive =
    selectedLayer === 'core_network' || selectedLayer === 'skeleton';

  // 根据聚焦区域计算各部位不透明度（突出选中、虚化其余）
  const getZoneOpacity = (zone: SlotMeta['highlightZone']) => {
    if (inspectMode === 'view' || inspectMode === 'layers') return 1.0;
    if (selectedSlot) {
      return selectedSlot.highlightZone === zone ? 1.0 : 0.16;
    }
    if (selectedLayer === 'core_network') return zone === 'core' ? 1.0 : 0.18;
    if (selectedLayer === 'skeleton') return zone === 'torso' || zone === 'legs' ? 0.85 : 0.18;
    if (selectedLayer === 'limbs_base') return zone === 'arm_left' || zone === 'arm_right' ? 1.0 : 0.22;
    if (selectedLayer === 'bionic_skin') return zone === 'head' || zone === 'torso' ? 1.0 : 0.25;
    if (selectedLayer === 'accessories') return zone === 'waist' ? 1.0 : 0.28;
    return 1.0;
  };

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const aliveFactor = isStiff ? 0 : isOverclock ? 0.15 : 1.0;

    if (rootRef.current) {
      rootRef.current.position.y = -0.92 + Math.sin(t * 1.55) * 0.016 * aliveFactor;
    }
    if (chestGroupRef.current) {
      const breath = 1 + Math.sin(t * 2.0) * 0.024 * aliveFactor;
      chestGroupRef.current.scale.set(1, breath, breath);
    }
    if (headRef.current) {
      headRef.current.rotation.z = Math.sin(t * 0.85) * 0.04 * aliveFactor;
      headRef.current.rotation.y = Math.sin(t * 0.6) * 0.07 * aliveFactor;
    }
    if (hairBackRef.current) {
      hairBackRef.current.rotation.z = Math.sin(t * 1.35 - 0.5) * 0.055 * aliveFactor;
    }
    if (leftArmRef.current && rightArmRef.current) {
      const sway = Math.sin(t * 1.45) * 0.036 * aliveFactor;
      leftArmRef.current.rotation.z = 0.12 + sway;
      rightArmRef.current.rotation.z = -0.12 - sway;
    }
    if (windKeyRef.current && isClockwork && !isStiff) {
      windKeyRef.current.rotation.z = t * 0.8;
    }
    if (magicRingRef.current && hasMagic) {
      magicRingRef.current.rotation.y = t * 1.1;
    }
  });

  const waistScaleX = Math.max(0.68, 0.92 + waist * 0.22);
  const chestRadius = Math.max(0.11, 0.16 + chest * 0.075);
  const hipScaleX = Math.max(0.88, 1.0 + hip * 0.28);
  const limbRadius = Math.max(0.065, 0.085 + limb * 0.03);

  const headOpacity = getZoneOpacity('head');
  const torsoOpacity = getZoneOpacity('torso');
  const armLeftOpacity = getZoneOpacity('arm_left');
  const armRightOpacity = getZoneOpacity('arm_right');
  const legsOpacity = getZoneOpacity('legs');
  const coreOpacity = getZoneOpacity('core');

  const visibleSlots = useMemo(
    () => SLOT_METAS.filter((s) => s.layer === selectedLayer),
    [selectedLayer]
  );

  return (
    <group ref={rootRef} scale={[frameScale, frameScale, frameScale]}>
      {/* 头部与发丝 */}
      <group ref={headRef} position={[0, 1.68, 0]}>
        <mesh>
          <sphereGeometry args={[0.24, 24, 24]} />
          <meshToonMaterial
            color={isXrayActive && headOpacity < 0.5 ? '#38bdf8' : STYLE_COLOR[headStyle]}
            transparent
            opacity={headOpacity}
            wireframe={isXrayActive && headOpacity < 0.5}
          />
        </mesh>
        <mesh position={[-0.08, 0.02, 0.21]}>
          <sphereGeometry args={[0.032, 12, 12]} />
          <meshStandardMaterial
            color={isOverclock ? '#f43f5e' : '#38bdf8'}
            emissive={isOverclock ? '#f43f5e' : '#38bdf8'}
            emissiveIntensity={1.6}
            transparent
            opacity={headOpacity}
          />
        </mesh>
        <mesh position={[0.08, 0.02, 0.21]}>
          <sphereGeometry args={[0.032, 12, 12]} />
          <meshStandardMaterial
            color={isOverclock ? '#f43f5e' : '#38bdf8'}
            emissive={isOverclock ? '#f43f5e' : '#38bdf8'}
            emissiveIntensity={1.6}
            transparent
            opacity={headOpacity}
          />
        </mesh>
        <mesh position={[0, 0.06, -0.02]}>
          <sphereGeometry args={[0.255, 20, 20, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
          <meshToonMaterial color="#1c2333" transparent opacity={headOpacity} />
        </mesh>
        <mesh ref={hairBackRef} position={[0, -0.22, -0.18]}>
          <coneGeometry args={[0.24, 0.65, 16]} />
          <meshToonMaterial color="#1c2333" transparent opacity={headOpacity} />
        </mesh>
      </group>

      {/* 颈部黄铜关节环 */}
      <mesh position={[0, 1.4, 0]}>
        <cylinderGeometry args={[0.065, 0.075, 0.14, 16]} />
        <meshStandardMaterial color="#c49646" metalness={0.75} roughness={0.3} />
      </mesh>

      {/* 深层 X-Ray 透视脊柱与心核（当选中核心或骨架时熠熠生辉！） */}
      <group position={[0, 1.05, 0]}>
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.045, 0.72, 12]} />
          <meshStandardMaterial
            color="#d4a84f"
            emissive="#b8892d"
            emissiveIntensity={isXrayActive ? 1.2 : 0.2}
            metalness={0.8}
            roughness={0.25}
            transparent
            opacity={isXrayActive ? 0.95 : 0.3}
          />
        </mesh>
        <mesh position={[0, 0.12, 0]}>
          <octahedronGeometry args={[0.11, 1]} />
          <meshStandardMaterial
            color={heat >= 75 ? '#ef4444' : '#38bdf8'}
            emissive={heat >= 75 ? '#ef4444' : '#38bdf8'}
            emissiveIntensity={isXrayActive ? 2.1 : 0.8}
            transparent
            opacity={coreOpacity}
          />
        </mesh>
      </group>

      {/* 胸腹躯干（外层在 X-Ray 时自动变为半透明线框蓝图） */}
      <group ref={chestGroupRef} position={[0, 1.06, 0]}>
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.22, 0.17 * waistScaleX, 0.36, 20]} />
          <meshToonMaterial
            color={isXrayActive ? '#38bdf8' : STYLE_COLOR[torsoStyle]}
            transparent
            opacity={isXrayActive ? 0.22 : torsoOpacity}
            wireframe={isXrayActive}
          />
        </mesh>
        <mesh position={[-0.1, 0.14, 0.16]}>
          <sphereGeometry args={[chestRadius, 18, 18]} />
          <meshToonMaterial
            color={isXrayActive ? '#38bdf8' : STYLE_COLOR[torsoStyle]}
            transparent
            opacity={isXrayActive ? 0.18 : torsoOpacity}
            wireframe={isXrayActive}
          />
        </mesh>
        <mesh position={[0.1, 0.14, 0.16]}>
          <sphereGeometry args={[chestRadius, 18, 18]} />
          <meshToonMaterial
            color={isXrayActive ? '#38bdf8' : STYLE_COLOR[torsoStyle]}
            transparent
            opacity={isXrayActive ? 0.18 : torsoOpacity}
            wireframe={isXrayActive}
          />
        </mesh>
        <mesh position={[0, -0.14, 0]}>
          <cylinderGeometry args={[0.165 * waistScaleX, 0.19 * hipScaleX, 0.22, 20]} />
          <meshToonMaterial
            color={isXrayActive ? '#38bdf8' : STYLE_COLOR[torsoStyle]}
            transparent
            opacity={isXrayActive ? 0.22 : torsoOpacity}
            wireframe={isXrayActive}
          />
        </mesh>

        {/* 背部发条钥匙 */}
        {isClockwork && (
          <group ref={windKeyRef} position={[0, 0.08, -0.26]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 0.12, 12]} />
              <meshStandardMaterial color="#e6c57a" metalness={0.85} roughness={0.25} />
            </mesh>
            <mesh position={[-0.07, 0, -0.05]}>
              <torusGeometry args={[0.05, 0.014, 10, 20]} />
              <meshStandardMaterial color="#e6c57a" metalness={0.85} roughness={0.25} />
            </mesh>
            <mesh position={[0.07, 0, -0.05]}>
              <torusGeometry args={[0.05, 0.014, 10, 20]} />
              <meshStandardMaterial color="#e6c57a" metalness={0.85} roughness={0.25} />
            </mesh>
          </group>
        )}
      </group>

      {/* 骨盆与臀部 */}
      <mesh position={[0, 0.78, 0]} scale={[hipScaleX, 1, 1 + hip * 0.25]}>
        <sphereGeometry args={[0.23, 20, 20]} />
        <meshToonMaterial
          color={isXrayActive ? '#38bdf8' : STYLE_COLOR[torsoStyle]}
          transparent
          opacity={isXrayActive ? 0.2 : torsoOpacity}
          wireframe={isXrayActive}
        />
      </mesh>

      {/* 左右臂 */}
      <group ref={leftArmRef} position={[-0.31, 1.24, 0]}>
        <mesh position={[0, -0.26, 0]}>
          <capsuleGeometry args={[limbRadius, 0.48, 8, 16]} />
          <meshToonMaterial color={STYLE_COLOR[leftArmStyle]} transparent opacity={armLeftOpacity} />
        </mesh>
      </group>
      <group ref={rightArmRef} position={[0.31, 1.24, 0]}>
        <mesh position={[0, -0.26, 0]}>
          <capsuleGeometry args={[limbRadius, 0.48, 8, 16]} />
          <meshToonMaterial color={STYLE_COLOR[rightArmStyle]} transparent opacity={armRightOpacity} />
        </mesh>
      </group>

      {/* 左右腿 */}
      <mesh position={[-0.13, 0.32, 0]}>
        <capsuleGeometry args={[0.088, 0.68, 8, 16]} />
        <meshToonMaterial color={STYLE_COLOR[legStyle]} transparent opacity={legsOpacity} />
      </mesh>
      <mesh position={[0.13, 0.32, 0]}>
        <capsuleGeometry args={[0.088, 0.68, 8, 16]} />
        <meshToonMaterial color={STYLE_COLOR[legStyle]} transparent opacity={legsOpacity} />
      </mesh>

      {/* 魔导激活环 */}
      {hasMagic && (
        <mesh ref={magicRingRef} position={[0, 1.05, 0]} rotation={[Math.PI / 2.2, 0, 0]}>
          <torusGeometry args={[0.6, 0.012, 8, 48]} />
          <meshStandardMaterial color="#38bdf8" emissive="#a855f7" emissiveIntensity={2.0} />
        </mesh>
      )}

      {/* 底座黄铜星盘圆台 */}
      <mesh position={[0, -0.14, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.48, 0.66, 48]} />
        <meshStandardMaterial
          color="#c49646"
          emissive="#8f661d"
          emissiveIntensity={0.45}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, -0.142, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.72, 0.75, 48]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#38bdf8"
          emissiveIntensity={0.35}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 一级空间牵引指线：五大结构层级 */}
      {inspectMode === 'layers' &&
        LAYER_META.map((layer) => (
          <CalloutPin
            key={layer.id}
            position={[layer.anchor[0], layer.anchor[1] + 0.92, layer.anchor[2]]}
            label={layer.label}
            sub={layer.sub}
            side={layer.side}
            onClick={() => onSelectLayer(layer.id)}
          />
        ))}

      {/* 二/三级空间牵引指线：具体独立槽位 */}
      {(inspectMode === 'slots' || inspectMode === 'slot_detail') &&
        visibleSlots.map((slot) => (
          <CalloutPin
            key={slot.id}
            position={[slot.anchor[0], slot.anchor[1] + 0.92, slot.anchor[2]]}
            label={slot.label}
            side={slot.side}
            active={selectedSlot?.id === slot.id}
            onClick={() => onSelectSlot(slot)}
          />
        ))}
    </group>
  );
}

export function DollInspectionStage() {
  const { character, derived, equipPartFromWarehouse } = useGameStore();
  const [inspectMode, setInspectMode] = useState<'view' | 'layers' | 'slots' | 'slot_detail'>('view');
  const [selectedLayer, setSelectedLayer] = useState<LayerId | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<SlotMeta | null>(null);

  const anchors = getAnchorGrades(character);

  // 动态计算相机聚焦点
  const { cameraPos, cameraTarget } = useMemo(() => {
    if (inspectMode === 'slot_detail' && selectedSlot) {
      return { cameraPos: selectedSlot.cameraPos, cameraTarget: selectedSlot.cameraTarget };
    }
    if (inspectMode === 'slots' && selectedLayer) {
      const lm = LAYER_META.find((l) => l.id === selectedLayer)!;
      return { cameraPos: lm.cameraPos, cameraTarget: lm.cameraTarget };
    }
    return {
      cameraPos: [0, 0.3, 3.15] as [number, number, number],
      cameraTarget: [0, 0.1, 0] as [number, number, number],
    };
  }, [inspectMode, selectedLayer, selectedSlot]);

  const handleEnterCustomize = () => {
    setInspectMode('layers');
    setSelectedLayer(null);
    setSelectedSlot(null);
  };

  const handleSelectLayer = (id: LayerId) => {
    setSelectedLayer(id);
    setSelectedSlot(null);
    setInspectMode('slots');
  };

  const handleSelectSlot = (slot: SlotMeta) => {
    setSelectedSlot(slot);
    setInspectMode('slot_detail');
  };

  const handleBack = () => {
    if (inspectMode === 'slot_detail') {
      setSelectedSlot(null);
      setInspectMode('slots');
    } else if (inspectMode === 'slots') {
      setSelectedLayer(null);
      setInspectMode('layers');
    } else {
      setInspectMode('view');
    }
  };

  // 当前选中槽位的已装部件与可换备选件
  const currentEquipped: PartItem[] = useMemo(() => {
    if (!selectedSlot) return [];
    if (selectedSlot.isAccessoryGroup) {
      return character.accessories[selectedSlot.id as AccessoryGroupId] ?? [];
    }
    const p = character.parts[selectedSlot.id as StandardSlotId];
    return p ? [p] : [];
  }, [selectedSlot, character]);

  const candidateParts: PartItem[] = useMemo(() => {
    if (!selectedSlot) return [];
    return character.warehouseParts.filter((p) => p.slot === selectedSlot.id);
  }, [selectedSlot, character.warehouseParts]);

  return (
    <div className="relative w-full h-[calc(100vh-128px)] min-h-[540px] brass-panel rounded-xl overflow-hidden">
      {/* 全幅 3D 机械少女检视主画布 */}
      <Canvas camera={{ position: [0, 0.3, 3.15], fov: 40 }}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[3, 5, 4]} intensity={1.35} color="#fde68a" />
        <directionalLight position={[-3, 2, -3]} intensity={0.75} color="#38bdf8" />
        <InteractiveDollModel
          inspectMode={inspectMode}
          selectedLayer={selectedLayer}
          selectedSlot={selectedSlot}
          onSelectLayer={handleSelectLayer}
          onSelectSlot={handleSelectSlot}
        />
        <CameraRig
          targetPos={cameraPos}
          lookAt={cameraTarget}
          isCustomizing={inspectMode !== 'view'}
        />
      </Canvas>

      {/* 左上角：常态角色体感铭文 / 改装模式层级导航面包屑 */}
      <div className="absolute top-5 left-5 max-w-xs space-y-3 pointer-events-auto">
        {inspectMode === 'view' ? (
          <div className="p-4 rounded-lg bg-[#0d111b]/80 backdrop-blur-md border border-brass-500/30 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-serif-display text-lg text-brass-200">
                {character.coreIdentity.activeName}
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                {character.coreIdentity.factoryCode}
              </span>
            </div>
            <div className="text-xs text-slate-300 leading-relaxed">
              {formatFrame(derived.dominantFrame)} · {derived.estimatedHeightCm}cm ·{' '}
              {derived.totalWeightKg}kg
              <br />
              当前外观：<span className="text-sky-300">{formatDisguise(derived.disguiseLevel)}</span>
              （拟真 {derived.overallBionic}）
            </div>
            <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-brass-500/20 text-center">
              {[
                { k: '力量', v: derived.str },
                { k: '敏捷', v: derived.agi },
                { k: '耐久', v: derived.end },
                { k: '感知', v: derived.per },
              ].map((s) => (
                <div key={s.k} className="bg-slate-950/60 rounded py-1 border border-slate-800/80">
                  <div className="text-[10px] text-slate-400">{s.k}</div>
                  <div className="text-xs font-semibold text-brass-200">{s.v}</div>
                </div>
              ))}
            </div>
            <div className="text-[11px] text-slate-400 italic pt-1">
              {derived.isConsciousStiff
                ? '「动力已经走尽……意识还醒着，四肢却一动也不能动。」'
                : character.systems.heat >= 75
                  ? '「胸口发烫得厉害，背后排压阀正嘶嘶喷着白汽……」'
                  : `「${formatHeartType(character.systems.powerHeartType)}运转平稳，${character.coreIdentity.subconsciousEchoTag}。」`}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleBack}
              className="brass-btn px-3.5 py-1.5 rounded-md text-xs flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {inspectMode === 'layers' ? '退出改装模式' : '返回上层'}
            </button>
            <span className="text-xs px-3 py-1.5 rounded-md bg-[#0d121d]/85 border border-brass-500/30 text-brass-200">
              {inspectMode === 'layers'
                ? '请选择改装结构层'
                : inspectMode === 'slots'
                  ? `层级：${LAYER_META.find((l) => l.id === selectedLayer)?.label}`
                  : `特写：${selectedSlot?.label}`}
            </span>
          </div>
        )}
      </div>

      {/* 底部正中：常态下的【进入改装模式】核心拨钮 */}
      {inspectMode === 'view' && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3">
          <button
            type="button"
            onClick={handleEnterCustomize}
            className="brass-btn px-7 py-2.5 rounded-full text-sm font-semibold flex items-center gap-2 tracking-wide"
          >
            <Wrench className="w-4 h-4" />
            进入改装模式
          </button>
        </div>
      )}

      {/* 右侧：三级聚焦时滑出的槽位详情与换装检验卡 */}
      {inspectMode === 'slot_detail' && selectedSlot && (
        <div className="absolute top-5 right-5 bottom-5 w-80 md:w-96 brass-panel rounded-xl p-4 flex flex-col gap-3 overflow-y-auto animate-bubble bg-[#0c101b]/92 backdrop-blur-md">
          <div className="border-b border-brass-500/25 pb-2.5 flex items-center justify-between">
            <div>
              <div className="text-[10px] uppercase tracking-widest text-brass-400">槽位检验</div>
              <h3 className="font-serif-display text-lg text-brass-200">{selectedSlot.label}</h3>
            </div>
            <Eye className="w-4 h-4 text-sky-400" />
          </div>

          {/* 当前已装部件 */}
          <div className="space-y-2">
            <div className="text-xs text-slate-400">当前装配</div>
            {currentEquipped.length === 0 ? (
              <div className="p-3 rounded border border-dashed border-slate-700 text-xs text-slate-500">
                当前槽位为空，尚未安装组件。
              </div>
            ) : (
              currentEquipped.map((part) => {
                const compat = evaluatePartCompatibility(part, anchors);
                return (
                  <div
                    key={part.id}
                    className="p-3 rounded-lg bg-[#111624] border border-brass-500/35 space-y-1.5"
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-semibold text-slate-100">{part.name}</span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-brass-500/20 text-brass-300">
                        {formatGrade(part.gradeIndex)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{part.description}</p>
                    <div className="flex flex-wrap gap-2 text-[11px] text-slate-300 pt-1">
                      <span>重量 {part.weightKg}kg</span>
                      <span>算力占用 {part.computeCost}</span>
                      <span className={part.wearPercent >= 50 ? 'text-rose-400' : 'text-emerald-300'}>
                        磨损 {part.wearPercent}%
                      </span>
                    </div>
                    {compat.deltaG > 0 && (
                      <div className="text-[11px] text-amber-300 bg-amber-950/30 border border-amber-500/30 rounded px-2 py-1">
                        跨级适配：发挥率 {Math.round(compat.efficiency * 100)}%
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* 可更换备选部件 */}
          <div className="space-y-2 flex-1">
            <div className="text-xs text-sky-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> 仓库可更换部件（{candidateParts.length}）
            </div>
            {candidateParts.length === 0 ? (
              <div className="text-xs text-slate-500 p-3 rounded bg-slate-900/50 border border-slate-800">
                仓库中暂无适配此槽位的替换件。
              </div>
            ) : (
              candidateParts.map((part) => {
                const compat = evaluatePartCompatibility(part, anchors);
                return (
                  <div
                    key={part.id}
                    className="p-3 rounded-lg bg-[#0e1320] border border-slate-800 hover:border-brass-500/50 transition space-y-1.5"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-xs font-semibold text-slate-100">{part.name}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-950 text-sky-300 shrink-0">
                        {formatGrade(part.gradeIndex)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">{part.description}</p>
                    <div className="flex flex-wrap gap-2 text-[10px] text-slate-300">
                      <span>重 {part.weightKg}kg</span>
                      <span>算力 {part.computeCost}</span>
                      <span>
                        条件：
                        {part.installRequirement === 'self'
                          ? '可自主快拆'
                          : part.installRequirement === 'large_rig_craftsman'
                            ? '需大型改装台与工匠'
                            : '需意识流转装置'}
                      </span>
                    </div>
                    {compat.deltaG >= 3 && (
                      <div className="text-[10px] text-rose-300">
                        注意：高出当前底座 {compat.deltaG} 档，强装将触发过载风险
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => equipPartFromWarehouse(part.id)}
                      className="w-full mt-1 py-1.5 rounded brass-btn text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      装配此部件
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
