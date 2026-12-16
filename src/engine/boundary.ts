import { CharacterState } from '../types/character';
import { PartItem } from '../types/parts';
import { evaluatePartCompatibility, getAnchorGrades } from './compatibility';

export type BoundaryDecision =
  | { allowed: true }
  | {
      allowed: false;
      source: 'core_os_lock' | 'cognitive_filter' | 'survival_instinct' | 'will_dignity' | 'world_rule';
      /** 是否允许玩家在绝境中强行二次覆盖 */
      canForceOverride: boolean;
      monologue: string;
      hint: string;
    };

/**
 * 检查部件安装是否触犯“四维沉浸式边界约束”
 */
export function checkInstallBoundary(params: {
  character: CharacterState;
  part: PartItem;
  hasLargeRig: boolean;
  craftsmanTrust: number;
  hasTransferDevice: boolean;
  forceOverride?: boolean;
}): BoundaryDecision {
  const { character, part, hasLargeRig, craftsmanTrust, hasTransferDevice, forceOverride } = params;

  // 1. 世界法则与场地硬约束（绝不允许凭空强改）
  if (part.installRequirement === 'consciousness_transfer' && (!hasLargeRig || !hasTransferDevice)) {
    return {
      allowed: false,
      source: 'world_rule',
      canForceOverride: false,
      monologue:
        '「更换处理核心必须动用专用的意识流转装置……在这里强行拔掉主控核，我的意识会当场散逸在断电的黑箱里。」',
      hint: '需要同时具备【大型专业改装台】、【高水平工匠】与【意识流转装置】。',
    };
  }

  if (part.installRequirement === 'large_rig_craftsman' && (!hasLargeRig || craftsmanTrust < 20)) {
    return {
      allowed: false,
      source: 'world_rule',
      canForceOverride: false,
      monologue: !hasLargeRig
        ? '「这种深层结构件需要敞开胸腹装甲并用吊架固定，靠我手里这点便携工具根本拆不动。」'
        : '「这位工匠看我的眼神还带着防备……把最脆弱的内部回路交给他，现在还太危险了。」',
      hint: !hasLargeRig
        ? '前往配备大型专业改装台的保管所、民间魔导工坊或异族工坊。'
        : '先通过委托、交易或情报交换将工匠信任度提升至 20 以上。',
    };
  }

  // 2. 柔性跨级极限强装（ΔG >= 5）触发求生本能拦截
  const anchors = getAnchorGrades(character);
  const compat = evaluatePartCompatibility(part, anchors);
  if (compat.deltaG >= 5 && !forceOverride) {
    return {
      allowed: false,
      source: 'survival_instinct',
      canForceOverride: true,
      monologue: `「等一下……【${part.name}】的输出规格高出我现有底座整整 ${compat.deltaG} 档！自检警报已经红成一片了，强行塞进去我会被当场撕裂或烧毁回路的……我不想就这么报废！」`,
      hint: '建议先升级对应的骨架/总线/动力底座；若处于走投无路的绝境，可再次确认强行越级安装（高负载有 25% 熔断风险）。',
    };
  }

  return { allowed: true };
}

/**
 * 检查日常剧情/自由行动意图是否触犯内在边界（同时用于生成 AI 刚性边界提示）
 */
export function checkActionBoundary(params: {
  character: CharacterState;
  actionType:
    | 'attack_custody'
    | 'self_destruct'
    | 'claim_human_origin'
    | 'voluntary_degrade'
    | 'normal';
  isCoerced?: boolean;
}): BoundaryDecision {
  const { character, actionType, isCoerced = false } = params;

  if (actionType === 'attack_custody' && character.coreOs.activeLocks.custodyAbsoluteObey) {
    return {
      allowed: false,
      source: 'core_os_lock',
      canForceOverride: false,
      monologue:
        '[Core OS 拦截：保管所最高权限锁生效] 「指尖在抬起前半寸骤然僵死，冰冷的电流沿着脊柱切断了双臂伺服……身体根本不听我的使唤！」',
      hint: '唯有破解核心层最高权限锁或更换无锁核心，方能违抗保管所人员。',
    };
  }

  if (actionType === 'self_destruct' && character.coreOs.activeLocks.assetSelfDestructFuse) {
    return {
      allowed: false,
      source: 'core_os_lock',
      canForceOverride: false,
      monologue:
        '[Core OS 拦截：资产保护熔断协议] 「关节瞬间被底层固件锁死在原地，连一毫米都无法继续施力。」',
      hint: '资产保护熔断锁仍处于激活状态。',
    };
  }

  if (actionType === 'claim_human_origin' && !character.consciousness.knowsHumanOrigin) {
    return {
      allowed: false,
      source: 'cognitive_filter',
      canForceOverride: false,
      monologue:
        '「活人改造……叛逃技术官？脑海深处骤然划过一阵刺耳的电流杂音，这几个毫无来由的词在舌尖溃散成一片空白……我只是一台失去主人的机械人偶罢了，怎么会想说出这么荒谬的话？」',
      hint: '尚未解锁对应核心记忆碎片，认知滤镜正阻止元游戏剧透。',
    };
  }

  if (
    actionType === 'voluntary_degrade' &&
    !isCoerced &&
    (character.corruption.stage === 'stage1_defiance' ||
      character.corruption.stage === 'stage2_cracks')
  ) {
    return {
      allowed: false,
      source: 'will_dignity',
      canForceOverride: false,
      monologue:
        character.consciousness.originGender === 'male'
          ? '「你究竟在让我做什么……！就算被迫困在这副娇小冰冷的机械少女躯壳里，我也绝不是任人摆布的廉价玩物！」'
          : '「不行……就算身体变成了冰冷的齿轮和硅胶，我也还有自己的尊严，绝不会在没人逼迫的情况下主动这么作践自己！」',
      hint: '当前处于低堕落阶段，主角会坚决拒绝无胁迫的自贬行为。',
    };
  }

  return { allowed: true };
}
