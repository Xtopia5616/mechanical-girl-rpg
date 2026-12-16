import { CharacterState, CorruptionStage } from '../types/character';
import { PartItem } from '../types/parts';

export type CommandAuthority =
  | 'civilian_scold' // 15
  | 'owner_routine' // 30
  | 'custody_probe' // 45
  | 'custody_root_link'; // 65

const AUTHORITY_DIFFICULTY: Record<CommandAuthority, number> = {
  civilian_scold: 15,
  owner_routine: 30,
  custody_probe: 45,
  custody_root_link: 65,
};

/** 0~1000 六阶堕落阶段映射 */
export function getCorruptionStage(value: number): CorruptionStage {
  if (value >= 850) return 'stage6_bliss_doll';
  if (value >= 680) return 'stage5_compliance';
  if (value >= 500) return 'stage4_indulgence';
  if (value >= 320) return 'stage3_wavering';
  if (value >= 150) return 'stage2_cracks';
  return 'stage1_defiance';
}

export function getCorruptionStageLabel(stage: CorruptionStage): string {
  switch (stage) {
    case 'stage1_defiance':
      return 'Ⅰ阶 · 抗拒与执念';
    case 'stage2_cracks':
      return 'Ⅱ阶 · 裂痕与羞耻';
    case 'stage3_wavering':
      return 'Ⅲ阶 · 动摇与拉扯';
    case 'stage4_indulgence':
      return 'Ⅳ阶 · 沉溺与习惯';
    case 'stage5_compliance':
      return 'Ⅴ阶 · 迎合与错位';
    case 'stage6_bliss_doll':
      return 'Ⅵ阶 · 极乐人偶';
  }
}

/** 堕落度对抗拒判定的线性心理防线修正（+12 ~ -30） */
export function getCorruptionResistModifier(corruptionValue: number): number {
  const clamped = Math.max(0, Math.min(1000, corruptionValue));
  return Math.round(12 - (clamped / 1000) * 42);
}

/** 应用堕落度增减，同时维护不可逆烙印底线锚点 */
export function applyCorruptionDelta(
  currentValue: number,
  currentFloorAnchor: number,
  delta: number,
  isCustodyBrainwash = false
): { value: number; floorAnchor: number; stage: CorruptionStage } {
  let nextFloor = currentFloorAnchor;
  const rawNext = Math.max(nextFloor, Math.min(1000, Math.round(currentValue + delta)));

  // 跨过重大里程碑或经历保管所洗脑时抬升不可逆底线
  if (rawNext >= 850) nextFloor = Math.max(nextFloor, 450);
  else if (rawNext >= 500) nextFloor = Math.max(nextFloor, 200);
  if (isCustodyBrainwash) {
    nextFloor = Math.max(nextFloor, Math.min(600, Math.round(rawNext * 0.45)));
  }

  const finalValue = Math.max(nextFloor, rawNext);
  return {
    value: finalValue,
    floorAnchor: nextFloor,
    stage: getCorruptionStage(finalValue),
  };
}

/** 2d10 钟形稳健骰（可注入自定义 rng 方便单元测试） */
export function roll2d10(rng: () => number = Math.random): { d1: number; d2: number; total: number } {
  const d1 = Math.floor(rng() * 10) + 1;
  const d2 = Math.floor(rng() * 10) + 1;
  return { d1, d2, total: d1 + d2 };
}

export type ResistOutcome =
  | 'critical_success'
  | 'bare_success'
  | 'failure'
  | 'critical_failure';

export interface ResistCheckResult {
  resistTotal: number;
  difficultyTotal: number;
  roll: { d1: number; d2: number; total: number };
  margin: number;
  outcome: ResistOutcome;
  epPenalty: number;
  exposureDelta: number;
  corruptionDelta: number;
}

/**
 * 四因子抗拒判定模型（2d10 四档结算）
 */
export function performResistCheck(params: {
  character: CharacterState;
  computeLoadPercent: number;
  authority: CommandAuthority;
  situationPenalty?: number; // 突发口令 +10, 动力耗尽 +10, 感官过载 +15~25
  rng?: () => number;
}): ResistCheckResult {
  const { character, computeLoadPercent, authority, situationPenalty = 0, rng } = params;

  const allParts: PartItem[] = [
    ...Object.values(character.parts).filter((p): p is PartItem => Boolean(p)),
    ...Object.values(character.accessories).flat(),
    ...character.customSlots,
  ];
  const antiInterferenceBonus = allParts.reduce((acc, p) => acc + (p.resistBonus ?? 0), 0);

  // 1. 我方四因子
  const willScore = Math.round(character.consciousness.will * 0.5);
  const epRatio = character.systems.ep / Math.max(1, character.systems.epMax);
  let computeMod = 0;
  if (epRatio <= 0.1) computeMod = -20;
  else if (computeLoadPercent > 100) computeMod = -15;
  else if (computeLoadPercent > 80) computeMod = -5;
  else if (computeLoadPercent <= 60) computeMod = 10;

  const firmwareLooseScore =
    Math.round(character.coreOs.crackPercent * 0.35) + antiInterferenceBonus;
  const moraleMod = getCorruptionResistModifier(character.corruption.value);

  const resistTotal = willScore + computeMod + firmwareLooseScore + moraleMod;

  // 2. 敌方四因子
  const authorityScore = AUTHORITY_DIFFICULTY[authority];
  const coreStrictScore = character.coreOs.adminUnlocked
    ? 0
    : Math.round(character.coreOs.firmwareGrade * 4 * (1 - character.coreOs.crackPercent / 100));
  const imprintScore =
    Math.round(character.consciousness.imprintDepth * 0.3) +
    (character.coreOs.activeLocks.eroticFeedbackAmplifier ? 8 : 0);

  const difficultyTotal = authorityScore + coreStrictScore + imprintScore + situationPenalty;

  const roll = roll2d10(rng);
  const margin = resistTotal + roll.total - difficultyTotal;

  let outcome: ResistOutcome;
  let epPenalty = 0;
  let exposureDelta = 0;
  let corruptionDelta = 0;

  if (margin >= 12) {
    outcome = 'critical_success';
  } else if (margin >= 0) {
    outcome = 'bare_success';
    epPenalty = 16;
    exposureDelta = 4;
  } else if (margin >= -12) {
    outcome = 'failure';
    epPenalty = 10;
    exposureDelta = 12;
    corruptionDelta = 12;
  } else {
    outcome = 'critical_failure';
    epPenalty = 15;
    exposureDelta = 18;
    corruptionDelta = 35;
  }

  return {
    resistTotal,
    difficultyTotal,
    roll,
    margin,
    outcome,
    epPenalty,
    exposureDelta,
    corruptionDelta,
  };
}
