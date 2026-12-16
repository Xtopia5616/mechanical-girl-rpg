/** 四级十二档大类 */
export type PartTier = 'low' | 'mid' | 'high' | 'apex';
/** 1=初, 2=中, 3=精/极 */
export type SubGrade = 1 | 2 | 3;
/** 统一整数档位索引 G ∈ [1, 12] */
export type GradeIndex = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export type PartCategory =
  | 'core'
  | 'skeleton'
  | 'base'
  | 'bionic_skin'
  | 'accessory'
  | 'custom';

export type Specialization =
  | 'combat'
  | 'agility'
  | 'bionic'
  | 'sensory'
  | 'magic'
  | 'durable'
  | 'stealth';

/** 视觉样式族：用于驱动 3D 材质槽位替换与 2D 蓝图着色 */
export type VisualStyle =
  | 'raw_brass'
  | 'heavy_armor'
  | 'sleek_alloy'
  | 'magic_arcane'
  | 'bionic_low'
  | 'bionic_high';

/** 主骨架体型尺度：萝莉 / 标准少女 / 高挑御姐 */
export type BodyFrame = 'petite' | 'standard' | 'tall';

/** 局部体态形态键权重修正（-1.0 极纤瘦 ~ 0 匀称 ~ +1.0 极丰腴/厚实） */
export interface BodyVolume {
  chest: number;
  waist: number;
  hip: number;
  limb: number;
}

/** 拆装门槛 */
export type InstallRequirement =
  | 'self'
  | 'large_rig_craftsman'
  | 'consciousness_transfer';

/** 主动力心脏类型 */
export type PowerHeartType =
  | 'clockwork'
  | 'battery'
  | 'steam_combustion'
  | 'magic_core_furnace'
  | 'apex_silent_furnace';

/** 所属承载锚点类型（决定柔性跨级适配度检测基准） */
export type AnchorSystem = 'elec' | 'power' | 'skeleton' | 'magic';

/** 精细化身体独立槽位 ID（完整覆盖阶段一 A~E 类槽位） */
export type StandardSlotId =
  // A. 深层核心部件槽
  | 'processing_core'
  | 'power_heart'
  | 'electronic_battery'
  | 'cooling_system'
  | 'elec_bus'
  | 'power_transmission'
  | 'magic_circuit'
  | 'magic_core'
  | 'erotic_base_system'
  // B. 拆分式主骨架槽（5组，四肢成对独立）
  | 'skel_head_neck'
  | 'skel_torso'
  | 'skel_pelvis'
  | 'skel_arm_left'
  | 'skel_arm_right'
  | 'skel_leg_left'
  | 'skel_leg_right'
  // C. 主体功能基底槽
  | 'base_head'
  | 'base_eye_left'
  | 'base_eye_right'
  | 'base_voice_audio'
  | 'base_torso'
  | 'base_chest'
  | 'base_waist_pelvis'
  | 'base_hip'
  | 'base_intimate'
  | 'base_arm_left'
  | 'base_arm_right'
  | 'base_hand_left'
  | 'base_hand_right'
  | 'base_leg_left'
  | 'base_leg_right'
  | 'base_foot_left'
  | 'base_foot_right'
  // D. 拟真覆层槽（分片覆盖）
  | 'skin_head_neck'
  | 'skin_torso'
  | 'skin_pelvis_intimate'
  | 'skin_arm_left'
  | 'skin_arm_right'
  | 'skin_leg_left'
  | 'skin_leg_right';

/** 5 组外置拓展配件槽大类 */
export type AccessoryGroupId =
  | 'acc_sensory_erotic'
  | 'acc_stealth_anti_detect'
  | 'acc_power_cooling'
  | 'acc_weapon_exotic'
  | 'acc_utility_storage';

/** 服装栏 8 槽位 */
export type ClothingSlotId =
  | 'hairstyle'
  | 'headwear'
  | 'top'
  | 'bottom'
  | 'socks'
  | 'shoes'
  | 'bra'
  | 'panties';

export interface StatModifiers {
  str?: number;
  agi?: number;
  end?: number;
  per?: number;
  computeMax?: number;
  epMax?: number;
  ppMax?: number;
  mpMax?: number;
  coolingPerTurn?: number;
  epRechargePerTurn?: number;
  magicConductivity?: number;
  bionicVisual?: number;
  bionicTouch?: number;
  bionicQuiet?: number;
  bionicPhysio?: number;
}

export interface PartItem {
  id: string;
  name: string;
  description: string;
  category: PartCategory;
  slot: StandardSlotId | AccessoryGroupId | 'custom';
  tier: PartTier;
  subGrade: SubGrade;
  gradeIndex: GradeIndex;
  anchorSystem: AnchorSystem;
  /** 若受特定主骨架约束，指明对应骨架槽位 */
  linkedSkeletonSlot?:
    | 'skel_head_neck'
    | 'skel_torso'
    | 'skel_pelvis'
    | 'skel_arm_left'
    | 'skel_arm_right'
    | 'skel_leg_left'
    | 'skel_leg_right';
  specialization: Specialization[];
  visualStyle: VisualStyle;
  bodyFrame?: BodyFrame;
  bodyVolume?: Partial<BodyVolume>;
  powerHeartType?: PowerHeartType;
  /** 是否属于民间魔导/违禁私改件（影响检出率与暴露度） */
  isUnofficialMagic?: boolean;
  isContraband?: boolean;
  statsMod: StatModifiers;
  penalties?: string[];
  computeCost: number;
  powerDraw: number;
  weightKg: number;
  /** 质量是否集中在胸腹核心区（影响重心分布判定） */
  isCoreMass?: boolean;
  /** 检出率修正（正数增加检出，负数代表反检测屏蔽减免） */
  detectionRateMod: number;
  /** 抗干扰/抗拒判定加成 */
  resistBonus?: number;
  /** 战斗中解锁的技能 ID 列表 */
  combatSkills: string[];
  installRequirement: InstallRequirement;
  specialEffects: string[];
  /** 实时磨损百分比 0~100 */
  wearPercent: number;
}

export interface ClothingItem {
  id: string;
  name: string;
  slot: ClothingSlotId;
  /** 适合的体型尺度，若与当前主骨架不符将触发不合身破绽 */
  tailoredFrame: BodyFrame;
  /** 遮盖低级机械接缝/接口的视觉遮蔽值 0~25 */
  coverageBonus: number;
  description: string;
}
