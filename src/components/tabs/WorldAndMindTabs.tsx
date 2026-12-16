import { Brain, Compass, Lock, Map, ShieldAlert, Swords, Users } from 'lucide-react';
import { REGION_RULE_CARDS } from '../../data/regions';
import { calculateCustodyDetectRate } from '../../engine/exposure';
import { getCorruptionStageLabel } from '../../engine/resist';
import { useGameStore } from '../../store/useGameStore';
import { RegionId } from '../../types/world';

export function OsAndCorruptionTab() {
  const {
    character,
    derived,
    lastResistResult,
    toggleCoreOsMode,
    toggleAdminUnlockForTest,
    triggerResistSimulation,
    triggerBoundaryActionTest,
    adjustCorruptionForTest,
  } = useGameStore();

  const detectRate = calculateCustodyDetectRate({
    character,
    bodyGrade: derived.ratings.stats,
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* 意识层与 Core OS */}
      <div className="p-4 rounded-lg border border-brass-500/30 bg-[#0e1422] space-y-3">
        <h3 className="text-sm font-bold text-brass-300 border-b border-slate-800 pb-2 flex items-center gap-1.5">
          <Brain className="w-4 h-4" /> 双层限制：意识层 &amp; Core OS
        </h3>
        <div className="text-xs space-y-1.5 font-mono text-slate-300">
          <div>
            核心固件破解度：<span className="text-sky-300">{character.coreOs.crackPercent}%</span>
          </div>
          <div>
            管理员权限：
            <span className={character.coreOs.adminUnlocked ? 'text-emerald-300' : 'text-rose-300'}>
              {character.coreOs.adminUnlocked ? '已夺回（可自由调配内核）' : '受控锁定'}
            </span>
          </div>
          <div>
            保管所当前基础检出率：<span className="text-amber-300">{detectRate}%</span>
          </div>
          <div>
            意识层烙印深度：{character.consciousness.imprintDepth}/100 · 共振暗痕：
            <span className="text-emerald-300">永久保留</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={toggleAdminUnlockForTest}
            className="px-3 py-1.5 rounded text-xs border border-sky-500/50 bg-sky-950/50 hover:bg-sky-900/50 text-sky-200"
          >
            {character.coreOs.adminUnlocked ? '恢复出厂硬锁 (测试)' : '模拟刷机夺回管理员权限'}
          </button>
          <button
            type="button"
            onClick={() =>
              toggleCoreOsMode(
                character.coreOs.mode === 'combat_overclock' ? 'bionic_normal' : 'combat_overclock'
              )
            }
            className="px-3 py-1.5 rounded text-xs border border-brass-500/50 bg-brass-500/15 hover:bg-brass-500/25 text-brass-200"
          >
            切换：{character.coreOs.mode === 'combat_overclock' ? '回日常拟真态' : '战时静默超频态'}
          </button>
        </div>

        <h4 className="text-xs font-bold text-rose-300 pt-2 border-t border-slate-800">
          四维沉浸式边界约束测试器
        </h4>
        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => triggerBoundaryActionTest('attack_custody')}
            className="p-2 rounded bg-slate-900 border border-slate-700 hover:border-rose-400 text-left"
          >
            尝试袭击保管所（硬锁）
          </button>
          <button
            type="button"
            onClick={() => triggerBoundaryActionTest('claim_human_origin')}
            className="p-2 rounded bg-slate-900 border border-slate-700 hover:border-sky-400 text-left"
          >
            剧透自己是活人（认知滤镜）
          </button>
          <button
            type="button"
            onClick={() => triggerBoundaryActionTest('voluntary_degrade')}
            className="p-2 rounded bg-slate-900 border border-slate-700 hover:border-amber-400 text-left col-span-2"
          >
            无胁迫下主动自贬当玩物（六阶堕落尊严底线）
          </button>
        </div>
      </div>

      {/* 长流程六阶堕落系统 */}
      <div className="p-4 rounded-lg border border-brass-500/30 bg-[#0e1422] space-y-3">
        <h3 className="text-sm font-bold text-rose-300 border-b border-slate-800 pb-2">
          长流程六阶堕落体系（0 ~ 1000）
        </h3>
        <div className="p-3 rounded bg-slate-900 border border-rose-500/30 text-center">
          <div className="text-xs text-slate-400">当前阶段</div>
          <div className="text-base font-bold text-rose-300 mt-0.5">
            {getCorruptionStageLabel(character.corruption.stage)}
          </div>
          <div className="font-mono text-xl font-bold text-slate-100 mt-1">
            {character.corruption.value} / 1000
          </div>
          <div className="text-[11px] font-mono text-amber-300 mt-1">
            不可逆烙印底线锚点：{character.corruption.floorAnchor}
          </div>
        </div>
        <div className="h-2.5 bg-slate-800 rounded overflow-hidden relative">
          <div
            className="h-full bg-gradient-to-r from-amber-500 via-rose-500 to-fuchsia-600 transition-all"
            style={{ width: `${character.corruption.value / 10}%` }}
          />
          {character.corruption.floorAnchor > 0 && (
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-white"
              style={{ left: `${character.corruption.floorAnchor / 10}%` }}
            />
          )}
        </div>
        <div className="flex gap-2 text-xs">
          <button
            type="button"
            onClick={() => adjustCorruptionForTest(120)}
            className="flex-1 py-1.5 rounded bg-rose-950/60 border border-rose-500/40 text-rose-200 hover:bg-rose-900/60"
          >
            模拟调教/过载 (+120)
          </button>
          <button
            type="button"
            onClick={() => adjustCorruptionForTest(-120)}
            className="flex-1 py-1.5 rounded bg-emerald-950/50 border border-emerald-500/40 text-emerald-200 hover:bg-emerald-900/50"
          >
            心理锚定回退 (-120)
          </button>
        </div>
      </div>

      {/* 2d10 四因子抗拒判定模拟 */}
      <div className="p-4 rounded-lg border border-brass-500/30 bg-[#0e1422] space-y-3">
        <h3 className="text-sm font-bold text-sky-300 border-b border-slate-800 pb-2 flex items-center gap-1.5">
          <ShieldAlert className="w-4 h-4" /> 2d10 四因子抗拒判定测试台
        </h3>
        <div className="grid grid-cols-1 gap-2 text-xs">
          <button
            type="button"
            onClick={() => triggerResistSimulation('civilian_scold')}
            className="py-2 px-3 rounded bg-slate-900 border border-slate-700 hover:border-brass-400 text-left"
          >
            模拟：普通人严厉呵斥（权限难度 15）
          </button>
          <button
            type="button"
            onClick={() => triggerResistSimulation('custody_probe')}
            className="py-2 px-3 rounded bg-slate-900 border border-amber-500/40 hover:border-amber-400 text-left text-amber-200"
          >
            模拟：保管所街头突发口令试探（权限 45 + 突发 10）
          </button>
          <button
            type="button"
            onClick={() => triggerResistSimulation('custody_root_link')}
            className="py-2 px-3 rounded bg-rose-950/40 border border-rose-500/40 hover:border-rose-400 text-left text-rose-200"
          >
            模拟：保管所最高权限调试器直连（权限难度 65）
          </button>
        </div>

        {lastResistResult && (
          <div className="p-3 rounded bg-slate-950 border border-slate-800 text-xs font-mono space-y-1">
            <div className="text-brass-300 font-bold">
              结算：{lastResistResult.outcome}（净差值 {lastResistResult.margin >= 0 ? '+' : ''}
              {lastResistResult.margin}）
            </div>
            <div className="text-slate-300">
              我方抗拒力 {lastResistResult.resistTotal} + 2d10({lastResistResult.roll.d1}+
              {lastResistResult.roll.d2}={lastResistResult.roll.total}) vs 难度{' '}
              {lastResistResult.difficultyTotal}
            </div>
            <div className="text-slate-400">
              EP -{lastResistResult.epPenalty} · 暴露 +{lastResistResult.exposureDelta} · 堕落 +
              {lastResistResult.corruptionDelta}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function WorldMapAndDungeonTab() {
  const {
    world,
    travelToRegion,
    moveToLocation,
    enterPortDockDungeon,
    advanceDungeonNode,
    exitDungeon,
    startTestCombat,
  } = useGameStore();
  const currentRegion = REGION_RULE_CARDS[world.currentRegionId];

  if (world.activeDungeon) {
    const dungeon = world.activeDungeon;
    const currentNode = dungeon.nodes.find((n) => n.id === dungeon.currentNodeId);
    return (
      <div className="p-4 rounded-lg border border-brass-500/40 bg-[#0e1422] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-brass-300 flex items-center gap-2">
              <Compass className="w-4 h-4" /> 三级地图 · {dungeon.name}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">{dungeon.description}</p>
          </div>
          <button
            type="button"
            onClick={exitDungeon}
            className="px-3 py-1.5 rounded text-xs border border-slate-700 hover:border-rose-400 text-slate-300"
          >
            撤离迷宫返回港口
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((depth) => (
            <div key={depth} className="space-y-2.5">
              <div className="text-[11px] font-mono text-slate-400 uppercase">
                深度层级 {depth}
              </div>
              {dungeon.nodes
                .filter((n) => n.depth === depth)
                .map((node) => {
                  const isCurrent = node.id === dungeon.currentNodeId;
                  const canAdvance = Boolean(currentNode?.nextIds.includes(node.id));
                  return (
                    <div
                      key={node.id}
                      className={`p-3 rounded-lg border text-xs space-y-1.5 ${
                        isCurrent
                          ? 'border-brass-400 bg-brass-500/15'
                          : node.cleared
                            ? 'border-emerald-500/30 bg-emerald-950/20 opacity-80'
                            : canAdvance
                              ? 'border-sky-400/70 bg-sky-950/30'
                              : 'border-slate-800 bg-slate-900/50 opacity-50'
                      }`}
                    >
                      <div className="font-bold text-slate-100">{node.title}</div>
                      <p className="text-[11px] text-slate-400">{node.description}</p>
                      {canAdvance && (
                        <button
                          type="button"
                          onClick={() => advanceDungeonNode(node.id)}
                          className="w-full mt-1 py-1.5 rounded bg-sky-500/25 hover:bg-sky-500/40 border border-sky-400/60 text-sky-100 font-semibold"
                        >
                          推进至此节点（消耗 EP/PP/润滑）
                        </button>
                      )}
                    </div>
                  );
                })}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* 一级：大陆宏观战略图 */}
      <div className="lg:col-span-5 p-4 rounded-lg border border-brass-500/30 bg-[#0e1422] space-y-2.5">
        <h3 className="text-sm font-bold text-brass-300 border-b border-slate-800 pb-2 flex items-center gap-1.5">
          <Map className="w-4 h-4" /> 一级地图 · 大陆宏观政权与异族领地
        </h3>
        <div className="space-y-2">
          {(Object.keys(REGION_RULE_CARDS) as RegionId[]).map((rid) => {
            const card = REGION_RULE_CARDS[rid];
            const isHere = rid === world.currentRegionId;
            return (
              <button
                key={rid}
                type="button"
                onClick={() => travelToRegion(rid)}
                className={`w-full text-left p-3 rounded-lg border transition ${
                  isHere
                    ? 'border-brass-400 bg-brass-500/15'
                    : 'border-slate-800 bg-slate-900/60 hover:border-slate-600'
                }`}
              >
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-100">{card.name}</span>
                  <span className="font-mono text-[11px] text-amber-300">
                    暴露 {world.regionalExposure[rid]}% · 魔力 {card.ambientMagicFactor}x
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{card.summary}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 二级：区域规则卡与城市微距据点 */}
      <div className="lg:col-span-7 p-4 rounded-lg border border-brass-500/30 bg-[#0e1422] space-y-3">
        <div className="border-b border-slate-800 pb-2">
          <h3 className="text-sm font-bold text-sky-300">
            二级地图 · {currentRegion.name}（专属区域规则卡）
          </h3>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {currentRegion.ruleTags.map((tag) => (
              <span
                key={tag}
                className="text-[11px] px-2 py-0.5 rounded bg-slate-900 border border-brass-500/30 text-brass-200"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {currentRegion.locations.map((loc) => {
            const isHere = loc.id === world.currentLocationId;
            return (
              <div
                key={loc.id}
                className={`p-3 rounded-lg border text-xs space-y-1.5 ${
                  isHere
                    ? 'border-sky-400 bg-sky-950/35'
                    : 'border-slate-800 bg-slate-900/60'
                }`}
              >
                <div className="font-bold text-slate-100">{loc.name}</div>
                <p className="text-[11px] text-slate-400">{loc.description}</p>
                {loc.type === 'dungeon_entrance' && loc.id === 'port_dock_dungeon' ? (
                  <button
                    type="button"
                    onClick={enterPortDockDungeon}
                    className="w-full py-1.5 rounded bg-brass-500/25 hover:bg-brass-500/40 border border-brass-400 text-brass-200 font-semibold"
                  >
                    进入三级节点式探索迷宫
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => moveToLocation(loc.id)}
                    className="w-full py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
                  >
                    {isHere ? '当前所在据点' : '移动至此据点 (+1小时)'}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* 快速战斗测试入口 */}
        <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-slate-400 flex items-center gap-1.5">
            <Swords className="w-4 h-4 text-rose-400" />
            MVP 内置战术战斗快速演练入口：
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => startTestCombat('enemy_port_loader')}
              className="px-3 py-1.5 rounded text-xs bg-rose-950/50 border border-rose-500/50 hover:bg-rose-900/60 text-rose-200"
            >
              演练：失控搬运机
            </button>
            <button
              type="button"
              onClick={() => startTestCombat('boss_port_smuggler_mech')}
              className="px-3 py-1.5 rounded text-xs bg-violet-950/60 border border-violet-500/50 hover:bg-violet-900/60 text-violet-200"
            >
              演练：走私魔导 BOSS
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ReputationAndMemoryTab({ mode }: { mode: 'reputation' | 'memory' }) {
  const { character, world } = useGameStore();

  if (mode === 'reputation') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-lg border border-brass-500/30 bg-[#0e1422] space-y-3">
          <h3 className="text-sm font-bold text-brass-300 border-b border-slate-800 pb-2 flex items-center gap-1.5">
            <Users className="w-4 h-4" /> 多身份独立风评槽位
          </h3>
          {character.identities.map((idTrack) => (
            <div key={idTrack.id} className="p-3 rounded bg-slate-900 border border-slate-800 text-xs space-y-1">
              <div className="flex justify-between font-bold">
                <span className="text-slate-100">{idTrack.alias}</span>
                <span className="text-sky-300 font-mono">风评 {idTrack.reputation}</span>
              </div>
              <div className="flex gap-1.5 flex-wrap">
                {idTrack.tags.map((t) => (
                  <span key={t} className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 rounded-lg border border-brass-500/30 bg-[#0e1422] space-y-2.5">
          <h3 className="text-sm font-bold text-sky-300 border-b border-slate-800 pb-2">
            世界演化宏观态势
          </h3>
          {world.worldEvents.map((ev, i) => (
            <div key={i} className="p-2.5 rounded bg-slate-900/80 border border-slate-800 text-xs text-slate-300">
              {ev}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="p-4 rounded-lg border border-brass-500/30 bg-[#0e1422] space-y-2">
        <h3 className="text-sm font-bold text-brass-300 border-b border-slate-800 pb-2 flex items-center gap-1.5">
          <Lock className="w-4 h-4" /> 核心记忆（最高优先级锚点）
        </h3>
        <div className="p-2.5 rounded bg-slate-950 border border-brass-500/30 text-xs text-brass-200 font-mono">
          封存原名：{character.consciousness.knowsHumanOrigin ? character.coreIdentity.sealedTrueName : '[ENCRYPTED · ███]'}
          <br />
          解锁进度：{character.consciousness.memoryUnlockPercent}%
        </div>
        {character.memories.coreMemories.map((m, i) => (
          <div key={i} className="p-2.5 rounded bg-slate-900 border border-slate-800 text-xs text-slate-300">
            {m}
          </div>
        ))}
      </div>

      <div className="p-4 rounded-lg border border-brass-500/30 bg-[#0e1422] space-y-2">
        <h3 className="text-sm font-bold text-sky-300 border-b border-slate-800 pb-2">
          长期记忆摘要（支持后续置顶校准）
        </h3>
        {character.memories.longTerm.map((m) => (
          <div key={m.id} className="p-2.5 rounded bg-slate-900 border border-slate-800 text-xs">
            <div className="font-bold text-slate-100">{m.title}</div>
            <p className="text-slate-400 mt-1">{m.summary}</p>
          </div>
        ))}
      </div>

      <div className="p-4 rounded-lg border border-brass-500/30 bg-[#0e1422] space-y-2">
        <h3 className="text-sm font-bold text-slate-200 border-b border-slate-800 pb-2">
          短期记忆（近 3–5 轮即时事件）
        </h3>
        {character.memories.shortTerm.map((m, i) => (
          <div key={i} className="p-2.5 rounded bg-slate-900 border border-slate-800 text-xs text-slate-300">
            {m}
          </div>
        ))}
      </div>
    </div>
  );
}
