> 2026-11-24：本文件为历史记录，目标与当前完成度以 REMASTER_CONTRACT.md 为准。旧滤镜、32 张图与固定状态测试不代表完整高清重制。

# 超级魂斗罗 2.5D 高清重制版（SUPER C HD）— 全游戏 8 关无遗漏 Codex 可执行任务手册

> **总目标**：完成 FC《魂斗罗 2 代（Super C）》**整个游戏全部 8 个关卡 + 全局核心（标题/双人立绘/双人横版与俯视角精灵/武器道具特效/通关结局）共 32 项 2.5D 写实军事风资产** 的生成、按关卡自动切换渲染集成与构建验收，做到**零遗漏**。

---

## 一、工程信息与当前进度

- **工程目录**：`f:\aiworkspace\codexworkspace\rea\FCHD\Contra\superc-hd`
- **资产输出目录**：`f:\aiworkspace\codexworkspace\rea\FCHD\Contra\superc-hd\public\assets\`
- **一键全量生图脚本**：`f:\aiworkspace\codexworkspace\rea\FCHD\Contra\superc-hd\scripts\gen-all-assets.mjs`
- **当前状态**：总计 **32 张** 资产，已完成 **4 张**，剩余 **28 张** 全部由 Codex 生成并接入。

### 统一美术规范（Style Bible — 严禁偏离）
- **画风基准**：请先查看已存在的 `public/assets/stage1_bg.jpg`、`public/assets/portrait_p1.jpg`、`public/assets/hero_sprites.jpg`、`public/assets/enemy_sprites.jpg` 保持 100% 风格一致。
- **核心视觉**：Unreal Engine 5 PBR 2.5D 写实军事/外星科幻风（*Contra: Operation Galuga* 质感），高细节金属/装甲/生物质材质，标志性**冷青 + 暖琥珀轮廓光（cyan & warm amber rim lighting）**。
- **严禁**：任何文字、Logo、UI 边框、水印、网格分割线。
- **2×2 精灵/图块表规范**：
  - 优先输出**透明底 PNG**（`background: "transparent"`）；若工具不支持透明底，则必须使用**纯平洋红 `#FF00FF` 背景**（无地面投影、无渐变）。
  - 4 个元素严格居中于 2×2 等分四宫格内，四周留白、互不越界。
  - `SpriteProcessor.ts` 切图索引：`[0]` 左上、`[1]` 右上、`[2]` 左下、`[3]` 右下（所有 `stageN_enemies.png` 固定将**该关 Boss 放在 `[3]` 右下**）。

---

## 二、全游戏 32 项资产无遗漏总清单

### A. 全局核心资产（8 项：✅ 已完成 2 项，⬜ 待生成 6 项）

| 状态 | 文件名（存 `public/assets/`） | 尺寸 | 布局 | 用途 |
| :--- | :--- | :--- | :--- | :--- |
| ✅ 已完成 | `portrait_p1.jpg` | 1024×1024 | 全画幅 | 1P 比尔（Bill Rizer）战术立绘 |
| ✅ 已完成 | `hero_sprites.jpg` | 1024×1024 | 2×2 | 1P 比尔横版动作（站/跑/蹲/跳） |
| ⬜ 待生成 | `title_bg.jpg` | 1536×1024 | 全画幅 | 启动标题界面：双人（比尔+兰斯）2.5D 写实军事封面 |
| ⬜ 待生成 | `portrait_p2.jpg` | 1024×1024 | 全画幅 | 2P 兰斯（Lance Bean）战术立绘 |
| ⬜ 待生成 | `hero_p2_sprites.png` | 1024×1024 | 2×2 透明底 | 2P 兰斯横版动作（站/跑/蹲/跳，朝右） |
| ⬜ 待生成 | `hero_topdown_sprites.png` | 1024×1024 | 2×2 透明底 | **第 2、6 关俯视角专用**：比尔(上2格)+兰斯(下2格)朝上俯视动作 |
| ⬜ 待生成 | `items_fx_sprites.png` | 1024×1024 | 2×2 透明底 | 武器空投胶囊 / 飞鹰武器勋章 / 2.5D 体积爆炸 / 等离子弹特效 |
| ⬜ 待生成 | `ending_bg.jpg` | 1536×1024 | 全画幅 | 通关结局：直升机撤离爆炸孤岛的黎明写实插画 |

### B. 全 8 关专属资产（24 项：✅ 已完成 2 项，⬜ 待生成 22 项）

| 关卡 & 玩法视角 | 背景图（`1536×1024`） | 地形图块 2×2（`1024×1024` 透明底） | 敌兵 + 关底 Boss 2×2（`1024×1024` 透明底，`[3]`=Boss） |
| :--- | :--- | :--- | :--- |
| **Stage 1：前哨基地（横版）** | ✅ `stage1_bg.jpg` | ⬜ `stage1_tileset.png`（混凝土平台/钢梁桥/沙袋碉堡/丛林） | ✅ `enemy_sprites.jpg`（红鹰兵/炮台/榴弹兵/武装直升机） |
| **Stage 2：军事基地内部（俯视角）** | ⬜ `stage2_bg.jpg` | ⬜ `stage2_tileset.png`（俯视钢墙/防爆门/掩体/弹坑） | ⬜ `stage2_enemies.png`（俯视红鹰兵/机枪塔/小坦克/**重型激光战车 Boss**） |
| **Stage 3：丛林瀑布地震（横版）** | ⬜ `stage3_bg.jpg` | ⬜ `stage3_tileset.png`（丛林岩地/吊桥/地震裂石/浅滩水面） | ⬜ `stage3_enemies.png`（狙击手/机械跳蛙/迫击炮/**八足机械蜘蛛 Boss**） |
| **Stage 4：高空电梯塔（纵横版）** | ⬜ `stage4_bg.jpg` | ⬜ `stage4_tileset.png`（电梯钢板/桁架桥/激光柱/高压通风口） | ⬜ `stage4_enemies.png`（喷气兵/三管激光塔/爬虫机/**双臂壁挂激光核心 Boss**） |
| **Stage 5：悬崖峭壁（横版）** | ⬜ `stage5_bg.jpg` | ⬜ `stage5_tileset.png`（玄武岩崖边/钢索脚手架/巨石/火山裂隙） | ⬜ `stage5_enemies.png`（刺球机械/轰炸机/导弹兵/**飞行异形骷髅战舰 Boss**） |
| **Stage 6：异形巢穴入口（俯视角）** | ⬜ `stage6_bg.jpg` | ⬜ `stage6_tileset.png`（俯视骨壁/发光异形卵/地口裂隙/神经柱） | ⬜ `stage6_enemies.png`（抱脸虫/喷酸肉瘤/异形猎手/**双头异形巨口怪 Boss**） |
| **Stage 7：异形深渊洞穴（纵横版）** | ⬜ `stage7_bg.jpg` | ⬜ `stage7_tileset.png`（骨桥平台/生物晶岩/静脉石柱/荧光孢子） | ⬜ `stage7_enemies.png`（异形跑兵/翼虫/喷火肉瘤/**巨型异形壁画魔脸 Boss**） |
| **Stage 8：红鹰最终核心（横版）** | ⬜ `stage8_bg.jpg` | ⬜ `stage8_tileset.png`（生物机械反应堆地面/能量桥/蜂巢壁/触手前景） | ⬜ `stage8_enemies.png`（精英异形/悬浮眼球炮/骨触手/**最终 Boss 红鹰异形女王**） |

---

## 三、Codex 执行步骤（严格按序执行）

### Step 1：一键生成全部剩余 28 张资产
`scripts/gen-all-assets.mjs` 中已内置**全部 28 张图的完整高精度英文 Prompt**、分辨率、透明底参数与断点续传（自动跳过已存在文件）。

- **若环境变量有 `OPENAI_API_KEY`**：直接运行即可全自动落盘：
  ```powershell
  cd f:\aiworkspace\codexworkspace\rea\FCHD\Contra\superc-hd
  node scripts/gen-all-assets.mjs
  ```
  > 如需分批生成或单关重跑，支持分组参数：`--group=global`、`--group=stage1` ～ `--group=stage8`，强制覆盖加 `--force`。

- **若 Codex 使用其他生图工具 / MCP / 本地 ComfyUI**：
  直接读取 `scripts/gen-all-assets.mjs` 中的 `ASSET_JOBS` 数组，逐条提取 `file`、`size`、`background`、`prompt` 调用你的生图工具并写入 `public/assets/${job.file}`。

---

### Step 2：将全 8 关资产动态接入 `src/render/HdRenderer.ts`
完成全部图片生成后，请升级 `src/render/HdRenderer.ts`，让引擎根据 `state.stage`（`0..7` 对应 Stage 1..8）自动切换各关的 2.5D 美术：

1. **按关卡动态缓存加载**：
   - 将单一的 `stage1Bg` / `enemySprites` 升级为按关卡索引 `0..7` 的资源表 `stageAssets[stageIndex]`：
     - `bg`: `stage${stage + 1}_bg.jpg`
     - `tiles`: `stage${stage + 1}_tileset.png`（经 `sliceChromaKeyGrid2x2` 切分）
     - `enemies`: Stage 1 用 `enemy_sprites.jpg`，Stage 2..8 用 `stage${stage + 1}_enemies.png`（经 `sliceChromaKeyGrid2x2` 切分，`[3]` 固定绘制 Boss）
   - 预加载全局扩展资产：`title_bg.jpg`、`ending_bg.jpg`、`hero_topdown_sprites.png`、`items_fx_sprites.png`。
2. **区分横版关卡与俯视角关卡（Stage 2 & Stage 6）**：
   - 当 `state.stage === 1 || state.stage === 5`（第 2 关与第 6 关俯视角）时：
     - 背景改为**垂直向下滚动**（`stage2_bg.jpg` / `stage6_bg.jpg`），不再绘制横版底部地面条；
     - 玩家使用 `hero_topdown_sprites.png` 的 `[0]/[1]` 俯视角帧绘制。
   - 横版关卡（Stage 1/3/4/5/7/8）：
     - 在 `renderHdTerrain()` 中用当前关卡 `tiles[0]` 平铺底部地面、`tiles[1]` 平铺悬空平台（顶边严格对齐 `s.row * tileH` 保证碰撞 100% 精准）、`tiles[2]` 与 `tiles[3]` 做中/前景视差景深点缀。
3. **升级 `items_fx_sprites.png` 特效**：
   - 敌兵摧毁爆炸时叠加 `items_fx_sprites[2]`（2.5D 体积火球）与现有冲击波/火花粒子。

---

### Step 3：自动化完整性检查与生产构建验收
请依次执行以下两条命令，全部通过才算完成：

```powershell
# 1. 检查 32 项全游戏资产是否 0 遗漏且文件有效（>20KB）
cd f:\aiworkspace\codexworkspace\rea\FCHD\Contra\superc-hd
node -e "import fs from 'node:fs'; import { ASSET_JOBS } from './scripts/gen-all-assets.mjs'; const existing = ['stage1_bg.jpg','portrait_p1.jpg','hero_sprites.jpg','enemy_sprites.jpg']; const all = [...existing, ...ASSET_JOBS.map(j => j.file)]; const missing = all.filter(f => !fs.existsSync('public/assets/' + f) || fs.statSync('public/assets/' + f).size < 20000); console.log('Total required:', all.length, '| Missing/Broken:', missing.length); if (missing.length) { console.error('Missing:', missing); process.exit(1); }"

# 2. TypeScript 类型检查 + Vite 生产打包
npm run build
```

全部返回退出码 `0` 后，刷新 `http://127.0.0.1:5173/` 即可体验全 8 关无遗漏的 2.5D 写实重制版《超级魂斗罗》！

