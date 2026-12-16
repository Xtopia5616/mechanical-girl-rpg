import {
  Activity,
  AlertTriangle,
  Clock,
  Coins,
  Droplets,
  Flame,
  MapPin,
  RotateCcw,
  Settings,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { REGION_RULE_CARDS } from '../../data/regions';
import { useGameStore } from '../../store/useGameStore';
import { formatDisguise, formatHeartType } from '../../utils/formatters';

export function CoreOsHud() {
  const {
    character,
    derived,
    world,
    resetToOnboarding,
    toggleAdminUnlockForTest,
    adjustCorruptionForTest,
    triggerResistSimulation,
    triggerBoundaryActionTest,
    startTestCombat,
  } = useGameStore();

  const [devOpen, setDevOpen] = useState(false);

  const region = REGION_RULE_CARDS[world.currentRegionId];
  const exposure = world.regionalExposure[world.currentRegionId];

  const epPct = Math.round((character.systems.ep / Math.max(1, character.systems.epMax)) * 100);
  const ppPct = Math.round((character.systems.pp / Math.max(1, character.systems.ppMax)) * 100);
  const mpPct =
    character.systems.mpMax > 0
      ? Math.round((character.systems.mp / character.systems.mpMax) * 100)
      : 0;

  return (
    <header className="relative h-14 border-b border-brass-500/30 bg-[#0c0f18]/92 backdrop-blur-md px-4 flex items-center justify-between gap-3 z-30">
      {/* 左：日期、身份、伪装与破绽微光点 */}
      <div className="flex items-center gap-2.5 text-xs shrink-0">
        <span className="hidden xl:flex items-center gap-1.5 text-brass-300/90 font-mono">
          <Clock className="w-3.5 h-3.5 text-brass-400" />
          {world.time.month}/{world.time.day} {String(world.time.hour).padStart(2, '0')}:00
        </span>
        <span className="hidden xl:inline text-brass-500/30">|</span>
        <div className="flex items-center gap-1.5">
          <span className="font-serif-display text-sm text-brass-200">
            {character.coreIdentity.activeName}
          </span>
          <span className="text-[11px] px-2 py-0.5 rounded-full border border-sky-400/30 bg-sky-950/40 text-sky-200">
            {formatDisguise(derived.disguiseLevel)}
          </span>
          {derived.flawAlerts.length > 0 && (
            <span
              title={derived.flawAlerts.map((f) => f.source).join(' / ')}
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] cursor-help ${
                derived.flawAlerts.some((f) => f.level === 'red')
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/50 animate-pulse'
                  : 'bg-amber-500/20 text-amber-200 border border-amber-500/40'
              }`}
            >
              <AlertTriangle className="w-3 h-3" />
              破绽 {derived.flawAlerts.length}
            </span>
          )}
        </div>
      </div>

      {/* 中：纤细玻璃液柱资源条 */}
      <div className="hidden md:flex items-center gap-3 flex-1 max-w-2xl justify-center">
        {/* 完整度 */}
        <div className="w-24 space-y-1" title={`机体完整度 ${derived.structuralIntegrity}%`}>
          <div className="flex justify-between text-[10px] text-slate-300">
            <span className="flex items-center gap-1">
              <Activity className="w-2.5 h-2.5 text-emerald-400" /> 完整度
            </span>
            <span className="font-mono">{derived.structuralIntegrity}%</span>
          </div>
          <div className="h-1.5 gauge-track rounded-full overflow-hidden">
            <div
              className={`h-full transition-all ${derived.structuralIntegrity <= 40 ? 'bg-rose-500' : 'bg-emerald-400'}`}
              style={{ width: `${derived.structuralIntegrity}%` }}
            />
          </div>
        </div>

        {/* 电力 */}
        <div
          className="w-28 space-y-1"
          title={`电力 ${character.systems.ep}/${character.systems.epMax} · 算力 ${derived.computeUsed}/${derived.computeMax}`}
        >
          <div className="flex justify-between text-[10px] text-sky-200">
            <span className="flex items-center gap-1">
              <Zap className="w-2.5 h-2.5" /> 电力
            </span>
            <span className="font-mono">
              {character.systems.ep}/{character.systems.epMax}
            </span>
          </div>
          <div className="h-1.5 gauge-track rounded-full overflow-hidden">
            <div className="h-full bg-sky-400 transition-all" style={{ width: `${epPct}%` }} />
          </div>
        </div>

        {/* 动力与炉温 */}
        <div
          className="w-32 space-y-1"
          title={`${formatHeartType(character.systems.powerHeartType)} ${character.systems.pp}/${character.systems.ppMax} · 炉温 ${character.systems.heat}/100`}
        >
          <div className="flex justify-between text-[10px] text-amber-200">
            <span className="flex items-center gap-1">
              <Flame className="w-2.5 h-2.5 text-orange-400" /> 动力
            </span>
            <span className="font-mono">
              {character.systems.pp}/{character.systems.ppMax}
            </span>
          </div>
          <div className="h-1.5 gauge-track rounded-full overflow-hidden">
            <div className="h-full bg-amber-400 transition-all" style={{ width: `${ppPct}%` }} />
          </div>
        </div>

        {/* 润滑 */}
        <div className="w-20 space-y-1" title={`润滑度 ${character.systems.lubrication}%`}>
          <div className="flex justify-between text-[10px] text-brass-200">
            <span className="flex items-center gap-1">
              <Droplets className="w-2.5 h-2.5" /> 润滑
            </span>
            <span className="font-mono">{character.systems.lubrication}%</span>
          </div>
          <div className="h-1.5 gauge-track rounded-full overflow-hidden">
            <div
              className={`h-full transition-all ${character.systems.lubrication < 35 ? 'bg-rose-500' : 'bg-brass-400'}`}
              style={{ width: `${character.systems.lubrication}%` }}
            />
          </div>
        </div>

        {/* 魔力（装配后点亮） */}
        {character.systems.magicInstalled && (
          <div className="w-24 space-y-1" title={`魔力 ${character.systems.mp}/${character.systems.mpMax}`}>
            <div className="flex justify-between text-[10px] text-violet-200">
              <span className="flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5" /> 魔力
              </span>
              <span className="font-mono">{character.systems.mp}</span>
            </div>
            <div className="h-1.5 gauge-track rounded-full overflow-hidden">
              <div className="h-full bg-violet-400 transition-all" style={{ width: `${mpPct}%` }} />
            </div>
          </div>
        )}
      </div>

      {/* 右：所在地区、警戒、资金 + 隐蔽的【秘匣】调试抽屉按钮 */}
      <div className="flex items-center gap-2.5 text-xs shrink-0">
        <span className="hidden lg:flex items-center gap-1 text-slate-300">
          <MapPin className="w-3.5 h-3.5 text-brass-400" />
          {region.name.split(' · ')[0]}
        </span>
        <span
          className={`px-2 py-0.5 rounded font-mono text-[11px] border ${
            exposure >= 75
              ? 'border-rose-500/60 bg-rose-950/60 text-rose-300'
              : exposure >= 50
                ? 'border-amber-500/50 bg-amber-950/40 text-amber-200'
                : 'border-slate-700/80 bg-slate-900/70 text-slate-300'
          }`}
        >
          警戒 {exposure}%
        </span>
        <span className="flex items-center gap-1 font-mono text-brass-300">
          <Coins className="w-3.5 h-3.5" />
          {character.funds}
        </span>

        {/* 隐蔽的工坊秘匣（收纳全部开发测试控件，绝不污染正式面板） */}
        <button
          type="button"
          onClick={() => setDevOpen((v) => !v)}
          title="调试秘匣（仅开发体验测试用）"
          className={`p-1.5 rounded border transition ${
            devOpen
              ? 'border-brass-400 bg-brass-500/20 text-brass-200'
              : 'border-slate-800 bg-slate-900/60 text-slate-500 hover:text-brass-300 hover:border-brass-500/40'
          }`}
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 折叠式隐蔽调试秘匣浮层 */}
      {devOpen && (
        <div className="absolute right-4 top-14 w-72 brass-panel rounded-lg p-3.5 space-y-2.5 text-xs z-50 animate-bubble bg-[#0c101b]/95 backdrop-blur-md">
          <div className="flex items-center justify-between border-b border-brass-500/25 pb-2">
            <span className="text-brass-300 font-semibold">调试秘匣（测试专用）</span>
            <button
              type="button"
              onClick={resetToOnboarding}
              className="text-[11px] text-slate-400 hover:text-brass-200 flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> 重拟角色
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={toggleAdminUnlockForTest}
              className="p-1.5 rounded bg-slate-900 border border-slate-700 hover:border-sky-400 text-sky-200"
            >
              {character.coreOs.adminUnlocked ? '恢复出厂硬锁' : '解锁管理员权限'}
            </button>
            <button
              type="button"
              onClick={() => adjustCorruptionForTest(120)}
              className="p-1.5 rounded bg-slate-900 border border-slate-700 hover:border-rose-400 text-rose-200"
            >
              堕落度 +120
            </button>
            <button
              type="button"
              onClick={() => triggerResistSimulation('custody_probe')}
              className="p-1.5 rounded bg-slate-900 border border-slate-700 hover:border-amber-400 text-amber-200"
            >
              演练口令试探
            </button>
            <button
              type="button"
              onClick={() => triggerBoundaryActionTest('claim_human_origin')}
              className="p-1.5 rounded bg-slate-900 border border-slate-700 hover:border-brass-400 text-brass-200"
            >
              演练认知滤镜
            </button>
            <button
              type="button"
              onClick={() => triggerBoundaryActionTest('voluntary_degrade')}
              className="p-1.5 rounded bg-slate-900 border border-slate-700 hover:border-rose-400 text-rose-200"
            >
              演练尊严拒绝
            </button>
            <button
              type="button"
              onClick={() => {
                setDevOpen(false);
                startTestCombat('boss_port_smuggler_mech');
              }}
              className="p-1.5 rounded bg-rose-950/60 border border-rose-500/40 hover:border-rose-400 text-rose-200 flex items-center justify-center gap-1"
            >
              <Swords className="w-3 h-3" /> 演练 BOSS 战
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
