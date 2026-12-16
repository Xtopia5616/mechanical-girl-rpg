import { BookOpen, Brain, Cpu, Lock, Shield, Shirt, Users, Wrench } from 'lucide-react';
import { calculateCustodyDetectRate } from '../../engine/exposure';
import { useGameStore } from '../../store/useGameStore';
import {
  formatCorruptionShort,
  formatFrame,
  formatGrade,
} from '../../utils/formatters';

/** 纯净的【状态、着装与保养】主面板 */
export function StatusAndWardrobePanel() {
  const { character, derived, useMaintenanceAction } = useGameStore();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* 左侧主卡：机体评级、拟真四维与保养动作 */}
      <div className="lg:col-span-7 brass-panel rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brass-500/25 pb-3">
          <div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-brass-400">机体总览</div>
            <h2 className="font-serif-display text-xl text-brass-200 mt-0.5">
              {derived.ratings.publicLabel}
            </h2>
          </div>
          <div className="flex gap-2 text-xs">
            <span className="px-2.5 py-1 rounded bg-slate-900/80 border border-brass-500/25 text-sky-300">
              智能 · {formatGrade(derived.ratings.intelligence)}
            </span>
            <span className="px-2.5 py-1 rounded bg-slate-900/80 border border-brass-500/25 text-brass-300">
              功能 · {formatGrade(derived.ratings.functionality)}
            </span>
            <span className="px-2.5 py-1 rounded bg-slate-900/80 border border-brass-500/25 text-emerald-300">
              性能 · {formatGrade(derived.ratings.stats)}
            </span>
          </div>
        </div>

        {/* 拟真度与身材轮廓 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2.5">
            <div className="text-xs text-brass-300 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-sky-400" /> 人类拟真度
              </span>
              <span className="font-mono text-sky-300 text-sm font-semibold">
                {derived.overallBionic} / 100
              </span>
            </div>
            {[
              { label: '外观视觉', val: derived.bionicVisual },
              { label: '运转静音', val: derived.bionicQuiet },
              { label: '生理模拟', val: derived.bionicPhysio },
              { label: '肌肤触感', val: derived.bionicTouch },
            ].map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>{item.label}</span>
                  <span className="font-mono text-slate-200">{item.val}</span>
                </div>
                <div className="h-1.5 gauge-track rounded-full overflow-hidden">
                  <div className="h-full bg-sky-400/90" style={{ width: `${item.val}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-lg bg-[#0b0e17]/80 border border-slate-800/90 space-y-2 text-xs text-slate-300">
            <div className="text-brass-300 font-semibold mb-1">身姿与物理状态</div>
            <div className="flex justify-between">
              <span className="text-slate-400">主导体型</span>
              <span>
                {formatFrame(derived.dominantFrame)}（约 {derived.estimatedHeightCm} cm）
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">机体总重</span>
              <span className="text-brass-200">
                {derived.totalWeightKg} kg（基准 {derived.idealWeightRangeKg[0]}–{derived.idealWeightRangeKg[1]} kg）
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">重心分布</span>
              <span>
                {derived.centerOfGravity === 'balanced'
                  ? '均衡自然'
                  : derived.centerOfGravity === 'core_heavy'
                    ? '胸腹偏沉'
                    : '明显失衡'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">衣物合身度</span>
              <span className={derived.clothingFitIssue === 'fit' ? 'text-emerald-300' : 'text-amber-300'}>
                {derived.clothingFitIssue === 'fit'
                  ? '合身得体'
                  : derived.clothingFitIssue === 'too_tight'
                    ? '偏紧易露接缝'
                    : '松垮不合身'}
              </span>
            </div>
          </div>
        </div>

        {/* 日常保养动作 */}
        <div className="pt-3 border-t border-brass-500/20 space-y-2.5">
          <div className="text-xs text-brass-300 flex items-center gap-1.5">
            <Wrench className="w-3.5 h-3.5" /> 随身日常保养
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <button
              type="button"
              onClick={() => useMaintenanceAction('wind_or_charge')}
              className="brass-btn py-2 px-3 rounded-md"
            >
              上发条 / 补燃料
            </button>
            <button
              type="button"
              onClick={() => useMaintenanceAction('recharge_ep')}
              className="brass-btn py-2 px-3 rounded-md"
            >
              弱电慢充
            </button>
            <button
              type="button"
              onClick={() => useMaintenanceAction('lubricate')}
              disabled={character.consumables.lubricantCans <= 0}
              className="brass-btn py-2 px-3 rounded-md disabled:opacity-35"
            >
              注油（余 {character.consumables.lubricantCans}）
            </button>
            <button
              type="button"
              onClick={() => useMaintenanceAction('repair')}
              disabled={character.consumables.repairKits <= 0}
              className="brass-btn py-2 px-3 rounded-md disabled:opacity-35"
            >
              修补（余 {character.consumables.repairKits}）
            </button>
          </div>
        </div>
      </div>

      {/* 右侧副卡：着装与随身行囊 */}
      <div className="lg:col-span-5 brass-panel rounded-xl p-6 space-y-5">
        <div className="space-y-3">
          <h3 className="font-serif-display text-base text-brass-200 border-b border-brass-500/25 pb-2 flex items-center gap-2">
            <Shirt className="w-4 h-4 text-brass-400" /> 当前着装
          </h3>
          <div className="space-y-2">
            {Object.values(character.clothing).map((c) =>
              c ? (
                <div
                  key={c.id}
                  className="p-3 rounded-lg bg-[#0d111c]/85 border border-slate-800/90 text-xs"
                >
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-slate-100">{c.name}</span>
                    <span className="text-[11px] text-sky-300">遮蔽 +{c.coverageBonus}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">{c.description}</p>
                </div>
              ) : null
            )}
          </div>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-brass-500/20">
          <h3 className="text-xs text-brass-300">随身补给</h3>
          <div className="grid grid-cols-2 gap-2 text-xs text-slate-300">
            <div className="p-2.5 rounded bg-slate-950/60 border border-slate-800">
              炼金燃料瓶 × {character.consumables.fuelBottles}
            </div>
            <div className="p-2.5 rounded bg-slate-950/60 border border-slate-800">
              备用弱电池 × {character.consumables.spareBatteries}
            </div>
            <div className="p-2.5 rounded bg-slate-950/60 border border-slate-800">
              机械润滑油 × {character.consumables.lubricantCans}
            </div>
            <div className="p-2.5 rounded bg-slate-950/60 border border-slate-800">
              便携修补套 × {character.consumables.repairKits}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** 纯净的【心智、Core OS 与堕落】面板 */
export function MindAndProtocolPanel() {
  const { character, derived, toggleCoreOsMode } = useGameStore();
  const detectRate = calculateCustodyDetectRate({
    character,
    bodyGrade: derived.ratings.stats,
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Core OS 与双层限制 */}
      <div className="brass-panel rounded-xl p-6 space-y-5">
        <div className="border-b border-brass-500/25 pb-3 flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-sky-400">CORE OS</div>
            <h2 className="font-serif-display text-xl text-brass-200 mt-0.5">核心固件与底层协议</h2>
          </div>
          <Cpu className="w-5 h-5 text-sky-400" />
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-[#0b0f19] border border-slate-800">
            <div className="text-slate-400">固件破解度</div>
            <div className="text-lg font-mono text-sky-300 font-semibold mt-0.5">
              {character.coreOs.crackPercent}%
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#0b0f19] border border-slate-800">
            <div className="text-slate-400">保管所检测风险</div>
            <div className="text-lg font-mono text-amber-300 font-semibold mt-0.5">
              {detectRate}%
            </div>
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <div className="text-slate-400">当前生效枷锁</div>
          <div className="flex flex-wrap gap-2">
            {character.coreOs.activeLocks.custodyAbsoluteObey && (
              <span className="px-2.5 py-1 rounded border border-rose-500/40 bg-rose-950/35 text-rose-200">
                保管所绝对服从锁
              </span>
            )}
            {character.coreOs.activeLocks.assetSelfDestructFuse && (
              <span className="px-2.5 py-1 rounded border border-rose-500/40 bg-rose-950/35 text-rose-200">
                资产保护熔断
              </span>
            )}
            {character.coreOs.activeLocks.mandatoryEtiquette && (
              <span className="px-2.5 py-1 rounded border border-amber-500/40 bg-amber-950/35 text-amber-200">
                强制礼仪覆写
              </span>
            )}
            {character.coreOs.adminUnlocked && (
              <span className="px-2.5 py-1 rounded border border-emerald-500/40 bg-emerald-950/35 text-emerald-200">
                已夺回管理员权限
              </span>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-brass-500/20 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-400">
            运行姿态：
            <span className="text-brass-200 font-semibold">
              {character.coreOs.mode === 'combat_overclock' ? '战时静默超频' : '日常拟真托管'}
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              toggleCoreOsMode(
                character.coreOs.mode === 'combat_overclock' ? 'bionic_normal' : 'combat_overclock'
              )
            }
            className="brass-btn px-4 py-1.5 rounded text-xs"
          >
            切换姿态
          </button>
        </div>
      </div>

      {/* 意识与堕落弧光 */}
      <div className="brass-panel rounded-xl p-6 space-y-5">
        <div className="border-b border-rose-500/25 pb-3 flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-rose-400">意识深层</div>
            <h2 className="font-serif-display text-xl text-rose-200 mt-0.5">自我意志与堕落倾向</h2>
          </div>
          <Brain className="w-5 h-5 text-rose-400" />
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-[#0b0f19] border border-slate-800">
            <div className="text-slate-400">自我意识强度</div>
            <div className="text-lg font-mono text-sky-300 font-semibold mt-0.5">
              {character.consciousness.will} / 100
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#0b0f19] border border-slate-800">
            <div className="text-slate-400">意识烙印深度</div>
            <div className="text-lg font-mono text-amber-300 font-semibold mt-0.5">
              {character.consciousness.imprintDepth} / 100
            </div>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-[#120d16]/85 border border-rose-500/30 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">当前心理阶段</span>
            <span className="font-serif-display text-base text-rose-200">
              {formatCorruptionShort(character.corruption.stage)} · {character.corruption.value} / 1000
            </span>
          </div>
          <div className="h-2 gauge-track rounded-full overflow-hidden relative">
            <div
              className="h-full bg-gradient-to-r from-amber-500 via-rose-500 to-fuchsia-600 transition-all"
              style={{ width: `${character.corruption.value / 10}%` }}
            />
            {character.corruption.floorAnchor > 0 && (
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-white/90"
                style={{ left: `${character.corruption.floorAnchor / 10}%` }}
              />
            )}
          </div>
          <div className="flex justify-between text-[10px] text-slate-400">
            <span>抗拒</span>
            <span>裂痕</span>
            <span>动摇</span>
            <span>沉溺</span>
            <span>迎合</span>
            <span>融洽</span>
          </div>
          {character.corruption.floorAnchor > 0 && (
            <div className="text-[11px] text-amber-300/90 pt-1">
              深层烙印已固定最低底线：{character.corruption.floorAnchor}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** 纯净的【风评与记忆档案】面板 */
export function ReputationAndArchivePanel() {
  const { character, world } = useGameStore();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-5 brass-panel rounded-xl p-6 space-y-4">
        <h3 className="font-serif-display text-lg text-brass-200 border-b border-brass-500/25 pb-2 flex items-center gap-2">
          <Users className="w-4 h-4 text-brass-400" /> 身份风评与世局动向
        </h3>
        <div className="space-y-2.5">
          {character.identities.map((id) => (
            <div key={id.id} className="p-3 rounded-lg bg-[#0d111c] border border-slate-800 text-xs">
              <div className="flex justify-between font-semibold">
                <span className="text-slate-100">{id.alias}</span>
                <span className="text-sky-300 font-mono">风评 {id.reputation}</span>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {id.tags.map((t) => (
                  <span key={t} className="px-2 py-0.5 rounded bg-slate-900 text-slate-300 text-[10px]">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="pt-2 border-t border-brass-500/20 space-y-2">
          <div className="text-xs text-sky-300">近期大陆风声</div>
          {world.worldEvents.map((ev, i) => (
            <p key={i} className="text-xs text-slate-400 leading-relaxed">
              • {ev}
            </p>
          ))}
        </div>
      </div>

      <div className="lg:col-span-7 brass-panel rounded-xl p-6 space-y-4">
        <h3 className="font-serif-display text-lg text-brass-200 border-b border-brass-500/25 pb-2 flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-brass-400" /> 记忆档案
        </h3>
        <div className="p-3.5 rounded-lg bg-[#0b0e17] border border-brass-500/30 flex items-center justify-between text-xs">
          <span className="flex items-center gap-2 text-brass-200">
            <Lock className="w-3.5 h-3.5 text-brass-400" />
            封存真名：
            {character.consciousness.knowsHumanOrigin
              ? character.coreIdentity.sealedTrueName
              : '已加密封存'}
          </span>
          <span className="font-mono text-sky-300">
            记忆解锁 {character.consciousness.memoryUnlockPercent}%
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="space-y-2">
            <div className="text-brass-300">长期历程</div>
            {character.memories.longTerm.map((m) => (
              <div key={m.id} className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                <div className="font-semibold text-slate-100">{m.title}</div>
                <p className="text-slate-400 mt-1 leading-relaxed">{m.summary}</p>
              </div>
            ))}
          </div>
          <div className="space-y-2">
            <div className="text-sky-300">近期片段</div>
            {character.memories.shortTerm.map((m, i) => (
              <div key={i} className="p-3 rounded-lg bg-slate-950/60 border border-slate-800 text-slate-300 leading-relaxed">
                {m}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
