import {
  CenterOfGravityStatus,
  CharacterState,
  DerivedCharacterStats,
  DisguiseLevel,
  LubricationStatus,
} from '../types/character';
import { BodyFrame, BodyVolume, GradeIndex, PartItem } from '../types/parts';
import { evaluatePartCompatibility, getAnchorGrades } from './compatibility';

export function getLubricationStatus(lubrication: number): LubricationStatus {
  if (lubrication >= 70) return 'optimal';
  if (lubrication >= 35) return 'mild_dry';
  if (lubrication >= 1) return 'severe_dry';
  return 'seized';
}

export function getIdealWeightRange(frame: BodyFrame): [number, number] {
  if (frame === 'petite') return [34, 42];
  if (frame === 'tall') return [54, 64];
  return [45, 52];
}

export function getEstimatedHeightCm(frame: BodyFrame): number {
  if (frame === 'petite') return 146;
  if (frame === 'tall') return 172;
  return 160;
}

function clampGrade(n: number): GradeIndex {
  return Math.max(1, Math.min(12, Math.round(n))) as GradeIndex;
}

function getPublicLabel(avgGrade: number): string {
  if (avgGrade >= 10) return '违禁尖端造物 / 可征用兵器';
  if (avgGrade >= 7) return '稀有高阶机械人偶';
  if (avgGrade >= 4) return '精密中阶定制人偶';
  return '低端量产机械人偶';
}

/**
 * 计算全机体派生属性、拟真度、体型体重合身度、破绽警示灯与多维评级（全整数体系）
 */
export function computeDerivedStats(character: CharacterState): DerivedCharacterStats {
  const anchors = getAnchorGrades(character);
  const allParts: PartItem[] = [
    ...Object.values(character.parts).filter((p): p is PartItem => Boolean(p)),
    ...Object.values(character.accessories).flat(),
    ...character.customSlots,
  ];

  // 基础底盘值（裸骨架零配件时的保底）
  let str = 80;
  let agi = 80;
  let end = 80;
  let per = 80;
  let computeMax = 0;
  let computeUsed = 18; // Core OS 基础留存内核常驻占用
  let magicConductivity = 0;
  let totalWeightKg = 0;
  let coreMassKg = 0;

  let bionicVisual = 10;
  let bionicTouch = 5;
  let bionicQuiet = 15;
  let bionicPhysio = 5;

  const activeNegatives: string[] = [];
  const skillSet = new Set<string>(['basic_strike', 'defend_brace']);

  // Core OS 后台拟真服务占用算力（战时静默超频态可腾出算力）
  if (character.coreOs.daemons.bionicBackground && character.coreOs.mode === 'bionic_normal') {
    computeUsed += 18;
  }

  // 统计局部体态形态键均值
  const bodyVolume: BodyVolume = { chest: 0, waist: 0, hip: 0, limb: 0 };

  let totalWear = 0;
  let partCountForIntegrity = 0;

  for (const part of allParts) {
    const compat = evaluatePartCompatibility(part, anchors);
    const wearEfficiency = part.wearPercent >= 70 ? 0.72 : part.wearPercent >= 40 ? 0.9 : 1.0;
    const eff = compat.efficiency * wearEfficiency;

    str += Math.round((part.statsMod.str ?? 0) * eff);
    agi += Math.round((part.statsMod.agi ?? 0) * eff);
    end += Math.round((part.statsMod.end ?? 0) * eff);
    per += Math.round((part.statsMod.per ?? 0) * eff);
    computeMax += part.statsMod.computeMax ?? 0;
    magicConductivity += Math.round((part.statsMod.magicConductivity ?? 0) * eff);

    bionicVisual += Math.round((part.statsMod.bionicVisual ?? 0) * eff);
    bionicTouch += Math.round((part.statsMod.bionicTouch ?? 0) * eff);
    bionicQuiet += Math.round((part.statsMod.bionicQuiet ?? 0) * eff);
    bionicPhysio += Math.round((part.statsMod.bionicPhysio ?? 0) * eff);

    computeUsed += Math.round(part.computeCost * compat.costMultiplier);
    totalWeightKg += part.weightKg;
    if (part.isCoreMass || part.slot === 'power_heart' || part.slot === 'skel_torso') {
      coreMassKg += part.weightKg;
    }

    if (part.bodyVolume) {
      bodyVolume.chest = Math.max(-1, Math.min(1, bodyVolume.chest + (part.bodyVolume.chest ?? 0)));
      bodyVolume.waist = Math.max(-1, Math.min(1, bodyVolume.waist + (part.bodyVolume.waist ?? 0)));
      bodyVolume.hip = Math.max(-1, Math.min(1, bodyVolume.hip + (part.bodyVolume.hip ?? 0)));
      bodyVolume.limb = Math.max(-1, Math.min(1, bodyVolume.limb + (part.bodyVolume.limb ?? 0)));
    }

    for (const neg of compat.negativeEffects) activeNegatives.push(neg);
    for (const sk of part.combatSkills) skillSet.add(sk);

    if (part.category !== 'accessory') {
      totalWear += part.wearPercent;
      partCountForIntegrity += 1;
    }
  }

  // 润滑度对力量、敏捷与静音的影响
  const lubricationStatus = getLubricationStatus(character.systems.lubrication);
  if (lubricationStatus === 'mild_dry') {
    bionicQuiet -= 10;
  } else if (lubricationStatus === 'severe_dry') {
    str = Math.round(str * 0.85);
    agi = Math.round(agi * 0.8);
    bionicQuiet -= 25;
    activeNegatives.push('严重缺油：关节发涩发热、磨损翻倍');
  } else if (lubricationStatus === 'seized') {
    str = Math.round(str * 0.55);
    agi = Math.round(agi * 0.45);
    bionicQuiet -= 45;
    activeNegatives.push('干磨锁死：强行活动造成剧烈结构损毁');
  }

  // 战时静默超频态：牺牲拟真与微表情换取感知与机动爆发
  if (character.coreOs.mode === 'combat_overclock') {
    agi = Math.round(agi * 1.15);
    per = Math.round(per * 1.15);
    bionicVisual -= 20;
    bionicPhysio -= 30;
  }

  // 主导体型（由躯干骨架决定）与理想体重区间
  const dominantFrame: BodyFrame = character.parts.skel_torso?.bodyFrame ?? 'standard';
  const idealWeightRangeKg = getIdealWeightRange(dominantFrame);
  const estimatedHeightCm = getEstimatedHeightCm(dominantFrame);
  totalWeightKg = Number(totalWeightKg.toFixed(1));

  // 重心分布判定
  const coreMassRatio = totalWeightKg > 0 ? coreMassKg / totalWeightKg : 0.4;
  let centerOfGravity: CenterOfGravityStatus = 'balanced';
  if (coreMassRatio > 0.58) centerOfGravity = 'severely_imbalanced';
  else if (coreMassRatio > 0.48) centerOfGravity = 'core_heavy';

  // 服装遮蔽度与合身度检测
  const clothes = Object.values(character.clothing).filter((c): c is NonNullable<typeof c> => Boolean(c));
  const clothingCoverage = clothes.reduce((acc, c) => acc + c.coverageBonus, 0);
  let clothingFitIssue: 'fit' | 'too_loose' | 'too_tight' = 'fit';
  const frameRank = { petite: 1, standard: 2, tall: 3 };
  for (const c of clothes) {
    if (c.slot === 'top' || c.slot === 'bottom') {
      const diff = frameRank[dominantFrame] - frameRank[c.tailoredFrame];
      if (diff > 0) clothingFitIssue = 'too_tight';
      else if (diff < 0) clothingFitIssue = 'too_loose';
    }
  }

  // 实时破绽警示灯
  const flawAlerts: { level: 'yellow' | 'red'; source: string }[] = [];
  let flawPenalty = 0;

  if (character.systems.heat >= 75) {
    flawAlerts.push({ level: 'red', source: '核心炉高温过载喷汽' });
    flawPenalty += 30;
  } else if (character.systems.heat >= 50) {
    flawAlerts.push({ level: 'yellow', source: '体表异常升温' });
    flawPenalty += 12;
  }

  if (totalWeightKg > idealWeightRangeKg[1] + 12) {
    flawAlerts.push({ level: 'red', source: `重装严重超重 (${totalWeightKg}kg)` });
    flawPenalty += 22;
  } else if (totalWeightKg > idealWeightRangeKg[1] + 4) {
    flawAlerts.push({ level: 'yellow', source: `体态偏坠手 (${totalWeightKg}kg)` });
    flawPenalty += 8;
  }

  if (centerOfGravity === 'severely_imbalanced') {
    flawAlerts.push({ level: 'yellow', source: '胸腹核心区重心明显偏沉' });
    flawPenalty += 8;
  }

  if (lubricationStatus === 'severe_dry' || lubricationStatus === 'seized') {
    flawAlerts.push({ level: 'red', source: '缺油引发明显齿轮摩擦异响' });
    flawPenalty += 20;
  }

  const computeLoadPercent =
    computeMax > 0 ? Math.round((computeUsed / computeMax) * 100) : 999;
  if (computeLoadPercent > 100) {
    flawAlerts.push({ level: 'red', source: '算力过载导致思考/微表情卡顿' });
    flawPenalty += 18;
  }

  if (clothingFitIssue !== 'fit') {
    flawAlerts.push({
      level: 'yellow',
      source: clothingFitIssue === 'too_tight' ? '衣物偏紧易崩露机械接缝' : '衣物过于松垮不合身',
    });
    flawPenalty += 6;
  }

  const structuralIntegrity =
    partCountForIntegrity > 0
      ? Math.max(0, Math.round(100 - totalWear / partCountForIntegrity))
      : 100;
  if (structuralIntegrity <= 45) {
    flawAlerts.push({ level: 'red', source: '外装破损渗出润滑油/冷却液' });
    flawPenalty += 28;
  }

  // 分项拟真度与总体拟真度（0~100）
  bionicVisual = Math.max(0, Math.min(100, bionicVisual));
  bionicTouch = Math.max(0, Math.min(100, bionicTouch));
  bionicQuiet = Math.max(0, Math.min(100, bionicQuiet));
  bionicPhysio = Math.max(0, Math.min(100, bionicPhysio));

  const overallBionic = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        bionicVisual * 0.35 + bionicQuiet * 0.25 + bionicPhysio * 0.25 + bionicTouch * 0.15
      ) - flawPenalty
    )
  );

  // 外观伪装层级硬门槛（含短板木桶校验）
  const coreG = character.parts.processing_core?.gradeIndex ?? 1;
  const hasRedFlaw = flawAlerts.some((f) => f.level === 'red');
  let disguiseLevel: DisguiseLevel = 'exposed_mechanical';

  if (
    !hasRedFlaw &&
    overallBionic >= 85 &&
    bionicTouch >= 85 &&
    bionicPhysio >= 85 &&
    bionicQuiet >= 80 &&
    centerOfGravity === 'balanced'
  ) {
    disguiseLevel = 'deep_bionic';
  } else if (
    !hasRedFlaw &&
    overallBionic >= 60 &&
    coreG >= 4 &&
    bionicVisual >= 50 &&
    bionicQuiet >= 50 &&
    bionicPhysio >= 50
  ) {
    disguiseLevel = 'daily_bionic';
  } else if (clothingCoverage >= 30 || overallBionic >= 35) {
    disguiseLevel = 'clothed_concealed';
  }

  // 机体多维评级换算（1~12）
  const intelG = clampGrade(
    coreG * 0.5 + (character.consciousness.will / 100) * 12 * 0.35 + anchors.elec * 0.15
  );
  const statAvgNormalized = ((str + agi + end + per) / 4 / 1200) * 12;
  const statsG = clampGrade(statAvgNormalized);
  const accCount = Object.values(character.accessories).flat().length + character.customSlots.length;
  const funcRaw =
    (character.systems.magicInstalled ? 2.5 : 0) +
    (overallBionic / 100) * 4 +
    Math.min(4, accCount * 0.8) +
    coreG * 0.25;
  const funcG = clampGrade(funcRaw);
  const avgGrade = (intelG + statsG + funcG) / 3;

  const isConsciousStiff =
    character.systems.pp <= 0 && character.systems.ep > Math.ceil(character.systems.epMax * 0.05);

  return {
    str: Math.max(10, str),
    agi: Math.max(10, agi),
    end: Math.max(10, end),
    per: Math.max(10, per),
    computeMax: Math.max(20, computeMax),
    computeUsed,
    computeLoadPercent,
    magicConductivity,
    totalWeightKg,
    idealWeightRangeKg,
    centerOfGravity,
    dominantFrame,
    estimatedHeightCm,
    bodyVolume,
    clothingFitIssue,
    bionicVisual,
    bionicTouch,
    bionicQuiet,
    bionicPhysio,
    overallBionic,
    disguiseLevel,
    flawAlerts,
    structuralIntegrity,
    lubricationStatus,
    isConsciousStiff,
    ratings: {
      intelligence: intelG,
      functionality: funcG,
      stats: statsG,
      publicLabel: getPublicLabel(avgGrade),
    },
    activeNegatives,
    availableCombatSkills: Array.from(skillSet),
  };
}
