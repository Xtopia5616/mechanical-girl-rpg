import { Compass, LocateFixed, MapPin, Minus, Plus, ShieldAlert, Sparkles } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { REGION_RULE_CARDS } from '../../data/regions';
import { getExposureAlertLevel } from '../../engine/exposure';
import { useGameStore } from '../../store/useGameStore';
import { RegionId } from '../../types/world';

interface RegionGeo {
  id: RegionId;
  x: number;
  y: number;
  label: string;
  path: string;
  accent: string;
}

const REGION_GEOS: RegionGeo[] = [
  {
    id: 'federation',
    x: 245,
    y: 410,
    label: '文明联邦',
    path: 'M 110 340 Q 210 300 340 350 L 355 475 Q 245 520 135 470 Z',
    accent: '#38bdf8',
  },
  {
    id: 'port_nation',
    x: 470,
    y: 465,
    label: '独立港口国',
    path: 'M 365 390 Q 470 365 565 415 L 555 525 Q 455 555 375 505 Z',
    accent: '#e6c57a',
  },
  {
    id: 'empire',
    x: 705,
    y: 390,
    label: '独裁帝国',
    path: 'M 575 305 Q 725 275 845 355 L 820 495 Q 690 520 580 465 Z',
    accent: '#f43f5e',
  },
  {
    id: 'dwarf_mountains',
    x: 295,
    y: 205,
    label: '矮人炉心山脉',
    path: 'M 145 145 Q 290 95 435 160 L 420 280 Q 280 295 160 265 Z',
    accent: '#f59e0b',
  },
  {
    id: 'elf_forest',
    x: 565,
    y: 185,
    label: '精灵银叶密林',
    path: 'M 445 135 Q 585 95 695 155 L 670 275 Q 550 290 455 255 Z',
    accent: '#34d399',
  },
  {
    id: 'orc_wasteland',
    x: 780,
    y: 195,
    label: '北方荒原',
    path: 'M 705 135 Q 830 110 905 190 L 870 295 Q 765 300 695 260 Z',
    accent: '#a78bfa',
  },
];

export function InteractiveWorldMap() {
  const {
    world,
    travelToRegion,
    moveToLocation,
    enterPortDockDungeon,
    advanceDungeonNode,
    exitDungeon,
  } = useGameStore();

  const [zoom, setZoom] = useState(1.08);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selectedRegion, setSelectedRegion] = useState<RegionId>(world.currentRegionId);
  const draggingRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const next = Math.max(0.8, Math.min(2.4, zoom - e.deltaY * 0.0012));
    setZoom(Number(next.toFixed(2)));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    draggingRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!draggingRef.current.active) return;
    setPan({
      x: draggingRef.current.origX + (e.clientX - draggingRef.current.startX),
      y: draggingRef.current.origY + (e.clientY - draggingRef.current.startY),
    });
  };

  const handleMouseUp = () => {
    draggingRef.current.active = false;
  };

  const focusRegion = (geo: RegionGeo) => {
    setSelectedRegion(geo.id);
    setZoom(1.55);
    setPan({ x: (500 - geo.x) * 1.1, y: (310 - geo.y) * 1.1 });
  };

  const resetView = () => {
    setZoom(1.05);
    setPan({ x: 0, y: 0 });
  };

  // 若已进入节点式探索迷宫，在地图主视口内优雅展开墨水分岔路线图
  if (world.activeDungeon) {
    const dungeon = world.activeDungeon;
    const currentNode = dungeon.nodes.find((n) => n.id === dungeon.currentNodeId);

    return (
      <div className="relative w-full h-[calc(100vh-128px)] min-h-[540px] brass-panel rounded-xl p-6 flex flex-col justify-between overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brass-500/25 pb-4">
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-brass-400 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" /> 区域探索路线图
            </div>
            <h2 className="font-serif-display text-2xl text-brass-200 mt-0.5">{dungeon.name}</h2>
          </div>
          <button
            type="button"
            onClick={exitDungeon}
            className="brass-btn px-4 py-1.5 rounded text-xs"
          >
            撤离并返回港城
          </button>
        </div>

        <div className="flex-1 flex items-center justify-center overflow-x-auto py-6">
          <div className="grid grid-cols-4 gap-6 min-w-[780px] w-full max-w-5xl items-center">
            {[0, 1, 2, 3].map((depth) => (
              <div key={depth} className="space-y-4">
                {dungeon.nodes
                  .filter((n) => n.depth === depth)
                  .map((node) => {
                    const isCurrent = node.id === dungeon.currentNodeId;
                    const canAdvance = Boolean(currentNode?.nextIds.includes(node.id));
                    return (
                      <div
                        key={node.id}
                        className={`p-4 rounded-lg border transition relative ${
                          isCurrent
                            ? 'border-brass-300 bg-brass-500/18 shadow-[0_0_20px_rgba(212,168,79,0.25)]'
                            : node.cleared
                              ? 'border-emerald-500/35 bg-emerald-950/20 opacity-80'
                              : canAdvance
                                ? 'border-sky-400/80 bg-sky-950/30 hover:bg-sky-900/35'
                                : 'border-slate-800/80 bg-[#0c1018]/70 opacity-45'
                        }`}
                      >
                        <div className="font-serif-display text-sm text-brass-100">
                          {node.title}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                          {node.description}
                        </p>
                        {canAdvance && (
                          <button
                            type="button"
                            onClick={() => advanceDungeonNode(node.id)}
                            className="w-full mt-3 py-1.5 rounded brass-btn text-xs font-semibold"
                          >
                            前往此处
                          </button>
                        )}
                      </div>
                    );
                  })}
              </div>
            ))}
          </div>
        </div>

        <div className="text-xs text-slate-400 text-center border-t border-brass-500/20 pt-3">
          每推进一处节点均会真实消耗电力、动力与润滑度，请留意顶部仪表状态。
        </div>
      </div>
    );
  }

  const card = REGION_RULE_CARDS[selectedRegion];
  const exposure = world.regionalExposure[selectedRegion];
  const alert = getExposureAlertLevel(exposure);
  const isCurrentRegion = selectedRegion === world.currentRegionId;

  return (
    <div className="relative w-full h-[calc(100vh-128px)] min-h-[540px] brass-panel rounded-xl overflow-hidden select-none">
      {/* 可缩放拖拽的古羊皮暗金手绘矢量大陆画布 */}
      <div
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className="w-full h-full cursor-grab active:cursor-grabbing bg-[#0b0e16]"
      >
        <svg
          viewBox="0 0 1000 620"
          className="w-full h-full transition-transform duration-200 ease-out"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
          }}
        >
          <defs>
            <radialGradient id="seaGlow" cx="50%" cy="52%" r="60%">
              <stop offset="0%" stopColor="#162033" />
              <stop offset="100%" stopColor="#090c13" />
            </radialGradient>
            <pattern id="mapGrid" width="48" height="48" patternUnits="userSpaceOnUse">
              <path
                d="M 48 0 L 0 0 0 48"
                fill="none"
                stroke="rgba(212,168,79,0.06)"
                strokeWidth="0.8"
              />
            </pattern>
          </defs>

          <rect width="1000" height="620" fill="url(#seaGlow)" />
          <rect width="1000" height="620" fill="url(#mapGrid)" />

          {/* 复古罗盘星象线 */}
          <g stroke="rgba(212,168,79,0.12)" fill="none">
            <circle cx="500" cy="310" r="240" strokeDasharray="4 6" />
            <circle cx="500" cy="310" r="140" />
            <line x1="120" y1="310" x2="880" y2="310" strokeDasharray="3 8" />
            <line x1="500" y1="40" x2="500" y2="580" strokeDasharray="3 8" />
          </g>

          {/* 区域航线与陆路连线 */}
          <g stroke="rgba(230,197,122,0.28)" strokeWidth="1.5" strokeDasharray="5 5" fill="none">
            <path d="M 245 410 Q 360 455 470 465" />
            <path d="M 470 465 Q 590 450 705 390" />
            <path d="M 245 410 Q 260 310 295 205" />
            <path d="M 470 465 Q 520 320 565 185" />
            <path d="M 705 390 Q 750 295 780 195" />
          </g>

          {/* 神秘城市云雾禁地（极北迷雾传闻） */}
          <g opacity="0.55">
            <ellipse cx="500" cy="64" rx="110" ry="30" fill="rgba(56,189,248,0.08)" stroke="rgba(56,189,248,0.25)" strokeDasharray="3 4" />
            <text x="500" y="68" textAnchor="middle" fill="#7dd3fc" fontSize="11" letterSpacing="4">
              迷雾深处 · 神秘城市传闻
            </text>
          </g>

          {/* 六大区域手绘板块 */}
          {REGION_GEOS.map((geo) => {
            const isSel = selectedRegion === geo.id;
            const isHere = world.currentRegionId === geo.id;
            const exp = world.regionalExposure[geo.id];
            return (
              <g
                key={geo.id}
                onClick={(e) => {
                  e.stopPropagation();
                  focusRegion(geo);
                }}
                className="cursor-pointer group"
              >
                <path
                  d={geo.path}
                  fill={isSel ? 'rgba(212,168,79,0.2)' : 'rgba(30,36,52,0.72)'}
                  stroke={isSel ? '#e6c57a' : isHere ? '#38bdf8' : 'rgba(212,168,79,0.42)'}
                  strokeWidth={isSel ? 2.4 : 1.4}
                />
                {/* 暴露警戒光晕 */}
                {exp >= 40 && (
                  <circle
                    cx={geo.x}
                    cy={geo.y}
                    r="28"
                    fill="rgba(244,63,94,0.16)"
                    stroke="rgba(244,63,94,0.45)"
                  />
                )}
                {/* 区域主锚点 */}
                <circle
                  cx={geo.x}
                  cy={geo.y}
                  r={isHere ? 7 : 5}
                  fill={isHere ? '#38bdf8' : geo.accent}
                  stroke="#0b0e16"
                  strokeWidth="2"
                />
                <text
                  x={geo.x}
                  y={geo.y - 14}
                  textAnchor="middle"
                  fill={isSel ? '#f7e4b6' : '#cbd5e1'}
                  fontSize="13"
                  fontWeight="600"
                  style={{ fontFamily: 'Georgia, Songti SC, serif' }}
                >
                  {geo.label}
                </text>
                {isHere && (
                  <text x={geo.x} y={geo.y + 20} textAnchor="middle" fill="#7dd3fc" fontSize="10">
                    ● 当前所在
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* 左上角：地图缩放控制仪 */}
      <div className="absolute top-4 left-4 flex items-center gap-1.5 bg-[#0d111b]/88 backdrop-blur-md border border-brass-500/35 rounded-lg p-1.5">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.25).toFixed(2))))}
          className="p-1.5 rounded hover:bg-brass-500/20 text-brass-200"
          title="放大地图"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.25).toFixed(2))))}
          className="p-1.5 rounded hover:bg-brass-500/20 text-brass-200"
          title="缩小地图"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={resetView}
          className="p-1.5 rounded hover:bg-brass-500/20 text-slate-300"
          title="回到大陆全景"
        >
          <LocateFixed className="w-4 h-4" />
        </button>
        <span className="text-[11px] font-mono text-slate-400 px-2">
          {Math.round(zoom * 100)}% · 滚轮缩放 / 拖拽平移
        </span>
      </div>

      {/* 右侧：悬浮羊皮暗金区域详情与据点卡 */}
      <div className="absolute top-4 right-4 bottom-4 w-80 md:w-96 brass-panel rounded-xl p-4 bg-[#0d111b]/92 backdrop-blur-md flex flex-col gap-3 overflow-y-auto">
        <div className="border-b border-brass-500/25 pb-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-serif-display text-lg text-brass-200">{card.name}</h3>
            {isCurrentRegion && (
              <span className="text-[10px] px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-400/40">
                身处此地
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">{card.summary}</p>

          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {card.ruleTags.map((tag) => (
              <span
                key={tag}
                className="text-[10px] px-2 py-0.5 rounded bg-slate-900 border border-brass-500/25 text-brass-200/90"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-2.5 rounded bg-slate-950/70 border border-slate-800">
            <div className="text-[10px] text-slate-400 flex items-center gap-1">
              <ShieldAlert className="w-3 h-3 text-rose-400" /> 当地警戒
            </div>
            <div className="text-sm font-semibold text-amber-300 mt-0.5">
              {exposure}% · {alert.label}
            </div>
          </div>
          <div className="p-2.5 rounded bg-slate-950/70 border border-slate-800">
            <div className="text-[10px] text-slate-400 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-violet-400" /> 环境魔力
            </div>
            <div className="text-sm font-semibold text-sky-300 mt-0.5">
              {card.ambientMagicFactor}x 自然流转
            </div>
          </div>
        </div>

        {!isCurrentRegion ? (
          <button
            type="button"
            onClick={() => travelToRegion(selectedRegion)}
            className="w-full py-2.5 rounded-md brass-btn text-xs font-semibold"
          >
            启程前往此地（耗时 2 日 · 消耗续航）
          </button>
        ) : (
          <div className="space-y-2 flex-1">
            <div className="text-xs text-brass-300 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" /> 区域地标与探索入口
            </div>
            {card.locations.length === 0 ? (
              <p className="text-xs text-slate-500">该区域详细据点尚未勘探。</p>
            ) : (
              card.locations.map((loc) => {
                const here = loc.id === world.currentLocationId;
                return (
                  <div
                    key={loc.id}
                    className={`p-3 rounded-lg border text-xs space-y-1.5 ${
                      here
                        ? 'border-sky-400/70 bg-sky-950/30'
                        : 'border-slate-800 bg-[#101522]/80'
                    }`}
                  >
                    <div className="font-semibold text-slate-100">{loc.name}</div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{loc.description}</p>
                    {loc.type === 'dungeon_entrance' && loc.id === 'port_dock_dungeon' ? (
                      <button
                        type="button"
                        onClick={enterPortDockDungeon}
                        className="w-full py-1.5 rounded brass-btn text-xs font-semibold"
                      >
                        踏入探索路线
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => moveToLocation(loc.id)}
                        className="w-full py-1.5 rounded bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs transition"
                      >
                        {here ? '当前驻足于此' : '前往此地（+1 小时）'}
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
