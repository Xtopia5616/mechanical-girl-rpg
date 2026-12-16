# 阶段二：纯程序核心引擎与最小原型（MVP）技术方案

> 状态：**进行中**
> 关联文档：[00_design_bible.md](./00_design_bible.md) · [01_panel_and_data_model.md](./01_panel_and_data_model.md) · [STATUS.md](./STATUS.md)

---

## 一、阶段二核心目标

在不依赖任何 AI API Key 的前提下，构建一套**100% 确定性、全整数运算、可独立测试、可流畅游玩**的机械少女 RPG 核心引擎与可视化最小原型（MVP）：

1. **纯 TypeScript 确定性核心引擎（`src/engine/`）**：与 UI 完全解耦，全部数学规则通过 Vitest 单元测试验证；
2. **初版结构化数据底座（`src/data/`）**：开局低级机械少女默认配装、首批跨级/多体系/多体型测试部件库、服装库、区域规则卡与独立港口国首张节点式迷宫 + 敌方 2D 生态卡；
3. **可交互 MVP 前端界面（`src/components/`）**：
   - 常驻 Core OS 实时 HUD（时间轴、双轨身份、伪装层级+破绽灯、结构完整度、三体系 `当前/上限(%)` 双显 + 润滑度、暴露度、大观状态速写）；
   - 七大主功能页签框架；
   - **可视化改装台双视图**：轻量化 Three.js 三渲二占位 3D 机械少女（支持骨骼体型缩放、局部体态变形、不对称材质热替换、呼吸/微晃物理与 360° 旋转） + 一键切换 2D 四层 X-Ray SVG 蓝图；
   - **内置回合制战术战斗测试房 + 节点式迷宫探索原型**（含战中戏剧转折浮层模拟接口，为阶段三接入真实 AI 留好标准插槽）。

---

## 二、技术栈与目录架构

- **核心框架**：React 18 + TypeScript 5 + Vite + Tailwind CSS
- **状态管理**：Zustand（支持序列化存档/读档与单步状态回放）
- **3D / 2D 可视化**：Three.js + `@react-three/fiber` + `@react-three/drei`（轻量化 3D 三渲二与次级微动）+ 参数化 SVG 蓝图
- **单元测试**：Vitest（覆盖全部核心数学公式与边界条件）

```text
mechanical-girl-rpg/
├── docs/                           # 设计文档（阶段一~四）
├── public/                         # 静态资源（后期放置 3D GLTF/VRM 模型与 2D 敌方立绘）
├── src/
│   ├── types/                      # 全部 TypeScript 强类型定义（严格映射阶段一 Schema）
│   │   ├── parts.ts                # 部件/配件、槽位、视觉材质族、体型与体态
│   │   ├── character.ts            # 角色状态、三体系、Core OS、六阶堕落、多身份风评
│   │   ├── world.ts                # 三级地图、区域规则卡、节点迷宫、敌方生态
│   │   └── combat.ts               # 内置战术战斗、技能、战报摘要与 AI 节点插槽
│   ├── engine/                     # 纯 TypeScript 确定性核心引擎（零 React 依赖）
│   │   ├── stats.ts                # 属性汇总、总体/分项拟真度、体型体重合身度、多维评级
│   │   ├── compatibility.ts        # 四大锚点与柔性跨级适配度连续惩罚
│   │   ├── systems.ts              # 三大体系单回合消耗、过热/冷却、润滑度与清醒僵直
│   │   ├── exposure.ts             # 区域暴露度三因子、自然冷却与强制检测检出率
│   │   ├── resist.ts               # 2d10 四因子抗拒判定与六阶堕落/不可逆底线
│   │   ├── boundary.ts             # 四维沉浸式边界约束拦截器（改装/行动/认知滤镜）
│   │   ├── combat.ts               # 内置回合制战术战斗、部位磨损、Core OS 超频与战报生成
│   │   └── __tests__/              # Vitest 单元测试套件
│   ├── data/                       # 结构化游戏数据
│   │   ├── starterParts.ts         # 开局低级机械少女预设与首批测试部件/配件库
│   │   ├── regions.ts              # 五大区域规则卡与独立港口国首张节点式迷宫
│   │   └── enemies.ts              # 首批敌方 2D 生态卡（小怪/精英/BOSS）
│   ├── store/
│   │   └── useGameStore.ts         # Zustand 全局状态容器与引擎调度入口
│   ├── components/
│   │   ├── hud/                    # 常驻实时 HUD
│   │   ├── viewport3d/             # Three.js 轻量化 3D 三渲二角色展示 + 2D X-Ray SVG 蓝图
│   │   ├── tabs/                   # 七大主功能页签
│   │   └── combat/                 # 内置战术战斗面板与 AI 节点演出模拟浮层
│   ├── App.tsx
│   └── main.tsx
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 三、阶段二里程碑拆解

- **M2.1 工程骨架搭建**：完成 Vite + React + TS + Tailwind + R3F + Vitest 环境初始化并验证开发服务器与测试运行。
- **M2.2 纯引擎与单元测试**：编写 `src/types/` 与 `src/engine/` 全部核心模块，确保开局验算、柔性跨级、暴露度纠偏、`2d10` 抗拒、六阶堕落底线、四维边界拦截全部通过单元测试。
- **M2.3 视口与七大页签 MVP**：完成常驻 HUD、可视化改装台（3D 三渲二占位人模 + 体型体态实时形变 + 四层 SVG 蓝图）与其余页签交互。
- **M2.4 节点迷宫与内置战术战斗**：打通“改装台换装 → 港口废弃船坞节点推进（消耗 EP/PP/润滑度）→ 内置回合制战斗（技能动态生成/热能排压/Core OS 超频/战中危机浮层）→ 战报生成”的完整 MVP 闭环。
