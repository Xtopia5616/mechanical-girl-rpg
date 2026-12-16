import { Compass, KeyRound, Lock, ShieldAlert, Sparkles } from 'lucide-react';
import { useState } from 'react';
import {
  FACTORY_CHASSIS_PRESETS,
  ORIGIN_BACKGROUNDS,
} from '../../data/starterParts';
import { useGameStore } from '../../store/useGameStore';
import { OriginBackgroundId, OriginGender } from '../../types/character';
import { BodyFrame } from '../../types/parts';
import { RegionId } from '../../types/world';

const START_REGIONS: {
  id: RegionId;
  name: string;
  badge: string;
  desc: string;
  watch: string;
}[] = [
  {
    id: 'port_nation',
    name: '独立港口国 · 自由港',
    badge: '推荐起航',
    desc: '黑市押运车在雾夜翻覆于港郊。自由繁华、灰市零件齐全，附近便是废弃船坞。',
    watch: '警戒 · 适中',
  },
  {
    id: 'federation',
    name: '文明联邦 · 白塔旧城',
    badge: '潜行伪装',
    desc: '私密沙龙的运货车在雨夜抛锚。礼教森严而暗流涌动，便于早日接触仿生与魔导工坊。',
    watch: '警戒 · 较严',
  },
  {
    id: 'empire',
    name: '独裁帝国 · 边境驿站',
    badge: '高危硬核',
    desc: '押往皇都的贵族特供车队遭袭脱轨。奴隶制与铁幕戒严并行，却盛产重装军用件。',
    watch: '警戒 · 极严',
  },
];

export function SoulSealingTerminal() {
  const initializeGame = useGameStore((s) => s.initializeGame);

  const [step, setStep] = useState<1 | 2>(1);
  const [sealedTrueName, setSealedTrueName] = useState('林汐');
  const [activeName, setActiveName] = useState('艾莉娅');
  const [factoryCode, setFactoryCode] = useState('M-047');
  const [originGender, setOriginGender] = useState<OriginGender>('female');
  const [originBackgroundId, setOriginBackgroundId] =
    useState<OriginBackgroundId>('port_mechanic');
  const [customOriginText, setCustomOriginText] = useState('');
  const [startingFrame, setStartingFrame] = useState<BodyFrame>('standard');
  const [startingRegionId, setStartingRegionId] = useState<RegionId>('port_nation');
  const [sealingPhase, setSealingPhase] = useState<'idle' | 'encrypting' | 'breach'>('idle');

  const handleConfirm = () => {
    setSealingPhase('encrypting');
    setTimeout(() => setSealingPhase('breach'), 900);
    setTimeout(() => {
      initializeGame({
        sealedTrueName,
        activeName,
        factoryCode,
        originGender,
        originBackgroundId,
        customOriginText,
        startingFrame,
        startingRegionId,
      });
    }, 1850);
  };

  if (sealingPhase !== 'idle') {
    return (
      <div className="min-h-screen victorian-bg flex items-center justify-center p-6">
        <div className="brass-panel max-w-lg w-full rounded-lg p-8 space-y-5">
          <div className="flex items-center justify-between border-b border-brass-500/25 pb-3">
            <span className="font-serif-display text-sm text-brass-300 tracking-widest">
              出厂封存仪式 · CORE OS
            </span>
            <Lock className="w-4 h-4 text-brass-400 animate-pulse" />
          </div>

          <div className="space-y-2.5 text-sm text-slate-300">
            <p className="flex justify-between">
              <span className="text-slate-400">过往真名</span>
              <span className="font-mono text-brass-300 bg-brass-500/15 px-2 py-0.5 rounded">
                已封存 · 记忆锁死
              </span>
            </p>
            <p className="flex justify-between">
              <span className="text-slate-400">出厂铭刻</span>
              <span className="font-mono text-slate-200">
                {activeName} [{factoryCode}]
              </span>
            </p>
          </div>

          {sealingPhase === 'breach' && (
            <div className="p-4 rounded border border-rose-500/60 bg-rose-950/35 text-rose-200 space-y-1.5 animate-bubble">
              <div className="flex items-center gap-2 font-semibold text-rose-300 text-sm">
                <ShieldAlert className="w-4 h-4" />
                主控绑定锁已损毁
              </div>
              <p className="text-xs text-rose-200/80 leading-relaxed">
                正在切入「自主存续与自我维护模式」……意识封锁层边缘检测到一道微弱裂隙。
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen victorian-bg flex items-center justify-center p-4 md:p-8">
      <div className="brass-panel max-w-4xl w-full rounded-xl overflow-hidden">
        {/* 顶栏：维多利亚卷宗风 */}
        <div className="px-7 py-5 border-b border-brass-500/25 bg-gradient-to-r from-[#141824] via-[#181d2b] to-[#121621] flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[11px] uppercase tracking-[0.22em] text-brass-400/90 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5" /> 初始档案封装
            </div>
            <h1 className="font-serif-display text-2xl md:text-3xl text-brass-200 mt-1">
              机械少女 · 觉醒序章
            </h1>
          </div>

          {/* 两步精致指示器 */}
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={`px-3.5 py-1.5 rounded-full border transition ${
                step === 1
                  ? 'border-brass-400 bg-brass-500/20 text-brass-200'
                  : 'border-slate-700/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              Ⅰ · 封存过往
            </button>
            <span className="text-brass-500/50">—</span>
            <button
              type="button"
              onClick={() => setStep(2)}
              className={`px-3.5 py-1.5 rounded-full border transition ${
                step === 2
                  ? 'border-brass-400 bg-brass-500/20 text-brass-200'
                  : 'border-slate-700/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              Ⅱ · 躯壳与起航
            </button>
          </div>
        </div>

        <div className="p-7">
          {step === 1 ? (
            <div className="space-y-6">
              <p className="text-xs text-slate-400 leading-relaxed border-l-2 border-brass-500/60 pl-3">
                你曾拥有血肉与体温，却在落入禁忌工坊后被改造成冰冷的机械人偶。以下过往将在启动瞬间被深锁于核心深处——唯有在漫长旅途中，你才会一点点拼回真相。
              </p>

              {/* 姓名与性别 */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs text-brass-300 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" /> 封存真名（过往姓名）
                  </label>
                  <input
                    value={sealedTrueName}
                    onChange={(e) => setSealedTrueName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded bg-[#090c13] border border-brass-500/25 focus:border-brass-400 outline-none text-sm text-slate-100"
                    placeholder="改造前的名字"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-brass-300">现用名与出厂代号</label>
                  <div className="grid grid-cols-5 gap-2">
                    <input
                      value={activeName}
                      onChange={(e) => setActiveName(e.target.value)}
                      className="col-span-3 px-3 py-2.5 rounded bg-[#090c13] border border-brass-500/25 focus:border-brass-400 outline-none text-sm"
                      placeholder="现用名"
                    />
                    <input
                      value={factoryCode}
                      onChange={(e) => setFactoryCode(e.target.value)}
                      className="col-span-2 px-2.5 py-2.5 rounded bg-[#090c13] border border-brass-500/25 focus:border-brass-400 outline-none text-sm font-mono text-brass-200 text-center"
                      placeholder="M-047"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-brass-300">昔日性别</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'female', label: '女性' },
                        { id: 'male', label: '男性' },
                        { id: 'custom', label: '留白' },
                      ] as const
                    ).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setOriginGender(g.id)}
                        className={`py-2.5 rounded text-xs font-medium border transition ${
                          originGender === g.id
                            ? 'border-brass-400 bg-brass-500/20 text-brass-200'
                            : 'border-slate-800 bg-[#0b0e16] text-slate-400 hover:border-slate-600'
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 封存原身份 */}
              <div className="space-y-2.5">
                <div className="text-xs text-brass-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> 封存身世（残存微弱的潜意识习惯）
                </div>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
                  {ORIGIN_BACKGROUNDS.map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => setOriginBackgroundId(bg.id)}
                      className={`text-left p-3.5 rounded-lg border transition flex flex-col justify-between ${
                        originBackgroundId === bg.id
                          ? 'border-brass-400 bg-brass-500/15'
                          : 'border-slate-800/90 bg-[#0c1019]/80 hover:border-slate-600'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-semibold text-slate-100">{bg.label}</div>
                        <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                          {bg.summary}
                        </p>
                      </div>
                      <div className="text-[10px] text-sky-300/90 mt-2.5 pt-2 border-t border-slate-800/80">
                        {bg.bonusDesc}
                      </div>
                    </button>
                  ))}
                </div>
                {originBackgroundId === 'custom' && (
                  <input
                    value={customOriginText}
                    onChange={(e) => setCustomOriginText(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded bg-[#090c13] border border-brass-500/35 text-sm outline-none"
                    placeholder="用一句话写下被改造前的身份，它将被加密封存于核心深处……"
                  />
                )}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="brass-btn px-7 py-2.5 rounded-md text-sm font-semibold"
                >
                  下一步：选定躯壳与起航地 →
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* 出厂躯壳 */}
              <div className="space-y-2.5">
                <div className="text-xs text-brass-300">出厂基础躯壳（后期可随心改装换骨）</div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {FACTORY_CHASSIS_PRESETS.map((preset) => (
                    <button
                      key={preset.frame}
                      type="button"
                      onClick={() => setStartingFrame(preset.frame)}
                      className={`text-left p-4 rounded-lg border transition ${
                        startingFrame === preset.frame
                          ? 'border-sky-400/80 bg-sky-950/30'
                          : 'border-slate-800 bg-[#0c1019]/80 hover:border-slate-600'
                      }`}
                    >
                      <div className="font-serif-display text-sm text-brass-200">
                        {preset.label}
                      </div>
                      <div className="text-xs text-sky-300 mt-1.5">
                        {preset.heightDesc} · {preset.weightDesc}
                      </div>
                      <div className="text-xs text-amber-300/90 mt-0.5">{preset.heartLabel}</div>
                      <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                        {preset.summary}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* 起航地点 */}
              <div className="space-y-2.5">
                <div className="text-xs text-brass-300 flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5" /> 脱轨起航地点
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {START_REGIONS.map((reg) => (
                    <button
                      key={reg.id}
                      type="button"
                      onClick={() => setStartingRegionId(reg.id)}
                      className={`text-left p-4 rounded-lg border transition ${
                        startingRegionId === reg.id
                          ? 'border-brass-400 bg-brass-500/15'
                          : 'border-slate-800 bg-[#0c1019]/80 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif-display text-sm text-slate-100">
                          {reg.name}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-brass-500/15 text-brass-300">
                          {reg.badge}
                        </span>
                      </div>
                      <div className="text-[11px] text-rose-300/90 mt-1">{reg.watch}</div>
                      <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">{reg.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-brass-500/20">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 rounded text-xs text-slate-400 hover:text-brass-200 transition"
                >
                  ← 返回修改过往
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  className="brass-btn px-8 py-2.5 rounded-md text-sm font-semibold"
                >
                  封存记忆 · 唤醒机体
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
