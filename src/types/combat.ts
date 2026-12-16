export type CombatSkillCategory = 'attack' | 'maneuver' | 'system' | 'magic';

export interface CombatSkill {
  id: string;
  name: string;
  category: CombatSkillCategory;
  apCost: number;
  epCost: number;
  ppCost: number;
  mpCost: number;
  heatDelta: number; // 正数产热，负数散热
  lubricationCost: number;
  powerMultiplier: number; // 伤害/效果倍率
  specialTag?:
    | 'steam_blind_vent'
    | 'overclock_toggle'
    | 'power_to_magic_burst'
    | 'emergency_winding'
    | 'self_lubricate';
  description: string;
}

export interface EnemyDefinition {
  id: string;
  name: string;
  regionId: string;
  rank: 'normal' | 'elite' | 'boss';
  hpMax: number;
  atk: number;
  def: number;
  /** 2D 风格化立绘占位标识/配色主题 */
  artTheme: string;
  /** 敌人是否能认出主角机械构造（影响战中暴露度） */
  knowsMechanics: boolean;
  description: string;
  dropPartIds: string[];
  rewardFunds: number;
}

/** 战中 AI 戏剧转折节点浮层载荷 */
export interface CombatAiNodeTrigger {
  triggerType:
    | 'stiff_crisis'
    | 'bionic_tear_exposed'
    | 'overheat_steam_burst'
    | 'boss_phase_two'
    | 'resist_loss';
  title: string;
  narrativePreview: string;
  choices: { id: string; label: string; effectHint: string }[];
}

/** 战后移交 AI 叙事层的结构化战报摘要 JSON */
export interface CombatAftermathSummary {
  enemyName: string;
  outcome: 'victory' | 'escaped' | 'captured' | 'body_scrapped';
  turnsElapsed: number;
  signatureSkillsUsed: string[];
  damagedParts: string[];
  exposedMechanicalTruth: boolean;
  exposureDelta: number;
  finalHeat: number;
  finalPp: number;
}

export interface ActiveCombatState {
  enemy: EnemyDefinition;
  enemyHp: number;
  enemyBlindedTurns: number;
  turn: number;
  ap: number;
  apMax: number;
  /** 当前战斗是否在旁观者面前进行 */
  hasWitnesses: boolean;
  skillsUsed: string[];
  damagedPartsThisFight: string[];
  exposedInFight: boolean;
  combatLog: string[];
  pendingAiNode: CombatAiNodeTrigger | null;
  aftermath: CombatAftermathSummary | null;
}
