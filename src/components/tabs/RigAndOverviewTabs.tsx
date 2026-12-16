import { Box, Eye, Layers, Wrench } from 'lucide-react';
import { useState } from 'react';
import { evaluatePartCompatibility, getAnchorGrades } from '../../engine/compatibility';
import { useGameStore } from '../../store/useGameStore';
import { PartItem } from '../../types/parts';
import { BlueprintSvg2D } from '../viewport3d/BlueprintSvg2D';
import { DollViewport3D } from '../viewport3d/DollViewport3D';

export function OverviewTab() {
  const { character, derived } = useGameStore();
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="p-4 rounded-lg border border-brass-500/30 bg-[#0e1422] space-y-3">
        <h3 className="text-sm font-bold text-brass-300 border-b border-slate-800 pb-2">
          机体多维评级（四级十二档 G1–G12）
        </h3>
        <div className="grid grid-cols-3 gap-2 text-center font-mono">
          <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
            <div className="text-[11px] text-slate-400">智能评级</div>
            <div className="text-lg font-bold text-sky-300">G{derived.ratings.intelligence}</div>
          </div>
          <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
            <div className="text-[11px] text-slate-400">功能性</div>
            <div className="text-lg font-bold text-brass-300">G{derived.ratings.functionality}</div>
          </div>
          <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
            <div className="text-[11px] text-slate-400">数值评级</div>
            <div className="text-lg font-bold text-emerald-300">G{derived.ratings.stats}</div>
          </div>
        </div>
        <div className="text-xs bg-slate-950/80 border border-brass-500/20 rounded p-3">
          <span className="text-slate-400">外界看穿后综合定性：</span>
          <span className="text-brass-300 font-semibold">{derived.ratings.publicLabel}</span>
        </div>

        <h3 className="text-sm font-bold text-brass-300 border-b border-slate-800 pb-2 pt-2">
          实时身材、体重与合身度档案
        </h3>
        <div className="text-xs space-y-1.5 text-slate-300 font-mono">
          <div>
            主导体型：{derived.dominantFrame === 'petite' ? '娇小萝莉' : derived.dominantFrame === 'tall' ? '高挑御姐' : '标准少女'}（约 {derived.estimatedHeightCm} cm）
          </div>
          <div>
            当前总重：<span className="text-brass-300">{derived.totalWeightKg} kg</span>（拟真基准 {derived.idealWeightRangeKg[0]}–{derived.idealWeightRangeKg[1]} kg）
          </div>
          <div>
            重心分布：
            {derived.centerOfGravity === 'balanced'
              ? '均衡'
              : derived.centerOfGravity === 'core_heavy'
                ? '胸腹核心区偏沉'
                : '严重失衡'}
          </div>
          <div>
            服装合身度：
            <span className={derived.clothingFitIssue === 'fit' ? 'text-emerald-300' : 'text-amber-300'}>
              {derived.clothingFitIssue === 'fit'
                ? '合身'
                : derived.clothingFitIssue === 'too_tight'
                  ? '偏紧易崩露接缝'
                  : '过于松垮不合身'}
            </span>
          </div>
        </div>
      </div>

      <div className="p-4 rounded-lg border border-brass-500/30 bg-[#0e1422] space-y-3">
        <h3 className="text-sm font-bold text-brass-300 border-b border-slate-800 pb-2">
          全整数核心属性表（100 ~ 1200+）
        </h3>
        <div className="grid grid-cols-2 gap-2.5 font-mono text-sm">
          {[
            { label: '力量出力 STR', val: derived.str, color: 'text-amber-300' },
            { label: '敏捷机动 AGI', val: derived.agi, color: 'text-emerald-300' },
            { label: '耐久结构 END', val: derived.end, color: 'text-sky-300' },
            { label: '感知敏锐 PER', val: derived.per, color: 'text-violet-300' },
          ].map((item) => (
            <div key={item.label} className="p-3 rounded bg-slate-900 border border-slate-800">
              <div className="text-[11px] text-slate-400">{item.label}</div>
              <div className={`text-xl font-bold mt-0.5 ${item.color}`}>{item.val}</div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
          <div className="p-2.5 rounded bg-slate-900/70 border border-slate-800">
            <span className="text-slate-400">自我意识 WILL：</span>
            <span className="text-sky-300 font-bold">{character.consciousness.will}/100</span>
          </div>
          <div className="p-2.5 rounded bg-slate-900/70 border border-slate-800">
            <span className="text-slate-400">魔力传导：</span>
            <span className="text-violet-300 font-bold">{derived.magicConductivity}%</span>
          </div>
        </div>
      </div>

      <div className="p-4 rounded-lg border border-brass-500/30 bg-[#0e1422] space-y-3">
        <h3 className="text-sm font-bold text-brass-300 border-b border-slate-800 pb-2">
          总体拟真度与四维分项（木桶校验）
        </h3>
        <div className="text-center p-3 rounded bg-slate-900 border border-sky-500/30">
          <div className="text-xs text-slate-400">加权总体拟真度（已扣破绽）</div>
          <div className="text-3xl font-bold font-mono text-sky-300 mt-1">
            {derived.overallBionic} / 100
          </div>
        </div>
        <div className="space-y-2 text-xs font-mono">
          {[
            { label: '视觉拟真 (35%)', val: derived.bionicVisual },
            { label: '静音拟真 (25%)', val: derived.bionicQuiet },
            { label: '生理拟真 (25%)', val: derived.bionicPhysio },
            { label: '触感拟真 (15%)', val: derived.bionicTouch },
          ].map((b) => (
            <div key={b.label}>
              <div className="flex justify-between text-slate-300 mb-0.5">
                <span>{b.label}</span>
                <span>{b.val}/100</span>
              </div>
              <div className="h-1.5 bg-slate-800 rounded overflow-hidden">
                <div className="h-full bg-sky-400" style={{ width: `${b.val}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function StatusItemsTab() {
  const { character, derived, useMaintenanceAction } = useGameStore();
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="p-4 rounded-lg border border-brass-500/30 bg-[#0e1422] space-y-3">
        <h3 className="text-sm font-bold text-brass-300 border-b border-slate-800 pb-2">
          日常自主保养与快捷维护
        </h3>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <button
            type="button"
            onClick={() => useMaintenanceAction('wind_or_charge')}
            className="p-2.5 rounded border border-amber-500/40 bg-amber-950/30 hover:bg-amber-900/40 text-amber-200 font-medium"
          >
            上发条 / 补燃料 (满 PP)
          </button>
          <button
            type="button"
            onClick={() => useMaintenanceAction('recharge_ep')}
            className="p-2.5 rounded border border-sky-500/40 bg-sky-950/30 hover:bg-sky-900/40 text-sky-200 font-medium"
          >
            民用弱电慢充 (满 EP)
          </button>
          <button
            type="button"
            onClick={() => useMaintenanceAction('lubricate')}
            disabled={character.consumables.lubricantCans <= 0}
            className="p-2.5 rounded border border-brass-500/40 bg-brass-500/15 hover:bg-brass-500/25 disabled:opacity-40 text-brass-200 font-medium"
          >
            注油保养 ({character.consumables.lubricantCans} 罐)
          </button>
          <button
            type="button"
            onClick={() => useMaintenanceAction('repair')}
            disabled={character.consumables.repairKits <= 0}
            className="p-2.5 rounded border border-emerald-500/40 bg-emerald-950/30 hover:bg-emerald-900/40 disabled:opacity-40 text-emerald-200 font-medium"
          >
            便携修补 ({character.consumables.repairKits} 套)
          </button>
        </div>

        <h3 className="text-sm font-bold text-brass-300 border-b border-slate-800 pb-2 pt-2">
          实时破绽与适配不良清单
        </h3>
        <div className="space-y-1.5 text-xs">
          {derived.flawAlerts.length === 0 && derived.activeNegatives.length === 0 ? (
            <p className="text-emerald-400">当前无严重过载或破绽告警。</p>
          ) : (
            <>
              {derived.flawAlerts.map((f, idx) => (
                <div
                  key={idx}
                  className={`px-2.5 py-1.5 rounded border ${
                    f.level === 'red'
                      ? 'border-rose-500/50 bg-rose-950/40 text-rose-200'
                      : 'border-amber-500/40 bg-amber-950/30 text-amber-200'
                  }`}
                >
                  [{f.level === 'red' ? '红灯破绽' : '黄灯警示'}] {f.source}
                </div>
              ))}
              {derived.activeNegatives.map((n, idx) => (
                <div
                  key={idx}
                  className="px-2.5 py-1.5 rounded border border-slate-700 bg-slate-900 text-slate-300"
                >
                  • {n}
                </div>
              ))}
            </>
          )}
        </div>
      </div>

      <div className="p-4 rounded-lg border border-brass-500/30 bg-[#0e1422] space-y-2.5">
        <h3 className="text-sm font-bold text-brass-300 border-b border-slate-800 pb-2">
          服装栏（8 槽位 · 联动遮蔽度与合身度）
        </h3>
        <div className="space-y-2 text-xs">
          {Object.values(character.clothing).map((c) =>
            c ? (
              <div key={c.id} className="p-2.5 rounded bg-slate-900 border border-slate-800">
                <div className="flex justify-between">
                  <span className="font-semibold text-slate-100">{c.name}</span>
                  <span className="font-mono text-sky-300">遮蔽 +{c.coverageBonus}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{c.description}</p>
              </div>
            ) : null
          )}
        </div>
      </div>

      <div className="p-4 rounded-lg border border-brass-500/30 bg-[#0e1422] space-y-2.5">
        <h3 className="text-sm font-bold text-brass-300 border-b border-slate-800 pb-2">
          随身耗材储备
        </h3>
        <div className="grid grid-cols-2 gap-2 text-xs font-mono">
          <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
            精炼燃料瓶：{character.consumables.fuelBottles}
          </div>
          <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
            备用电池：{character.consumables.spareBatteries}
          </div>
          <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
            机械润滑油：{character.consumables.lubricantCans} 罐
          </div>
          <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
            便携修补套：{character.consumables.repairKits} 套
          </div>
        </div>
      </div>
    </div>
  );
}

export function RigWorkshopTab() {
  const { character, equipPartFromWarehouse } = useGameStore();
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const anchors = getAnchorGrades(character);
  const equippedList = Object.values(character.parts).filter((p): p is PartItem => Boolean(p));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* 左侧：3D 三渲二 / 2D 四层蓝图切换视口 */}
      <div className="lg:col-span-5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono text-brass-300 flex items-center gap-1.5">
            <Wrench className="w-3.5 h-3.5" /> 可视化机械少女检视台
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`px-2.5 py-1 rounded text-xs flex items-center gap-1 border ${
                viewMode === '3d'
                  ? 'border-brass-400 bg-brass-500/20 text-brass-200'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              <Box className="w-3.5 h-3.5" /> 3D 三渲二
            </button>
            <button
              type="button"
              onClick={() => setViewMode('2d')}
              className={`px-2.5 py-1 rounded text-xs flex items-center gap-1 border ${
                viewMode === '2d'
                  ? 'border-sky-400 bg-sky-950/60 text-sky-200'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              <Layers className="w-3.5 h-3.5" /> 2D X-Ray 蓝图
            </button>
          </div>
        </div>

        {viewMode === '3d' ? <DollViewport3D /> : <BlueprintSvg2D />}

        <div className="text-[11px] text-slate-400 bg-slate-900/70 border border-slate-800 rounded p-2.5">
          提示：在右侧点击仓库测试件，可实时观察 3D 模型的<strong className="text-brass-300">体型切换（萝莉/少女/御姐）</strong>、
          <strong className="text-sky-300">纤腰丰腴变形</strong>、<strong className="text-emerald-300">左右不对称仿生/机械混搭</strong>与
          <strong className="text-rose-300">G7 重炮臂主观求生本能拦截</strong>！
        </div>
      </div>

      {/* 中间：已装配部件槽位 */}
      <div className="lg:col-span-3 p-3.5 rounded-lg border border-brass-500/30 bg-[#0e1422] max-h-[540px] overflow-y-auto space-y-2">
        <h3 className="text-xs font-bold text-brass-300 sticky top-0 bg-[#0e1422] py-1 border-b border-slate-800 flex items-center gap-1.5">
          <Eye className="w-3.5 h-3.5" /> 已装配独立槽位 ({equippedList.length})
        </h3>
        {equippedList.map((part) => {
          const compat = evaluatePartCompatibility(part, anchors);
          return (
            <div key={part.id} className="p-2 rounded bg-slate-900/90 border border-slate-800 text-xs">
              <div className="flex justify-between items-center gap-1">
                <span className="font-semibold text-slate-100 truncate">{part.name}</span>
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-brass-300">
                  G{part.gradeIndex}
                </span>
              </div>
              <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1">
                <span>重 {part.weightKg}kg · 算力 {part.computeCost}</span>
                <span className={part.wearPercent >= 50 ? 'text-rose-400' : 'text-emerald-400'}>
                  磨损 {part.wearPercent}%
                </span>
              </div>
              {compat.deltaG > 0 && (
                <div className="text-[10px] text-amber-300 mt-0.5">
                  跨级 ΔG={compat.deltaG} · 效率 {Math.round(compat.efficiency * 100)}%
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 右侧：仓库可换装测试部件 */}
      <div className="lg:col-span-4 p-3.5 rounded-lg border border-brass-500/30 bg-[#0e1422] max-h-[540px] overflow-y-auto space-y-2.5">
        <h3 className="text-xs font-bold text-sky-300 sticky top-0 bg-[#0e1422] py-1 border-b border-slate-800">
          仓库 / 工坊可改装部件与配件（点击一键试装）
        </h3>
        {character.warehouseParts.map((part) => {
          const compat = evaluatePartCompatibility(part, anchors);
          return (
            <div
              key={part.id}
              className="p-2.5 rounded bg-slate-900/90 border border-slate-800 hover:border-brass-500/50 transition space-y-1.5"
            >
              <div className="flex justify-between items-start gap-2">
                <div>
                  <div className="text-xs font-bold text-slate-100">{part.name}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{part.description}</div>
                </div>
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-brass-500/15 text-brass-300 shrink-0">
                  G{part.gradeIndex}
                </span>
              </div>
              <div className="flex flex-wrap gap-2 text-[10px] font-mono text-slate-300">
                <span>重 {part.weightKg}kg</span>
                <span>算力 {part.computeCost}</span>
                {part.detectionRateMod !== 0 && (
                  <span className={part.detectionRateMod > 0 ? 'text-rose-300' : 'text-emerald-300'}>
                    检出 {part.detectionRateMod > 0 ? `+${part.detectionRateMod}%` : `${part.detectionRateMod}%`}
                  </span>
                )}
                {compat.deltaG > 0 && (
                  <span className="text-amber-300">预计跨级 ΔG={compat.deltaG}</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => equipPartFromWarehouse(part.id)}
                className="w-full py-1.5 rounded text-xs font-semibold bg-brass-500/20 hover:bg-brass-500/35 border border-brass-500/40 text-brass-200 transition"
              >
                安装至对应槽位 ({part.installRequirement === 'self' ? '自主快拆' : '需大型改装台'})
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
