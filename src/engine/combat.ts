import { CharacterState, DerivedCharacterStats } from '../types/character';
import {
  ActiveCombatState,
  CombatAftermathSummary,
  CombatSkill,
  EnemyDefinition,
} from '../types/combat';
import { StandardSlotId } from '../types/parts';

/** 内置战术战斗技能总库（由部件/配件动态解锁） */
export const COMBAT_SKILL_CATALOG: Record<string, CombatSkill> = {
  basic_strike: {
    id: 'basic_strike',
    name: '机械直击',
    category: 'attack',
    apCost: 1,
    epCost: 4,
    ppCost: 14,
    mpCost: 0,
    heatDelta: 3,
    lubricationCost: 2,
    powerMultiplier: 1.0,
    description: '驱动上肢伺服发动标准物理打击。',
  },
  defend_brace: {
    id: 'defend_brace',
    name: '稳态架势与散热',
    category: 'maneuver',
    apCost: 1,
    epCost: 3,
    ppCost: 6,
    mpCost: 0,
    heatDelta: -14,
    lubricationCost: 1,
    powerMultiplier: 0,
    description: '调整重心防备冲击，同时打开散热微孔快速降温。',
  },
  clockwork_lunge: {
    id: 'clockwork_lunge',
    name: '发条超频突刺',
    category: 'attack',
    apCost: 1,
    epCost: 6,
    ppCost: 26,
    mpCost: 0,
    heatDelta: 4,
    lubricationCost: 3,
    powerMultiplier: 1.45,
    description: '瞬间释放发条盒张力突进重击，高爆发但消耗大量发条动力。',
  },
  steam_blind_vent: {
    id: 'steam_blind_vent',
    name: '高压排汽蒸汽幕',
    category: 'system',
    apCost: 1,
    epCost: 6,
    ppCost: 10,
    mpCost: 0,
    heatDelta: -35,
    lubricationCost: 2,
    powerMultiplier: 0.7,
    specialTag: 'steam_blind_vent',
    description: '将核心炉积攒的高温化作滚烫白汽喷射，致盲敌方 1 回合并瞬间大幅降温！',
  },
  arcane_bolt: {
    id: 'arcane_bolt',
    name: '回路魔导脉冲',
    category: 'magic',
    apCost: 1,
    epCost: 12,
    ppCost: 4,
    mpCost: 35,
    heatDelta: 8,
    lubricationCost: 1,
    powerMultiplier: 1.75,
    description: '经全身魔导回路发射魔力冲击，硬性追加电子电力消耗并令表皮透出微光魔纹。',
  },
  power_to_magic_burst: {
    id: 'power_to_magic_burst',
    name: '超载动力转魔爆发',
    category: 'magic',
    apCost: 2,
    epCost: 22,
    ppCost: 60,
    mpCost: 0,
    heatDelta: 24,
    lubricationCost: 4,
    powerMultiplier: 2.5,
    specialTag: 'power_to_magic_burst',
    description: '强行燃烧机身动力转化为狂暴魔力轰击敌方，瞬间拉高热量与感官敏锐度。',
  },
  emergency_winding: {
    id: 'emergency_winding',
    name: '备用储能应急释放',
    category: 'system',
    apCost: 1,
    epCost: 4,
    ppCost: 0,
    mpCost: 0,
    heatDelta: 2,
    lubricationCost: 0,
    powerMultiplier: 0,
    specialTag: 'emergency_winding',
    description: '激活备用发条/应急电池盒，立即恢复 55 点机身动力脱离僵直危机。',
  },
};

export function createCombatSession(
  enemy: EnemyDefinition,
  derived: DerivedCharacterStats,
  hasWitnesses: boolean
): ActiveCombatState {
  const apMax = derived.agi >= 450 ? 3 : 2;
  return {
    enemy,
    enemyHp: enemy.hpMax,
    enemyBlindedTurns: 0,
    turn: 1,
    ap: apMax,
    apMax,
    hasWitnesses,
    skillsUsed: [],
    damagedPartsThisFight: [],
    exposedInFight: false,
    combatLog: [`遭遇【${enemy.name}】（HP ${enemy.hpMax}）！战术战斗引擎接管。`],
    pendingAiNode: null,
    aftermath: null,
  };
}

/** 玩家执行单个战斗技能（纯程序瞬间结算） */
export function executePlayerSkill(params: {
  combat: ActiveCombatState;
  character: CharacterState;
  derived: DerivedCharacterStats;
  skillId: string;
}): {
  combat: ActiveCombatState;
  character: CharacterState;
  error?: string;
} {
  const { combat, character, derived, skillId } = params;
  const skill = COMBAT_SKILL_CATALOG[skillId];
  if (!skill) return { combat, character, error: '未知技能' };
  if (combat.pendingAiNode) return { combat, character, error: '请先处理当前战中危机事件抉择' };
  if (combat.ap < skill.apCost) return { combat, character, error: '本回合行动点（AP）不足' };

  // 清醒僵直状态下仅允许使用应急储能或系统类自救
  if (derived.isConsciousStiff && skill.specialTag !== 'emergency_winding') {
    return {
      combat,
      character,
      error: '机身动力归零陷入清醒僵直！仅可激活应急储能或结束回合应对危机。',
    };
  }

  if (skill.mpCost > 0 && (!character.systems.magicInstalled || character.systems.mp < skill.mpCost)) {
    return { combat, character, error: '魔力不足或未安装魔导能源核心' };
  }

  const nextChar: CharacterState = {
    ...character,
    systems: { ...character.systems },
  };
  const nextCombat: ActiveCombatState = {
    ...combat,
    combatLog: [...combat.combatLog],
    skillsUsed: [...combat.skillsUsed, skill.name],
  };

  nextCombat.ap -= skill.apCost;
  nextChar.systems.ep = Math.max(0, nextChar.systems.ep - skill.epCost);
  nextChar.systems.pp = Math.max(0, nextChar.systems.pp - skill.ppCost);
  nextChar.systems.mp = Math.max(0, nextChar.systems.mp - skill.mpCost);
  nextChar.systems.heat = Math.max(0, Math.min(100, nextChar.systems.heat + skill.heatDelta));
  nextChar.systems.lubrication = Math.max(0, nextChar.systems.lubrication - skill.lubricationCost);

  if (skill.specialTag === 'emergency_winding') {
    nextChar.systems.pp = Math.min(nextChar.systems.ppMax, nextChar.systems.pp + 55);
    nextCombat.combatLog.push(`▶ 启动【${skill.name}】，机身动力紧急回升 +55！`);
  } else if (skill.powerMultiplier > 0) {
    const baseAtk =
      skill.category === 'magic'
        ? Math.round(derived.per * (1 + derived.magicConductivity / 100) * 0.45)
        : Math.round(derived.str * 0.42);
    const rawDamage = Math.max(
      8,
      Math.round(baseAtk * skill.powerMultiplier - combat.enemy.def * 0.35)
    );
    nextCombat.enemyHp = Math.max(0, nextCombat.enemyHp - rawDamage);
    nextCombat.combatLog.push(`▶ 施放【${skill.name}】，造成 ${rawDamage} 点伤害！`);

    if (skill.specialTag === 'steam_blind_vent') {
      nextCombat.enemyBlindedTurns = 1;
      nextCombat.combatLog.push(`  ↳ 滚烫白汽致盲了【${combat.enemy.name}】，同时核心炉降温 -35！`);
    }
  } else {
    nextCombat.combatLog.push(`▶ 执行【${skill.name}】，稳定姿态并降温。`);
  }

  // 检查是否触发战中戏剧转折节点（高温喷汽 / 动力归零僵直）
  if (nextChar.systems.heat >= 85 && !nextCombat.pendingAiNode) {
    nextCombat.pendingAiNode = {
      triggerType: 'overheat_steam_burst',
      title: '【战中节点】核心炉高温喷汽警告',
      narrativePreview:
        '胸腹内传来尖锐的汽压蜂鸣，肩胛排压阀不受控地喷出滚烫白雾，仿生皮肤泛起异常烫红……',
      choices: [
        { id: 'vent_now', label: '强行紧急泄压（热量 -30，本回合结束）', effectHint: '保住蒙皮不烧毁' },
        { id: 'endure_heat', label: '咬牙压住阀门继续强攻（+10 暴露风险）', effectHint: '保留当前节奏' },
      ],
    };
  } else if (nextChar.systems.pp === 0 && !nextCombat.pendingAiNode && nextCombat.enemyHp > 0) {
    nextCombat.pendingAiNode = {
      triggerType: 'stiff_crisis',
      title: '【战中节点】动力归零 · 清醒僵直危机',
      narrativePreview:
        '发条与传动轴发出最后一声沉闷的咔哒声彻底停摆。你的思维清晰得可怕，四肢却像灌了铅般僵硬锁死在原地……',
      choices: [
        { id: 'emergency_pulse', label: '强榨电子电池分流保命（-35 EP，恢复 35 PP）', effectHint: '代价是算力吃紧' },
        { id: 'brace_impact', label: '死守核心准备硬扛冲击', effectHint: '保留电量防休眠' },
      ],
    };
  }

  // 胜利结算，生成交由 AI 渲染的战报摘要 JSON
  if (nextCombat.enemyHp <= 0) {
    const aftermath: CombatAftermathSummary = {
      enemyName: nextCombat.enemy.name,
      outcome: 'victory',
      turnsElapsed: nextCombat.turn,
      signatureSkillsUsed: Array.from(new Set(nextCombat.skillsUsed)).slice(0, 4),
      damagedParts: Array.from(new Set(nextCombat.damagedPartsThisFight)),
      exposedMechanicalTruth: nextCombat.exposedInFight,
      exposureDelta: nextCombat.exposedInFight && nextCombat.hasWitnesses ? 16 : 0,
      finalHeat: nextChar.systems.heat,
      finalPp: nextChar.systems.pp,
    };
    nextCombat.aftermath = aftermath;
    nextCombat.pendingAiNode = null;
    nextCombat.combatLog.push(`★ 战斗胜利！已生成结构化战报摘要，可供 AI 叙事层渲染战后剧情。`);
  }

  return { combat: nextCombat, character: nextChar };
}

/** 结束玩家回合，敌方行动并结算局部部位磨损与伪装破防 */
export function resolveEnemyTurn(params: {
  combat: ActiveCombatState;
  character: CharacterState;
  derived: DerivedCharacterStats;
  rng?: () => number;
}): {
  combat: ActiveCombatState;
  character: CharacterState;
} {
  const { combat, character, derived, rng = Math.random } = params;
  const nextChar: CharacterState = {
    ...character,
    parts: { ...character.parts },
    systems: { ...character.systems },
  };
  const nextCombat: ActiveCombatState = {
    ...combat,
    combatLog: [...combat.combatLog],
    damagedPartsThisFight: [...combat.damagedPartsThisFight],
  };

  if (nextCombat.enemyBlindedTurns > 0) {
    nextCombat.enemyBlindedTurns -= 1;
    nextCombat.combatLog.push(`✦ 【${combat.enemy.name}】视线被滚烫蒸汽遮蔽，攻击落空！`);
  } else {
    const targetSlots: StandardSlotId[] = [
      'skin_torso',
      'base_arm_left',
      'base_arm_right',
      'base_leg_left',
      'skin_arm_left',
    ];
    const hitSlot = targetSlots[Math.floor(rng() * targetSlots.length)];
    const hitPart = nextChar.parts[hitSlot];
    const wearHit = Math.max(4, Math.round((combat.enemy.atk - derived.end * 0.22) * 0.14));

    if (hitPart) {
      const updatedWear = Math.min(100, hitPart.wearPercent + wearHit);
      nextChar.parts[hitSlot] = { ...hitPart, wearPercent: updatedWear };
      nextCombat.damagedPartsThisFight.push(hitPart.name);
      nextCombat.combatLog.push(
        `◀ 【${combat.enemy.name}】击中【${hitPart.name}】，局部磨损 +${wearHit}%（当前 ${updatedWear}%）！`
      );

      // 若正在伪装人类且受击部位破损超过 65%，触发“破皮渗油暴露机械真身”节点
      if (
        updatedWear >= 65 &&
        (derived.disguiseLevel === 'daily_bionic' || derived.disguiseLevel === 'deep_bionic') &&
        !nextCombat.exposedInFight
      ) {
        nextCombat.exposedInFight = true;
        nextCombat.pendingAiNode = {
          triggerType: 'bionic_tear_exposed',
          title: '【战中节点】仿生蒙皮撕裂 · 机械构造暴露',
          narrativePreview:
            `【${hitPart.name}】在重击下裂开一道口子，渗出的不是鲜血而是泛着微光的琥珀色润滑油，暗金齿轮在裂口下赫然外露！`,
          choices: [
            { id: 'silence_witness', label: '加速速战速决（AP +1，避免消息外泄）', effectHint: '高风险抢攻' },
            { id: 'cover_and_retreat', label: '捂住裂口寻找掩体脱战', effectHint: '降低暴露扩散' },
          ],
        };
      }
    }
  }

  // 自然冷却一小步，刷新新回合 AP
  const coolingRate = nextChar.parts.cooling_system?.statsMod.coolingPerTurn ?? 6;
  nextChar.systems.heat = Math.max(0, nextChar.systems.heat - coolingRate);
  nextCombat.turn += 1;
  nextCombat.ap = nextCombat.apMax;

  return { combat: nextCombat, character: nextChar };
}
