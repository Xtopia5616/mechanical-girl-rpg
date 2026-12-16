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
  accent: string;
  labelOffsetX?: number;
}

/** public/atlas.webp 的原始像素尺寸，所有区域锚点均按此坐标系标注 */
const ATLAS = { width: 1586, height: 992, centerX: 793, centerY: 496 } as const;

const REGION_GEOS: RegionGeo[] = [
  {
    id: 'federation',
    x: 248,
    y: 488,
    label: '文明联邦',
    accent: '#38bdf8',
    labelOffsetX: 14,
  },
  {
    id: 'port_nation',
    x: 792,
    y: 652,
    label: '独立港口国',
    accent: '#e6c57a',
  },
  {
    id: 'empire',
    x: 1310,
    y: 478,
    label: '独裁帝国',
    accent: '#f43f5e',
  },
  {
    id: 'dwarf_mountains',
    x: 330,
    y: 258,
    label: '矮人炉心山脉',
    accent: '#f59e0b',
  },
  {
    id: 'elf_forest',
    x: 872,
    y: 208,
    label: '精灵银叶密林',
    accent: '#34d399',
  },
  {
    id: 'orc_wasteland',
    x: 1248,
    y: 214,
    label: '北方荒原',
    accent: '#a78bfa',
  },
];

function clampPanToBounds(
  pan: { x: number; y: number },
  zoom: number,
  rect: { width: number; height: number },
) {
  const coverScale = Math.max(rect.width / ATLAS.width, rect.height / ATLAS.height);
  const maxX = Math.max(0, (ATLAS.width * coverScale * zoom - rect.width) / 2);
  const maxY = Math.max(0, (ATLAS.height * coverScale * zoom - rect.height) / 2);
  return {
    x: Math.max(-maxX, Math.min(maxX, pan.x)),
    y: Math.max(-maxY, Math.min(maxY, pan.y)),
  };
}

export function InteractiveWorldMap() {
  const {
    world,
    travelToRegion,
    moveToLocation,
    enterPortDockDungeon,
    advanceDungeonNode,
    exitDungeon,
  } = useGameStore();

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selectedRegion, setSelectedRegion] = useState<RegionId>(world.currentRegionId);
  const mapRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const next = Math.max(1, Math.min(2.4, zoom - e.deltaY * 0.0012));
    const nextZoom = Number(next.toFixed(2));
    const rect = mapRef.current?.getBoundingClientRect();
    setZoom(nextZoom);
    if (rect) setPan((prev) => clampPanToBounds(prev, nextZoom, rect));
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    draggingRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current.active) return;
    const nextPan = {
      x: draggingRef.current.origX + (e.clientX - draggingRef.current.startX),
      y: draggingRef.current.origY + (e.clientY - draggingRef.current.startY),
    };
    const rect = mapRef.current?.getBoundingClientRect();
    setPan(rect ? clampPanToBounds(nextPan, zoom, rect) : nextPan);
  };

  const handlePointerUp = () => {
    draggingRef.current.active = false;
  };

  const focusRegion = (geo: RegionGeo) => {
    setSelectedRegion(geo.id);
    const nextZoom = 1.5;
    const rect = mapRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) {
      setZoom(nextZoom);
      return;
    }
    // preserveAspectRatio="slice" 下的实际缩放比
    const coverScale = Math.max(rect.width / ATLAS.width, rect.height / ATLAS.height);
    const targetX = rect.width / 2;
    const targetY = rect.height * 0.45;
    setZoom(nextZoom);
    setPan(clampPanToBounds({
      x: targetX - rect.width / 2 - (geo.x - ATLAS.centerX) * coverScale * nextZoom,
      y: targetY - rect.height / 2 - (geo.y - ATLAS.centerY) * coverScale * nextZoom,
    }, nextZoom, rect));
  };

  const resetView = () => {
    setZoom(1);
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
    <div className="relative flex w-full h-[calc(100vh-128px)] min-h-[540px] gap-4">
      {/* 可缩放拖拽的维多利亚手绘大陆地图册 */}
      <div
        ref={mapRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative flex-1 min-w-0 h-full brass-panel rounded-xl cursor-grab active:cursor-grabbing bg-[#080b10] overflow-hidden"
        style={{ touchAction: 'none' }}
      >
        <svg
          viewBox={`0 0 ${ATLAS.width} ${ATLAS.height}`}
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full overflow-visible transition-transform duration-200 ease-out"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
          }}
        >
          <defs>
            <filter id="mapPinGlow" x="-40%" y="-80%" width="180%" height="260%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <image
            href="/atlas.webp"
            x="0"
            y="0"
            width={ATLAS.width}
            height={ATLAS.height}
            preserveAspectRatio="none"
          />

          {/* 神秘城市云雾禁地（极北迷雾传闻） */}
          <g opacity="0.78" pointerEvents="none" transform="translate(600, 150)">
            <rect
              x="-148"
              y="-27"
              width="296"
              height="38"
              rx="19"
              fill="rgba(7,12,18,0.58)"
              stroke="rgba(125,211,252,0.36)"
              strokeDasharray="4 5"
            />
            <text
              x="0"
              y="-1"
              textAnchor="middle"
              fill="#a5dcf7"
              fontSize="17"
              letterSpacing="3"
              style={{ fontFamily: 'var(--display)' }}
            >
              迷雾深处 · 神秘城市传闻
            </text>
          </g>

          {/* 六大区域锚点（锚点坐标与 public/atlas.webp 手绘地标一一对应） */}
          {REGION_GEOS.map((geo) => {
            const isSel = selectedRegion === geo.id;
            const isHere = world.currentRegionId === geo.id;
            const exp = world.regionalExposure[geo.id];
            const plateWidth = geo.label.length * 18 + 32;
            return (
              <g
                key={geo.id}
                role="button"
                tabIndex={0}
                aria-label={`查看${geo.label}地区详情`}
                aria-pressed={isSel}
                onClick={(e) => {
                  e.stopPropagation();
                  focusRegion(geo);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    e.stopPropagation();
                    focusRegion(geo);
                  }
                }}
                className="cursor-pointer outline-none focus-visible:drop-shadow-[0_0_14px_rgba(234,196,134,0.75)]"
              >
                {/* 暴露警戒光晕 */}
                {exp >= 40 && (
                  <circle
                    cx={geo.x}
                    cy={geo.y}
                    r="50"
                    fill="rgba(244,63,94,0.12)"
                    stroke="rgba(244,63,94,0.48)"
                    strokeWidth="1.6"
                    strokeDasharray="5 7"
                  />
                )}
                {/* 选中聚焦光环 */}
                {isSel && (
                  <>
                    <circle
                      cx={geo.x}
                      cy={geo.y}
                      r="34"
                      fill="rgba(234,196,134,0.12)"
                      stroke="#eac486"
                      strokeWidth="1.6"
                    />
                    <circle
                      cx={geo.x}
                      cy={geo.y}
                      r="48"
                      fill="none"
                      stroke="rgba(234,196,134,0.42)"
                      strokeWidth="1"
                      strokeDasharray="3 7"
                    />
                  </>
                )}
                {/* 手绘地名牌 */}
                <g transform={`translate(${geo.x + (geo.labelOffsetX ?? 0)}, ${geo.y - 72})`} filter="url(#mapPinGlow)">
                  <rect
                    x={-plateWidth / 2}
                    y="-36"
                    width={plateWidth}
                    height="36"
                    rx="5"
                    fill={isSel ? 'rgba(30,25,16,0.94)' : 'rgba(8,11,16,0.8)'}
                    stroke={isSel ? '#eac486' : 'rgba(210,174,109,0.48)'}
                    strokeWidth={isSel ? 1.6 : 1}
                  />
                  <path
                    d="M -7 -1 L 0 7 L 7 -1 Z"
                    fill={isSel ? '#eac486' : 'rgba(210,174,109,0.62)'}
                  />
                  <text
                    x="0"
                    y="-11"
                    textAnchor="middle"
                    fill={isSel ? '#fbe9c2' : '#e9dfcc'}
                    fontSize="18"
                    fontWeight="600"
                    letterSpacing="1"
                    style={{ fontFamily: 'var(--display)' }}
                  >
                    {geo.label}
                  </text>
                </g>
                {/* 区域主锚点 */}
                <circle
                  cx={geo.x}
                  cy={geo.y}
                  r={isHere ? 12 : 9}
                  fill={isHere ? '#7dd3fc' : geo.accent}
                  stroke="#080b10"
                  strokeWidth="2.6"
                />
                {isHere && (
                  <>
                    <circle
                      cx={geo.x}
                      cy={geo.y}
                      r="19"
                      fill="none"
                      stroke="rgba(125,211,252,0.55)"
                      strokeWidth="1.4"
                    />
                    <text
                      x={geo.x}
                      y={geo.y + 38}
                      textAnchor="middle"
                      fill="#bae6fd"
                      fontSize="16"
                      stroke="#05080c"
                      strokeWidth="4"
                      paintOrder="stroke"
                      style={{ fontFamily: 'var(--display)' }}
                    >
                      ● 当前所在
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </svg>

        {/* 手绘插画上的暗角与上下渐隐，保证悬浮控制条和详情卡可读 */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_44%,rgba(5,8,12,0.72)_100%)]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#06090d]/75 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#06090d]/65 to-transparent" />
      </div>

      {/* 左上角：地图缩放控制仪 */}
      <div className="absolute top-4 left-4 flex items-center gap-1.5 bg-[#0d111b]/88 backdrop-blur-md border border-brass-500/35 rounded-lg p-1.5">
        <button
          type="button"
          onClick={() => {
            const nextZoom = Math.min(2.4, Number((zoom + 0.25).toFixed(2)));
            const rect = mapRef.current?.getBoundingClientRect();
            setZoom(nextZoom);
            if (rect) setPan((prev) => clampPanToBounds(prev, nextZoom, rect));
          }}
          className="p-1.5 rounded hover:bg-brass-500/20 text-brass-200"
          title="放大地图"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            const nextZoom = Math.max(1, Number((zoom - 0.25).toFixed(2)));
            const rect = mapRef.current?.getBoundingClientRect();
            setZoom(nextZoom);
            if (rect) setPan((prev) => clampPanToBounds(prev, nextZoom, rect));
          }}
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
        <span className="hidden sm:inline text-[11px] font-mono text-slate-400 px-2">
          {Math.round(zoom * 100)}% · 滚轮缩放 / 拖拽平移
        </span>
      </div>

      {/* 右侧：悬浮羊皮暗金区域详情与据点卡 */}
      <div className="absolute left-3 right-3 bottom-3 max-h-[46%] xl:static xl:h-full xl:w-80 xl:shrink-0 xl:max-h-none xl:min-h-0 brass-panel rounded-xl p-4 bg-[#0d111b]/92 backdrop-blur-md flex flex-col gap-3 overflow-y-auto">
        <div className="flex flex-wrap gap-1.5 border-b border-brass-500/20 pb-2.5" role="group" aria-label="切换大陆区域">
          {REGION_GEOS.map((geo) => {
            const active = selectedRegion === geo.id;
            return (
              <button
                key={geo.id}
                type="button"
                aria-pressed={active}
                onClick={() => focusRegion(geo)}
                className={`px-2 py-1 rounded border text-[10px] transition ${
                  active
                    ? 'border-brass-300 bg-brass-500/20 text-brass-100'
                    : 'border-slate-700 bg-slate-950/50 text-slate-300 hover:border-brass-400/60 hover:text-brass-200'
                }`}
              >
                {geo.label}
              </button>
            );
          })}
        </div>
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
