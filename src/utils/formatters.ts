import { CorruptionStage, DisguiseLevel } from '../types/character';
import { BodyFrame, GradeIndex, PowerHeartType } from '../types/parts';

/** 将 1~12 档位格式化为轻型直观的 RPG 品质名称 */
export function formatGrade(grade: GradeIndex): string {
  const roman = ['Ⅰ', 'Ⅱ', 'Ⅲ'];
  if (grade <= 3) return `低阶 ${roman[grade - 1]}`;
  if (grade <= 6) return `中阶 ${roman[grade - 4]}`;
  if (grade <= 9) return `高阶 ${roman[grade - 7]}`;
  return `尖端 ${roman[grade - 10]}`;
}

export function formatFrame(frame: BodyFrame): string {
  if (frame === 'petite') return '娇小体型';
  if (frame === 'tall') return '高挑体型';
  return '标准体型';
}

export function formatHeartType(type: PowerHeartType): string {
  switch (type) {
    case 'clockwork':
      return '发条核心';
    case 'battery':
      return '蓄电池';
    case 'steam_combustion':
      return '蒸汽核心炉';
    case 'magic_core_furnace':
      return '魔导核心炉';
    case 'apex_silent_furnace':
      return '静默核心炉';
  }
}

export function formatDisguise(level: DisguiseLevel): string {
  switch (level) {
    case 'exposed_mechanical':
      return '机械外露';
    case 'clothed_concealed':
      return '衣物遮掩';
    case 'daily_bionic':
      return '日常拟真';
    case 'deep_bionic':
      return '深度拟真';
  }
}

export function formatCorruptionShort(stage: CorruptionStage): string {
  switch (stage) {
    case 'stage1_defiance':
      return '抗拒';
    case 'stage2_cracks':
      return '裂痕';
    case 'stage3_wavering':
      return '动摇';
    case 'stage4_indulgence':
      return '沉溺';
    case 'stage5_compliance':
      return '迎合';
    case 'stage6_bliss_doll':
      return '融洽';
  }
}
