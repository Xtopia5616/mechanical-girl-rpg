import { GradeIndex } from './parts';

export type RegionId =
  | 'port_nation'
  | 'empire'
  | 'federation'
  | 'dwarf_mountains'
  | 'elf_forest'
  | 'orc_wasteland';

export interface RegionRuleCard {
  id: RegionId;
  name: string;
  faction: 'human_south' | 'nonhuman_north';
  summary: string;
  /** 消息流通度系数 F_spread */
  spreadFactor: number;
  /** 环境魔力浓度系数（影响自然回魔） */
  ambientMagicFactor: number;
  /** 当地保管所控制力 0~100 */
  custodyPresence: number;
  /** 区域特化规则标签（注入 AI 与事件判定） */
  ruleTags: string[];
  /** 城市据点列表 */
  locations: {
    id: string;
    name: string;
    type: 'custody' | 'hub' | 'workshop' | 'safehouse' | 'market' | 'dungeon_entrance';
    description: string;
    hasLargeRig?: boolean;
    craftsmanTrust?: number;
  }[];
}

export type DungeonNodeType =
  | 'start'
  | 'combat'
  | 'elite'
  | 'scavenge'
  | 'camp'
  | 'event'
  | 'boss';

export interface DungeonNode {
  id: string;
  title: string;
  type: DungeonNodeType;
  depth: number;
  nextIds: string[];
  enemyId?: string;
  cleared: boolean;
  description: string;
}

export interface DungeonMap {
  id: string;
  regionId: RegionId;
  name: string;
  recommendedGrade: GradeIndex;
  description: string;
  nodes: DungeonNode[];
  currentNodeId: string;
}

export interface WorldState {
  time: { year: number; month: number; day: number; hour: number };
  currentRegionId: RegionId;
  currentLocationId: string;
  /** 各区域独立暴露度 0~100 */
  regionalExposure: Record<RegionId, number>;
  /** 当前正在探索的节点式迷宫（若在城内则为 null） */
  activeDungeon: DungeonMap | null;
  /** 近期世界演化事件 */
  worldEvents: string[];
}
