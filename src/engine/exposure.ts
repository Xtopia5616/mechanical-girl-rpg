import { CharacterState } from '../types/character';
import { GradeIndex, PartItem } from '../types/parts';

export type AnomalyEventType =
  | 'behavior_overstep' // 人偶身份下言行越界/主动要求升级
  | 'grade_mismatch' // 低端外显爆发超规战力/反应
  | 'disguise_blown' // 人类伪装当众穿帮
  | 'unofficial_magic'; // 被认知为人偶时公开施法或显露魔导回路

export type PublicityLevel = 'private_1v1' | 'secluded_few' | 'public_area' | 'crowded_stage';

export type WitnessAwareness =
  | 'believed_human_clean' // 完全误认为人类且无机械破绽 -> 0.0
  | 'believed_human_linked' // 误认为人类但已有身份串联线索 -> 0.4
  | 'suspicious' // 心生疑窦 -> 0.6
  | 'known_doll' // 明确知道是机械人偶 -> 1.2
  | 'expert_or_custody'; // 懂行贵族、工匠或保管所线人 -> 1.8

const BASE_WEIGHT: Record<AnomalyEventType, number> = {
  behavior_overstep: 10,
  grade_mismatch: 14,
  disguise_blown: 22,
  unofficial_magic: 30,
};

const PUBLICITY_FACTOR: Record<PublicityLevel, number> = {
  private_1v1: 0.25,
  secluded_few: 0.6,
  public_area: 1.0,
  crowded_stage: 1.6,
};

const AWARENESS_FACTOR: Record<WitnessAwareness, number> = {
  believed_human_clean: 0.0,
  believed_human_linked: 0.4,
  suspicious: 0.6,
  known_doll: 1.2,
  expert_or_custody: 1.8,
};

/**
 * 区域暴露度三因子增量公式（严格定义：保管所警觉“异常机械人偶”的程度）
 * ΔExposure = round(E_base × F_public × F_awareness × F_spread)
 */
export function calculateExposureDelta(params: {
  anomaly: AnomalyEventType;
  publicity: PublicityLevel;
  awareness: WitnessAwareness;
  regionSpreadFactor: number;
  /** 仅当属于仪器/魔导扫描类探查时，反侦配件才生效 */
  isInstrumentScan?: boolean;
  antiDetectShieldRatio?: number; // 0 ~ 0.5
}): number {
  const base = BASE_WEIGHT[params.anomaly];
  const fPub = PUBLICITY_FACTOR[params.publicity];
  const fAware = AWARENESS_FACTOR[params.awareness];
  const shieldMult = params.isInstrumentScan
    ? 1 - Math.min(0.5, Math.max(0, params.antiDetectShieldRatio ?? 0))
    : 1;

  return Math.round(base * fPub * fAware * params.regionSpreadFactor * shieldMult);
}

/** 区域暴露度警戒档位 */
export function getExposureAlertLevel(exposure: number): {
  level: 'safe' | 'rumor' | 'suspected' | 'high_alert' | 'lockdown';
  label: string;
} {
  if (exposure >= 100) return { level: 'lockdown', label: '锁定回收追捕' };
  if (exposure >= 75) return { level: 'high_alert', label: '高危排查（进店必检）' };
  if (exposure >= 50) return { level: 'suspected', label: '重点怀疑（偶发口令试探）' };
  if (exposure >= 25) return { level: 'rumor', label: '轻微流言' };
  return { level: 'safe', label: '安全无关注' };
}

/** 跨日/远离后的区域暴露度自然冷却（100 锁定级或身份串联不自然衰减） */
export function decayRegionalExposure(
  currentExposure: number,
  daysPassed: number,
  regionSpreadFactor: number,
  isIdentityLinked: boolean
): number {
  if (currentExposure >= 100 || isIdentityLinked || daysPassed <= 0) {
    return currentExposure;
  }
  const dailyDecay = Math.max(1, Math.round(3 / Math.max(0.5, regionSpreadFactor)));
  return Math.max(0, currentExposure - dailyDecay * daysPassed);
}

/**
 * 保管所强制检测检出率公式（0 ~ 100%）
 * DetectRate = clamp(bodyGrade * 8 + crackPercent * 1.0 + unofficialPenalty - suppressEffort - antiDetectBonus, 0, 100)
 */
export function calculateCustodyDetectRate(params: {
  character: CharacterState;
  bodyGrade: GradeIndex;
  suppressEffort?: number; // 0 ~ 25
}): number {
  const { character, bodyGrade, suppressEffort = 0 } = params;
  const allParts: PartItem[] = [
    ...Object.values(character.parts).filter((p): p is PartItem => Boolean(p)),
    ...Object.values(character.accessories).flat(),
    ...character.customSlots,
  ];

  let partPenalty = 0;
  let antiDetectBonus = 0;

  for (const p of allParts) {
    if (p.detectionRateMod > 0) partPenalty += p.detectionRateMod;
    if (p.detectionRateMod < 0) antiDetectBonus += Math.abs(p.detectionRateMod);
  }

  const raw =
    bodyGrade * 8 +
    character.coreOs.crackPercent * 1.0 +
    partPenalty -
    Math.min(25, Math.max(0, suppressEffort)) -
    antiDetectBonus;

  return Math.max(0, Math.min(100, Math.round(raw)));
}
