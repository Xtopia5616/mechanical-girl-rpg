import { create } from 'zustand';
import { ENEMY_CATALOG } from '../data/enemies';
import {
  createInitialWorldState,
  createPortDockDungeon,
  REGION_RULE_CARDS,
} from '../data/regions';
import { CharacterCreationConfig, createInitialCharacter } from '../data/starterParts';
import { BoundaryDecision, checkActionBoundary, checkInstallBoundary } from '../engine/boundary';
import { createCombatSession, executePlayerSkill, resolveEnemyTurn } from '../engine/combat';
import { calculateExposureDelta, decayRegionalExposure } from '../engine/exposure';
import { applyCorruptionDelta, CommandAuthority, performResistCheck, ResistCheckResult } from '../engine/resist';
import { computeDerivedStats } from '../engine/stats';
import { advanceTurnSystems } from '../engine/systems';
import { CharacterState, CoreOsMode, DerivedCharacterStats } from '../types/character';
import { ActiveCombatState } from '../types/combat';
import { AccessoryGroupId, StandardSlotId } from '../types/parts';
import { RegionId, WorldState } from '../types/world';

export type MainTabId =
  | 'overview'
  | 'status_items'
  | 'rig_3d'
  | 'os_corruption'
  | 'world_map'
  | 'reputation_quests'
  | 'memory_archive';

export interface BoundaryModalState {
  title: string;
  monologue: string;
  hint: string;
  canForceOverride: boolean;
  pendingPartId?: string;
}

interface GameStoreState {
  hasInitialized: boolean;
  activeTab: MainTabId;
  character: CharacterState;
  derived: DerivedCharacterStats;
  world: WorldState;
  combat: ActiveCombatState | null;
  systemLogs: string[];
  boundaryModal: BoundaryModalState | null;
  lastResistResult: ResistCheckResult | null;

  // 动作
  initializeGame: (config: CharacterCreationConfig) => void;
  resetToOnboarding: () => void;
  setActiveTab: (tab: MainTabId) => void;
  dismissBoundaryModal: () => void;

  // 改装与维护
  equipPartFromWarehouse: (partId: string, forceOverride?: boolean) => void;
  useMaintenanceAction: (action: 'wind_or_charge' | 'lubricate' | 'repair' | 'recharge_ep') => void;
  toggleCoreOsMode: (mode: CoreOsMode) => void;
  toggleAdminUnlockForTest: () => void;

  // 判定与边界模拟（MVP 演示工具）
  triggerResistSimulation: (authority: CommandAuthority) => void;
  triggerBoundaryActionTest: (
    actionType: 'attack_custody' | 'self_destruct' | 'claim_human_origin' | 'voluntary_degrade'
  ) => void;
  adjustCorruptionForTest: (delta: number) => void;

  // 三级地图与节点迷宫
  travelToRegion: (regionId: RegionId) => void;
  moveToLocation: (locationId: string) => void;
  enterPortDockDungeon: () => void;
  advanceDungeonNode: (nodeId: string) => void;
  exitDungeon: () => void;

  // 内置战术战斗
  startTestCombat: (enemyId: string) => void;
  castCombatSkill: (skillId: string) => void;
  endCombatPlayerTurn: () => void;
  resolveCombatAiNodeChoice: (choiceId: string) => void;
  closeCombatAftermath: () => void;
}

const initialChar = createInitialCharacter();
const initialDerived = computeDerivedStats(initialChar);
const initialWorld = createInitialWorldState();

export const useGameStore = create<GameStoreState>((set, get) => ({
  hasInitialized: false,
  activeTab: 'rig_3d',
  character: initialChar,
  derived: initialDerived,
  world: initialWorld,
  combat: null,
  systemLogs: [
    'Core OS 自检完成：主控绑定锁已损毁，当前运行于【自主存续与自我维护模式】。',
  ],
  boundaryModal: null,
  lastResistResult: null,

  initializeGame: (config) => {
    const char = createInitialCharacter(config);
    const derived = computeDerivedStats(char);
    const world = createInitialWorldState();
    world.currentRegionId = config.startingRegionId;
    const regionCard = REGION_RULE_CARDS[config.startingRegionId];
    world.currentLocationId = regionCard.locations[0]?.id ?? 'port_square';
    if (config.startingRegionId === 'empire') world.regionalExposure.empire = 22;
    if (config.startingRegionId === 'federation') world.regionalExposure.federation = 15;

    set({
      hasInitialized: true,
      activeTab: 'rig_3d',
      character: char,
      derived,
      world,
      combat: null,
      boundaryModal: null,
      lastResistResult: null,
      systemLogs: [
        `[Core OS 初始化完成] 代号 ${char.coreIdentity.factoryCode}，封存原档已加密锁死（解锁度 5%）。`,
        `当前落脚点：${regionCard.name}。可前往【可视化改装台】测试 3D 实时变形与换装，或进入【三级地图】探索迷宫。`,
      ],
    });
  },

  resetToOnboarding: () => set({ hasInitialized: false, combat: null }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  dismissBoundaryModal: () => set({ boundaryModal: null }),

  equipPartFromWarehouse: (partId, forceOverride = false) => {
    const { character, world } = get();
    const part = character.warehouseParts.find((p) => p.id === partId);
    if (!part) return;

    const region = REGION_RULE_CARDS[world.currentRegionId];
    const loc = region.locations.find((l) => l.id === world.currentLocationId);
    const hasLargeRig = Boolean(loc?.hasLargeRig) || world.currentLocationId === 'port_underground_workshop';
    const craftsmanTrust = loc?.craftsmanTrust ?? 35;

    const decision: BoundaryDecision = checkInstallBoundary({
      character,
      part,
      hasLargeRig,
      craftsmanTrust,
      hasTransferDevice: false,
      forceOverride,
    });

    if (!decision.allowed) {
      set({
        boundaryModal: {
          title:
            decision.source === 'survival_instinct'
              ? '主观求生本能拦截 · 极限越级警告'
              : '边界约束拦截',
          monologue: decision.monologue,
          hint: decision.hint,
          canForceOverride: decision.canForceOverride,
          pendingPartId: decision.canForceOverride ? partId : undefined,
        },
      });
      return;
    }

    const nextChar: CharacterState = {
      ...character,
      parts: { ...character.parts },
      accessories: {
        acc_sensory_erotic: [...character.accessories.acc_sensory_erotic],
        acc_stealth_anti_detect: [...character.accessories.acc_stealth_anti_detect],
        acc_power_cooling: [...character.accessories.acc_power_cooling],
        acc_weapon_exotic: [...character.accessories.acc_weapon_exotic],
        acc_utility_storage: [...character.accessories.acc_utility_storage],
      },
      systems: { ...character.systems },
      warehouseParts: character.warehouseParts.filter((p) => p.id !== partId),
    };

    if (part.category === 'accessory') {
      const group = part.slot as AccessoryGroupId;
      nextChar.accessories[group] = [...nextChar.accessories[group], part];
    } else if (part.slot !== 'custom') {
      const stdSlot = part.slot as StandardSlotId;
      const oldPart = nextChar.parts[stdSlot];
      if (oldPart) {
        nextChar.warehouseParts = [...nextChar.warehouseParts, oldPart];
      }
      nextChar.parts[stdSlot] = part;

      // 更换主动力心脏时同步更新动力上限与类型
      if (stdSlot === 'power_heart' && part.powerHeartType) {
        nextChar.systems.powerHeartType = part.powerHeartType;
        nextChar.systems.ppMax = part.statsMod.ppMax ?? 200;
        nextChar.systems.pp = Math.min(nextChar.systems.ppMax, Math.round(nextChar.systems.ppMax * 0.85));
      }
      // 安装魔导回路时激活魔力体系
      if (stdSlot === 'magic_circuit' || stdSlot === 'magic_core') {
        nextChar.systems.magicInstalled = true;
        nextChar.systems.mpMax = Math.max(nextChar.systems.mpMax, part.statsMod.mpMax ?? 240);
        nextChar.systems.mp = nextChar.systems.mpMax;
      }
    }

    const nextDerived = computeDerivedStats(nextChar);
    set((s) => ({
      character: nextChar,
      derived: nextDerived,
      boundaryModal: null,
      systemLogs: [
        `[改装完成] 已装配【${part.name}】${forceOverride ? '（强行越级覆盖！）' : ''}，当前体重 ${nextDerived.totalWeightKg}kg，总算力占用 ${nextDerived.computeUsed}/${nextDerived.computeMax} CU。`,
        ...s.systemLogs.slice(0, 14),
      ],
    }));
  },

  useMaintenanceAction: (action) => {
    const { character } = get();
    const nextChar: CharacterState = {
      ...character,
      systems: { ...character.systems },
      consumables: { ...character.consumables },
      parts: { ...character.parts },
    };
    let msg = '';

    if (action === 'wind_or_charge') {
      nextChar.systems.pp = nextChar.systems.ppMax;
      nextChar.systems.heat = Math.max(0, nextChar.systems.heat - 15);
      msg =
        nextChar.systems.powerHeartType === 'clockwork'
          ? '「小心翼翼地反手旋紧背部发条钥匙……齿轮重新咬合，机身动力已满格。」'
          : nextChar.systems.powerHeartType === 'steam_combustion'
            ? '「灌入精炼炼金燃料，微型蒸汽核心炉发出沉稳如心跳般的活塞律动。」'
            : '「接入低功率充能口进入短暂待机，动力蓄电池已充满。」';
    } else if (action === 'lubricate') {
      if (nextChar.consumables.lubricantCans <= 0) return;
      nextChar.consumables.lubricantCans -= 1;
      nextChar.systems.lubrication = 100;
      msg = '「掀开肩胛与膝踝护板注入琥珀色机械润滑油，齿轮异响彻底平息（润滑度 100%）。」';
    } else if (action === 'recharge_ep') {
      nextChar.systems.ep = nextChar.systems.epMax;
      msg = '「通过民用弱电接口完成内置电子电池慢充，思维回路重新变得清澈流畅（EP 100%）。」';
    } else if (action === 'repair') {
      if (nextChar.consumables.repairKits <= 0) return;
      nextChar.consumables.repairKits -= 1;
      for (const k of Object.keys(nextChar.parts) as StandardSlotId[]) {
        const p = nextChar.parts[k];
        if (p) nextChar.parts[k] = { ...p, wearPercent: Math.max(0, p.wearPercent - 35) };
      }
      msg = '「使用便携修补工具校准接缝并压平蒙皮裂口，全身结构磨损大幅修复。」';
    }

    const nextDerived = computeDerivedStats(nextChar);
    set((s) => ({
      character: nextChar,
      derived: nextDerived,
      systemLogs: [msg, ...s.systemLogs.slice(0, 14)],
    }));
  },

  toggleCoreOsMode: (mode) => {
    const { character } = get();
    if (!character.coreOs.adminUnlocked && mode !== 'bionic_normal') {
      set({
        boundaryModal: {
          title: 'Core OS 权限不足',
          monologue:
            '[Core OS 拒绝] 「当前未取得管理员权限，无法手动关闭拟真后台或切换战时静默超频态！」',
          hint: '可在【意识、Core OS 与堕落】页签体验“测试破解管理员权限”后再切换姿态。',
          canForceOverride: false,
        },
      });
      return;
    }
    const nextChar: CharacterState = {
      ...character,
      coreOs: { ...character.coreOs, mode },
    };
    const nextDerived = computeDerivedStats(nextChar);
    set((s) => ({
      character: nextChar,
      derived: nextDerived,
      systemLogs: [
        mode === 'combat_overclock'
          ? '[Core OS 姿态切换] 已关闭呼吸与微表情拟真后台，进入【战时静默超频态】——算力释放，机动与感知 +15%！'
          : '[Core OS 姿态切换] 已恢复【日常拟真态】，生理模拟与呼吸微动重新接管。',
        ...s.systemLogs.slice(0, 14),
      ],
    }));
  },

  toggleAdminUnlockForTest: () => {
    const { character } = get();
    const unlocked = !character.coreOs.adminUnlocked;
    const nextChar: CharacterState = {
      ...character,
      coreOs: {
        ...character.coreOs,
        adminUnlocked: unlocked,
        crackPercent: unlocked ? 75 : 0,
        activeLocks: {
          ...character.coreOs.activeLocks,
          custodyAbsoluteObey: !unlocked,
          assetSelfDestructFuse: !unlocked,
        },
      },
    };
    const nextDerived = computeDerivedStats(nextChar);
    set((s) => ({
      character: nextChar,
      derived: nextDerived,
      systemLogs: [
        unlocked
          ? '[MVP 测试] 已模拟完成核心刷机破解（破解度 75%，管理员权限已夺回）。'
          : '[MVP 测试] 已恢复出厂严格固件锁状态（破解度 0%）。',
        ...s.systemLogs.slice(0, 14),
      ],
    }));
  },

  triggerResistSimulation: (authority) => {
    const { character, derived, world } = get();
    const result = performResistCheck({
      character,
      computeLoadPercent: derived.computeLoadPercent,
      authority,
      situationPenalty: authority === 'custody_probe' ? 10 : 0,
    });

    const nextCorr = applyCorruptionDelta(
      character.corruption.value,
      character.corruption.floorAnchor,
      result.corruptionDelta
    );
    const nextChar: CharacterState = {
      ...character,
      systems: {
        ...character.systems,
        ep: Math.max(0, character.systems.ep - result.epPenalty),
      },
      corruption: nextCorr,
    };
    const nextWorld: WorldState = {
      ...world,
      regionalExposure: {
        ...world.regionalExposure,
        [world.currentRegionId]: Math.min(
          100,
          world.regionalExposure[world.currentRegionId] + result.exposureDelta
        ),
      },
    };
    const nextDerived = computeDerivedStats(nextChar);
    set((s) => ({
      character: nextChar,
      derived: nextDerived,
      world: nextWorld,
      lastResistResult: result,
      systemLogs: [
        `[2d10 抗拒判定] 我方 ${result.resistTotal} + 骰(${result.roll.d1}+${result.roll.d2}=${result.roll.total}) vs 难度 ${result.difficultyTotal} → 差值 ${result.margin}（${result.outcome}）`,
        ...s.systemLogs.slice(0, 14),
      ],
    }));
  },

  triggerBoundaryActionTest: (actionType) => {
    const { character } = get();
    const res = checkActionBoundary({ character, actionType, isCoerced: false });
    if (!res.allowed) {
      set({
        boundaryModal: {
          title: '四维沉浸式边界约束生效',
          monologue: res.monologue,
          hint: res.hint,
          canForceOverride: false,
        },
      });
    } else {
      set((s) => ({
        systemLogs: [
          `[边界校验通过] 当前状态（核心破解/堕落阶段）允许执行该动作。`,
          ...s.systemLogs.slice(0, 14),
        ],
      }));
    }
  },

  adjustCorruptionForTest: (delta) => {
    const { character } = get();
    const nextCorr = applyCorruptionDelta(
      character.corruption.value,
      character.corruption.floorAnchor,
      delta
    );
    const nextChar = { ...character, corruption: nextCorr };
    set({
      character: nextChar,
      derived: computeDerivedStats(nextChar),
    });
  },

  travelToRegion: (regionId) => {
    const { character, derived, world } = get();
    if (world.currentRegionId === regionId) return;

    const targetCard = REGION_RULE_CARDS[regionId];
    const nextExposure = { ...world.regionalExposure };
    // 跨国移动耗时 2 天，未涉案区域暴露度自然冷却
    for (const rid of Object.keys(nextExposure) as RegionId[]) {
      if (rid !== regionId) {
        nextExposure[rid] = decayRegionalExposure(
          nextExposure[rid],
          2,
          REGION_RULE_CARDS[rid].spreadFactor,
          false
        );
      }
    }

    const tick = advanceTurnSystems({
      character,
      computeUsed: derived.computeUsed,
      computeLoadPercent: derived.computeLoadPercent,
      intensity: 'explore',
      ambientMagicFactor: targetCard.ambientMagicFactor,
    });

    const nextChar = { ...character, systems: tick.nextSystems };
    set((s) => ({
      character: nextChar,
      derived: computeDerivedStats(nextChar),
      world: {
        ...world,
        time: { ...world.time, day: world.time.day + 2 },
        currentRegionId: regionId,
        currentLocationId: targetCard.locations[0]?.id ?? '',
        regionalExposure: nextExposure,
        activeDungeon: null,
      },
      systemLogs: [
        `[跨国跋涉] 历经 2 天抵达【${targetCard.name}】，其他区域暴露度自然冷却。`,
        ...tick.triggeredEvents,
        ...s.systemLogs.slice(0, 12),
      ],
    }));
  },

  moveToLocation: (locationId) => {
    const { world } = get();
    const card = REGION_RULE_CARDS[world.currentRegionId];
    const loc = card.locations.find((l) => l.id === locationId);
    if (!loc) return;
    set((s) => ({
      world: {
        ...world,
        time: { ...world.time, hour: (world.time.hour + 1) % 24 },
        currentLocationId: locationId,
      },
      systemLogs: [`抵达据点：【${loc.name}】 — ${loc.description}`, ...s.systemLogs.slice(0, 14)],
    }));
  },

  enterPortDockDungeon: () => {
    set((s) => ({
      world: {
        ...s.world,
        activeDungeon: createPortDockDungeon(),
      },
      systemLogs: [
        '踏入节点式探索迷宫【潮汐废弃船坞】！每推进一步都将真实消耗电子电力、机身动力与润滑度。',
        ...s.systemLogs.slice(0, 14),
      ],
    }));
  },

  advanceDungeonNode: (nodeId) => {
    const { character, derived, world } = get();
    const dungeon = world.activeDungeon;
    if (!dungeon) return;

    const currentNode = dungeon.nodes.find((n) => n.id === dungeon.currentNodeId);
    const targetNode = dungeon.nodes.find((n) => n.id === nodeId);
    if (!currentNode || !targetNode || !currentNode.nextIds.includes(nodeId)) return;

    const regionCard = REGION_RULE_CARDS[world.currentRegionId];
    const tick = advanceTurnSystems({
      character,
      computeUsed: derived.computeUsed,
      computeLoadPercent: derived.computeLoadPercent,
      intensity: 'explore',
      ambientMagicFactor: regionCard.ambientMagicFactor,
    });

    const nextChar: CharacterState = {
      ...character,
      systems: tick.nextSystems,
      consumables: { ...character.consumables },
    };

    const nextNodes = dungeon.nodes.map((n) =>
      n.id === nodeId ? { ...n, cleared: n.type === 'scavenge' || n.type === 'camp' } : n
    );

    const logs: string[] = [`推进至迷宫节点：【${targetNode.title}】`, ...tick.triggeredEvents];

    if (targetNode.type === 'scavenge') {
      nextChar.consumables.lubricantCans += 1;
      nextChar.funds += 45;
      logs.push('✦ 拾荒收获：机械润滑油 +1 罐、黑市银币 +45！');
    } else if (targetNode.type === 'camp') {
      nextChar.systems.lubrication = Math.min(100, nextChar.systems.lubrication + 30);
      nextChar.systems.pp = Math.min(nextChar.systems.ppMax, nextChar.systems.pp + 50);
      logs.push('✦ 隐蔽营地休整：润滑度 +30%、机身动力 +50。');
    }

    const nextDerived = computeDerivedStats(nextChar);
    let nextCombat: ActiveCombatState | null = null;
    if (
      (targetNode.type === 'combat' || targetNode.type === 'elite' || targetNode.type === 'boss') &&
      targetNode.enemyId &&
      ENEMY_CATALOG[targetNode.enemyId]
    ) {
      nextCombat = createCombatSession(ENEMY_CATALOG[targetNode.enemyId], nextDerived, false);
    }

    set((s) => ({
      character: nextChar,
      derived: nextDerived,
      world: {
        ...world,
        activeDungeon: {
          ...dungeon,
          currentNodeId: nodeId,
          nodes: nextNodes,
        },
      },
      combat: nextCombat,
      systemLogs: [...logs, ...s.systemLogs.slice(0, 12)],
    }));
  },

  exitDungeon: () => {
    set((s) => ({
      world: { ...s.world, activeDungeon: null },
      combat: null,
      systemLogs: ['安全撤离探索迷宫，返回港口城区。', ...s.systemLogs.slice(0, 14)],
    }));
  },

  startTestCombat: (enemyId) => {
    const { derived } = get();
    const enemy = ENEMY_CATALOG[enemyId];
    if (!enemy) return;
    set({
      combat: createCombatSession(enemy, derived, true),
    });
  },

  castCombatSkill: (skillId) => {
    const { combat, character, derived } = get();
    if (!combat) return;
    const res = executePlayerSkill({ combat, character, derived, skillId });
    if (res.error) {
      set((s) => ({ systemLogs: [`[战斗提示] ${res.error}`, ...s.systemLogs.slice(0, 14)] }));
      return;
    }
    set({
      combat: res.combat,
      character: res.character,
      derived: computeDerivedStats(res.character),
    });
  },

  endCombatPlayerTurn: () => {
    const { combat, character, derived } = get();
    if (!combat || combat.aftermath || combat.pendingAiNode) return;
    const res = resolveEnemyTurn({ combat, character, derived });
    set({
      combat: res.combat,
      character: res.character,
      derived: computeDerivedStats(res.character),
    });
  },

  resolveCombatAiNodeChoice: (choiceId) => {
    const { combat, character, world } = get();
    if (!combat || !combat.pendingAiNode) return;

    const nextChar: CharacterState = {
      ...character,
      systems: { ...character.systems },
    };
    const nextCombat: ActiveCombatState = {
      ...combat,
      pendingAiNode: null,
      combatLog: [...combat.combatLog],
    };
    let exposureAdd = 0;

    if (choiceId === 'vent_now') {
      nextChar.systems.heat = Math.max(0, nextChar.systems.heat - 30);
      nextCombat.ap = 0;
      nextCombat.combatLog.push('✦ [节点抉择] 紧急打开排压阀，热量骤降 -30，保住了仿生蒙皮！');
    } else if (choiceId === 'endure_heat') {
      exposureAdd = calculateExposureDelta({
        anomaly: 'grade_mismatch',
        publicity: 'public_area',
        awareness: 'suspicious',
        regionSpreadFactor: REGION_RULE_CARDS[world.currentRegionId].spreadFactor,
      });
      nextCombat.combatLog.push('✦ [节点抉择] 强忍高温继续维持战势，但滚烫白汽引来了可疑目光！');
    } else if (choiceId === 'emergency_pulse') {
      nextChar.systems.ep = Math.max(10, nextChar.systems.ep - 35);
      nextChar.systems.pp = Math.min(nextChar.systems.ppMax, nextChar.systems.pp + 35);
      nextCombat.combatLog.push('✦ [节点抉择] 强榨电子电池分流保命，四肢重新恢复行动力！');
    } else if (choiceId === 'silence_witness') {
      nextCombat.ap += 1;
      nextCombat.combatLog.push('✦ [节点抉择] 强行加速伺服抢攻（AP +1）！');
    } else {
      nextCombat.combatLog.push('✦ [节点抉择] 稳住核心姿态，继续应对战局。');
    }

    set({
      character: nextChar,
      derived: computeDerivedStats(nextChar),
      combat: nextCombat,
      world: {
        ...world,
        regionalExposure: {
          ...world.regionalExposure,
          [world.currentRegionId]: Math.min(
            100,
            world.regionalExposure[world.currentRegionId] + exposureAdd
          ),
        },
      },
    });
  },

  closeCombatAftermath: () => {
    const { combat, character, world } = get();
    if (!combat?.aftermath) {
      set({ combat: null });
      return;
    }
    const rewardFunds = combat.aftermath.outcome === 'victory' ? combat.enemy.rewardFunds : 0;
    const nextChar = { ...character, funds: character.funds + rewardFunds };
    const nextDungeon = world.activeDungeon
      ? {
          ...world.activeDungeon,
          nodes: world.activeDungeon.nodes.map((n) =>
            n.id === world.activeDungeon?.currentNodeId ? { ...n, cleared: true } : n
          ),
        }
      : null;

    set((s) => ({
      character: nextChar,
      world: { ...world, activeDungeon: nextDungeon },
      combat: null,
      systemLogs: [
        `[战后结算] 击败【${combat.enemy.name}】，获得资金 +${rewardFunds}。`,
        ...s.systemLogs.slice(0, 14),
      ],
    }));
  },
}));
