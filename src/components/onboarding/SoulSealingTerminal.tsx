import {
  Anchor, ArrowLeft, ArrowRight, BatteryCharging, BookOpen, Castle, Check, Cog, Crown,
  Dices, Feather, Fingerprint, KeyRound, Landmark, LockKeyhole, Maximize, Minimize,
  Orbit, Shield, Sparkles, Swords, UserRound, UsersRound, Minus,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { FACTORY_CHASSIS_PRESETS, ORIGIN_BACKGROUNDS } from '../../data/starterParts';
import { useGameStore } from '../../store/useGameStore';
import { OriginBackgroundId, OriginGender } from '../../types/character';
import { BodyFrame } from '../../types/parts';
import { RegionId } from '../../types/world';
import './prologue.css';

const origins: Record<OriginBackgroundId, [string, LucideIcon]> = {
  adventurer: ['冒险者', Swords],
  mage_apprentice: ['魔导学徒', BookOpen],
  port_mechanic: ['机械学徒', Cog],
  fallen_noble: ['落难贵族', Crown],
  custom: ['自定义', Feather],
};

const frames: Record<BodyFrame, [string, LucideIcon]> = {
  petite: ['轻型侍从', Orbit],
  standard: ['标准人偶', Cog],
  tall: ['礼仪人偶', BatteryCharging],
};

const regions = [
  { id: 'port_nation', title: '自由港', icon: Anchor, hint: '警戒适中', story: '押运车在港郊翻覆。穿过夜雾，就能看见灰市工坊和废弃船坞。' },
  { id: 'federation', title: '文明联邦', icon: Landmark, hint: '警戒较严', story: '运货车在雨夜抛锚。白塔学院城戒备森严，城中藏着仿生与魔导工坊。' },
  { id: 'empire', title: '独裁帝国', icon: Castle, hint: '警戒极严', story: '押往皇都的车队在途中脱轨。铁棘皇都实行戒严，重型军用零件却很常见。' },
] as const;

function Venus() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <circle cx="12" cy="8" r="5"/><path d="M12 13v8M8.5 17.5h7"/>
  </svg>;
}

function Mars() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <circle cx="9.5" cy="14.5" r="5"/><path d="M13.2 10.8 20 4M14.5 4H20v5.5"/>
  </svg>;
}

const genders = [['female', '女性', Venus], ['male', '男性', Mars], ['custom', '留白', Minus]] as const;

function Crest() {
  return <svg aria-hidden="true" viewBox="0 0 240 58" className="crest" fill="none" stroke="currentColor">
    {[1, -1].map(sign => <g key={sign} transform={`translate(120 29) scale(${sign} 1)`}>
      <path d="M21 0Q46 -14 73 -13L115 -18Q104 -7 79 -6L42 -3L24 4M27 6L89 -5Q77 5 55 5L32 9M27 11L63 7Q53 14 39 14H23" fill="currentColor" fillOpacity=".7"/>
      <path d="M17 -17Q37 -10 60 -18M18 16Q32 22 46 17M22 -6L56 -12M18 0H35M0 -25L5 -18M0 25L5 18"/>
    </g>)}
    <circle cx="120" cy="29" r="20" strokeWidth="4" strokeDasharray="3.5 3.48"/>
    <circle cx="120" cy="29" r="18"/><circle cx="120" cy="29" r="14"/>
    <path d="M120 1L125 23L133 29L125 34L120 57L115 34L107 29L115 23Z" fill="#241f18"/>
    <path d="M120 18L124 29L120 40L116 29Z" fill="#ffedb6"/>
  </svg>;
}

function TextField({ label, icon: Icon, value, onChange, choices }: {
  label: string; icon: LucideIcon; value: string; onChange: (v: string) => void; choices?: string[];
}) {
  function roll() {
    const pool = choices?.filter(name => name !== value);
    if (pool) {
      if (pool.length) onChange(pool[Math.floor(Math.random() * pool.length)]);
      return;
    }
    const base = Number(value.match(/^M-(\d+)$/)?.[1] ?? 0) % 1000;
    onChange('M-' + String((base + 1 + Math.floor(Math.random() * 998)) % 1000).padStart(3, '0'));
  }

  return <div className="field">
    <label><span><Icon/>{label}</span>
      <input required maxLength={16} pattern=".*\S.*" title="请至少输入一个非空字符" value={value} autoComplete="off"
        placeholder={'输入' + label} onChange={e => onChange(e.target.value)}/>
    </label>
    <button type="button" onClick={roll} title={'随机生成' + label} aria-label={'随机生成' + label}><Dices/></button>
  </div>;
}

function FullscreenToggle() {
  const [full, setFull] = useState(!!document.fullscreenElement);
  useEffect(() => {
    const sync = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  if (!document.fullscreenEnabled) return null;
  const label = full ? '退出全屏' : '全屏显示';
  function toggle() {
    const request = full ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    request?.catch(() => setFull(!!document.fullscreenElement));
  }
  return <button className="full-toggle" type="button" title={label} aria-label={label} aria-pressed={full}
    onClick={toggle}>
    {full ? <Minimize/> : <Maximize/>}
  </button>;
}

export function SoulSealingTerminal() {
  const initializeGame = useGameStore(s => s.initializeGame);
  const [step, setStep] = useState(1);
  const [sealedTrueName, setSealedTrueName] = useState('林汐');
  const [activeName, setActiveName] = useState('艾莉娅');
  const [factoryCode, setFactoryCode] = useState('M-047');
  const [originGender, setOriginGender] = useState<OriginGender>('female');
  const [originBackgroundId, setOrigin] = useState<OriginBackgroundId>('port_mechanic');
  const [customOriginText, setCustomOriginText] = useState('');
  const [startingFrame, setFrame] = useState<BodyFrame>('standard');
  const [startingRegionId, setRegion] = useState<RegionId>('port_nation');
  const [sealing, setSealing] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const origin = ORIGIN_BACKGROUNDS.find(o => o.id === originBackgroundId)!;
  const frame = FACTORY_CHASSIS_PRESETS.find(f => f.frame === startingFrame)!;
  const region = regions.find(r => r.id === startingRegionId)!;

  function goTo(page: number) {
    if (page === step || !form.current) return;
    if (page === 2 && !form.current.reportValidity()) return;
    setStep(page);
    form.current.focus({ preventScroll: true });
    if (form.current.getBoundingClientRect().top < 0) form.current.scrollIntoView();
  }

  useEffect(() => {
    if (!sealing) return;
    const timer = window.setTimeout(() => {
      initializeGame({ sealedTrueName, activeName, factoryCode, originGender, originBackgroundId,
        customOriginText, startingFrame, startingRegionId });
    }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 150 : 1700);
    return () => window.clearTimeout(timer);
  }, [sealing, initializeGame, sealedTrueName, activeName, factoryCode, originGender,
    originBackgroundId, customOriginText, startingFrame, startingRegionId]);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (step === 1) goTo(2);
    else setSealing(true);
  }

  return <main className="prologue">
    <div className="portrait">
      <div className="dust" aria-hidden="true">{Array.from({length: 18}, (_, i) => <i key={i} style={{
        left: (i * 37 % 97) + '%', top: (i * 49 % 93) + '%', animationDelay: -i * 1.2 + 's'
      }}/>)}</div>
      <div className="wordmark">
        <Crest/>
        <h1>机械少女</h1>
        <p lang="en">MECHANICAL GIRL</p>
        <div>当齿轮再次转动，你还记得自己的名字吗？</div>
      </div>
    </div>
    <FullscreenToggle/>
    {sealing ? <section className="awakening" role="status">
      <Cog size={58}/><h2>记忆已封存</h2><p>{activeName} · {factoryCode}</p>
      <span>主控绑定锁已损毁，正在切换至自主存续模式…</span>
    </section> : <form ref={form} onSubmit={submit} className="archive" tabIndex={-1} aria-label="初始档案">
      <header><p lang="en">PROLOGUE</p><h2>觉醒序章</h2></header>
      <nav aria-label="建档步骤">
        {['封存过往', '躯壳与起航'].map((label, i) => <button key={label} type="button"
          onClick={() => goTo(i + 1)} aria-current={step === i + 1 ? 'step' : undefined}>
          <b>{step === 2 && i === 0 ? <Check size={16}/> : '0' + (i + 1)}</b>{label}
        </button>)}
      </nav>
      {step === 1 ? <section key="past" className="chapter">
        <div className="identity">
          <TextField icon={LockKeyhole} label="封存真名" value={sealedTrueName} onChange={setSealedTrueName} choices={['林汐','沈鸢','云岚','苏黎','白芷','叶澄']}/>
          <fieldset><legend><span><UsersRound/>昔日性别</span></legend>
            <div className="gender">{genders.map(([id, label, Icon]) =>
              <button key={id} type="button" aria-pressed={originGender === id} onClick={() => setOriginGender(id)}><Icon/>{label}</button>)}</div>
          </fieldset>
          <TextField icon={UserRound} label="现用名" value={activeName} onChange={setActiveName} choices={['艾莉娅','伊芙','蕾娜','西尔维','薇尔','露西亚']}/>
          <TextField icon={Fingerprint} label="出厂代号" value={factoryCode} onChange={setFactoryCode}/>
        </div>
        <fieldset><legend><span><Feather/>过往身世</span></legend>
          <div className="options origins">{ORIGIN_BACKGROUNDS.map(({id}) => {
            const [label, Icon] = origins[id];
            return <button key={id} type="button" onClick={() => setOrigin(id)} aria-pressed={originBackgroundId === id}>
              <Icon/>{label}
            </button>;
          })}</div>
          <div className="excerpt" aria-live="polite">
            {originBackgroundId === 'custom' ?
              <input aria-label="自定义身世" required pattern=".*\S.*" maxLength={100} placeholder="用一句话写下改造前的身份…" value={customOriginText} onChange={e => setCustomOriginText(e.target.value)}/> :
              <p>{origin.summary}</p>}
            <strong><Sparkles/>{origin.bonusDesc}</strong>
          </div>
        </fieldset>
      </section> : <section key="future" className="chapter">
        <fieldset><legend><span><Cog/>出厂躯壳</span></legend>
          <div className="options">{FACTORY_CHASSIS_PRESETS.map(p => {
            const [label, Icon] = frames[p.frame];
            return <button key={p.frame} type="button" aria-pressed={p.frame === startingFrame} onClick={() => setFrame(p.frame)}>
              <Icon/>{label}<small>{p.heightDesc} · {p.weightDesc.split('（')[0]}</small>
            </button>;
          })}</div>
          <div className="excerpt" aria-live="polite"><p>{frame.summary}</p><strong><KeyRound/>{frame.heartLabel}</strong></div>
        </fieldset>
        <fieldset><legend><span><Anchor/>起航地点</span></legend>
          <div className="options">{regions.map(({id,title,icon: Icon,hint}) =>
            <button key={id} type="button" aria-pressed={id === startingRegionId} onClick={() => setRegion(id)}>
              <Icon/>{title}<small>{hint}</small>
            </button>)}</div>
          <div className="excerpt" aria-live="polite"><p>{region.story}</p><strong><Shield/>{region.hint}</strong></div>
        </fieldset>
      </section>}
      <footer>
        {step === 2 && <button type="button" className="previous" onClick={() => goTo(1)}><ArrowLeft/>上一步</button>}
        <button type="submit" className="gold-action">{step === 1 ? '下一步' : '封存记忆 · 唤醒机体'} <ArrowRight/></button>
      </footer>
    </form>}
    <div className="engraving" aria-hidden="true"><i/><i/><i/><i/></div>
  </main>;
}
