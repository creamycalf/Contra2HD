> 2026-11-24：本文件为历史记录，目标与当前完成度以 REMASTER_CONTRACT.md 为准。旧滤镜、32 张图与固定状态测试不代表完整高清重制。

# SUPER C HD 资产生成与八关渲染交接

接手对象：Gemini。项目目录：`F:\aiworkspace\codexworkspace\rea\FCHD\Contra\superc-hd`。

32 张美术资产已经齐备，其中本轮实际生图新增 28 张，原有 4 张保留。八关按索引切换的渲染代码已经接入，资产完整性检查、生产构建及浏览器中的固定状态渲染测试均通过。**这不代表全部真实游戏流程已经完成：双人角色识别、道具识别、结局切换及全八关实机通关仍需接手核查。**

用户要求所有文档不添加时区标注；已写入本项目 `AGENTS.md`。

## 建议先读的文件

1. `CODEX_ASSET_GEN_GUIDE.md`：原始任务、美术规范及 Step 1 → Step 2 → Step 3 验收要求。
2. `scripts/gen-all-assets.mjs`：`ASSET_JOBS` 中的 28 项文件名、尺寸和原始英文提示词。
3. `src/render/HdRenderer.ts`：本轮主要实现。
4. `src/render/SpriteProcessor.ts`：四宫格切图、洋红抠像、透明边缘及紧裁剪逻辑。
5. `src/emu/SuperCRamReader.ts`、`src/emu/NesCore.ts`、`src/main.ts`：真实游戏状态、滚动信息和输入来源。
6. `scripts/render-smoke.html`、`output/asset-review/verification.json`：测试覆盖及已记录结果。

## 资产清单与生成方式

全部交付图位于 `public/assets/`。本轮环境没有 `OPENAI_API_KEY`，因此没有调用项目脚本的付费 API 分支，而是逐项使用内置 `image_gen` 工具生成，再复制或转换到目标文件名。

新增方图统一为 1024×1024，新增背景为 1536×1024；PNG 保留透明通道，JPG 采用实际 JPEG 编码。工具最初输出的部分方图为 1254×1254，随后做了尺寸规范化。原有 `stage1_bg.jpg` 为 1376×768，作为基准图保留，没有强行改成清单标称尺寸。

### 全局 8 项

| 文件 | 本轮状态 | 当前接入情况 |
| --- | --- | --- |
| `portrait_p1.jpg` | 原有 | 标题角色卡 |
| `hero_sprites.jpg` | 原有 | 1P 横版动作 |
| `title_bg.jpg` | 新增 | 标题背景 |
| `portrait_p2.jpg` | 新增 | 标题角色卡与 1P 轮换显示 |
| `hero_p2_sprites.png` | 新增 | 已加载切图，尚无实际 2P 角色绘制分支 |
| `hero_topdown_sprites.png` | 新增 | 第 2、6 关使用上两格绘制 1P；下两格 2P 尚未接入 |
| `items_fx_sprites.png` | 新增 | `[2]` 为爆炸、`[3]` 为玩家弹丸效果；`[0]` 胶囊和 `[1]` 勋章未接入道具流程 |
| `ending_bg.jpg` | 新增 | 已预加载，尚无可靠结局状态驱动绘制 |

注意：上表所有索引均为零起始，`[2]` 是左下，`[3]` 是右下。

### 八关各 3 项

| 关卡 | 背景 | 地形 | 敌人及 Boss |
| --- | --- | --- | --- |
| 1 前哨基地 | `stage1_bg.jpg` 原有 | `stage1_tileset.png` | `enemy_sprites.jpg` 原有 |
| 2 军事基地，俯视 | `stage2_bg.jpg` | `stage2_tileset.png` | `stage2_enemies.png` |
| 3 丛林瀑布 | `stage3_bg.jpg` | `stage3_tileset.png` | `stage3_enemies.png` |
| 4 电梯塔 | `stage4_bg.jpg` | `stage4_tileset.png` | `stage4_enemies.png` |
| 5 悬崖 | `stage5_bg.jpg` | `stage5_tileset.png` | `stage5_enemies.png` |
| 6 异形巢穴，俯视 | `stage6_bg.jpg` | `stage6_tileset.png` | `stage6_enemies.png` |
| 7 异形洞穴 | `stage7_bg.jpg` | `stage7_tileset.png` | `stage7_enemies.png` |
| 8 最终核心 | `stage8_bg.jpg` | `stage8_tileset.png` | `stage8_enemies.png` |

每张敌人表右下 `[3]` 为该关 Boss。第 1 关部分敌人的原生朝向与后续关卡不同，渲染时单独处理翻转；俯视敌人不套用横版镜像规则。

视觉审阅后重做了 2P 头像的界面边框、含烘焙人物的第 3/4/5/7/8 关背景，以及部分贴边的敌人与地形表。项目中的文件已是修正版。原始生图保留在本机生成目录，具体路径记录在 `output/asset-review/generation-manifest.json`。其中记录的是基础提示词及修订摘要，不是逐次请求的完整日志；搬移项目时不应依赖这些本机原始路径。

## 本轮代码变更

### HdRenderer.ts

- `stageAssets[0..7]` 缓存背景、地形四格和敌人四格。资源在初始化时并行预加载，并非切关时才发起网络请求。
- 新增 `assetsReady`，供测试等待加载完成；全局素材同样预加载。
- 按 `state.stage` 选择背景、敌人和 Boss，Boss 使用该关 `enemies[3]`。
- 第 2、6 关使用纵向滚动背景和俯视 1P 帧，跳过横版地面条；按输入方向旋转俯视玩家。纵向滚动由 `scrollY` 增量累计，暂按 240 像素周期处理回绕。
- 横版地面与悬空平台分别使用 `tiles[0]`、`tiles[1]`，绘制矩形顶边为 `s.row * tileH`；`tiles[2]`、`tiles[3]` 分别用于中景和前景装饰。
- 俯视地形目前按屏幕两侧周期排列装饰物，不是从真实关卡碰撞布局重建的障碍物。
- 敌人消失事件的爆炸叠加 `itemsFxSprites[2]`，保留原有冲击波、火球渐变和火花；玩家弹丸叠加 `[3]`。
- 切关或退出游戏状态时清理残留特效、滚动累计等；保留经典模式与分屏模式。

### 其他文件

| 文件 | 作用 |
| --- | --- |
| `scripts/gen-all-assets.mjs` | 增加直接执行入口判断，使导入 `ASSET_JOBS` 不会自动启动生图或因缺少密钥退出 |
| `scripts/verify-asset-images.ps1` | 检查新增 28 张图像并规范化尺寸，生成四张审阅拼图 |
| `scripts/render-smoke.html` | 用固定构造状态驱动真实 Canvas 渲染器，验证八关切换和关键素材调用 |
| `output/asset-review/generation-manifest.json` | 基础提示词、来源与修订摘要 |
| `output/asset-review/verification.json` | 本轮验收结果和限制 |
| `output/asset-review/sheet-1.png` 至 `sheet-4.png` | 最终素材审阅拼图 |
| `dist/` | 已执行生产构建的输出 |

`verify-asset-images.ps1` **不是纯只读检查**：尺寸不符时会重写新增资产，并更新拼图。其透明度自动检查只检查左上角 alpha 不大于 10，不证明全部边缘、四格隔离或画面内容完全合格；还需视觉审阅。

## 已执行验收与复现命令

以下是上一轮已执行的结果。本交接文档编写期间核对了代码和记录，没有重新完整运行所有验收。

| 验收 | 已观察结果 | 范围 |
| --- | --- | --- |
| 32 项文件存在及大小检查 | `Total required: 32 \| Missing/Broken: 0`，退出码 0 | 检查存在且至少 20000 字节，本身不验证解码 |
| 新增资产图像检查 | 28 项通过，退出码 0 | 解码、目标尺寸、PNG 左上角透明度及文件大小；另做拼图审阅 |
| `npm run build` | 退出码 0 | TypeScript 检查和 Vite 生产打包 |
| 浏览器固定状态测试 | `PASS: 8/8 stages; global assets; explosion; classic/split` | 背景、Boss、1P 帧、横版地形顶边、装饰、俯视纵向滚动、爆炸素材，以及经典/分屏执行无异常 |

### 资产完整性

```powershell
Set-Location 'F:\aiworkspace\codexworkspace\rea\FCHD\Contra\superc-hd'
node --input-type=module -e "import fs from 'node:fs'; import { ASSET_JOBS } from './scripts/gen-all-assets.mjs'; const existing = ['stage1_bg.jpg','portrait_p1.jpg','hero_sprites.jpg','enemy_sprites.jpg']; const all = [...existing, ...ASSET_JOBS.map(j => j.file)]; const missing = all.filter(f => !fs.existsSync('public/assets/' + f) || fs.statSync('public/assets/' + f).size < 20000); console.log('Total required:', all.length, '| Missing/Broken:', missing.length); if (missing.length) { console.error('Missing:', missing); process.exit(1); }"
```

本机当时为 Node 20，内联 `import` 需要 `--input-type=module`。原指南命令未带此参数。

### 图像检查和构建

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify-asset-images.ps1
npm run build
```

### 浏览器渲染测试

```powershell
npm run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

打开 `http://127.0.0.1:5174/scripts/render-smoke.html`，顶部应显示 PASS 并列出八关结果。端口已占用时先确认是否仍是本项目服务，或换端口同步调整地址。此页需通过 Vite 开发服务运行，直接双击 HTML 或从生产预览加载不能替代这项检查。

测试构造了玩家、敌人、Boss 及平台数据，没有读取 ROM 实际逐关状态；其中“global assets”只证明全局资产加载，不证明 2P、道具或结局已经触发。经典/分屏检查主要证明执行不抛异常，不是像素级回归对比。测试页的概括文字也不能代替每种敌人类型与方向的断言覆盖。

本轮独立无头 Chrome 启动曾被执行审核阻止，后来使用会话内浏览器成功打开测试页。不要假定存在无头 Chrome 截图文件。

## Gemini 应重点审查的剩余问题

1. **双人流程尚未接通。** RAM 读取器目前只有一个 `playerCluster`；`heroP2Sprites` 以及俯视表下两格尚未实际绘制。先验证 2P 的输入、位置、朝向与存活状态来源，再接入，避免仅凭调色板猜测把敌人当成 2P。
2. **道具和结局尚未接通。** `[0]` 胶囊、`[1]` 勋章尚无道具绘制流程；`endingBg` 仅预加载。读取器虽声明 `pickup` 类型，但目前没有可靠拾取物识别分支。不要用“非游戏状态”直接等同于通关，因为标题、死亡和过场都可能落入该状态。
3. **碰撞对齐不是百分之百已验证。** 平台依靠画面颜色采样和 OAM 区域排除推断，当前主要扫描画面下半部。矩形顶边对齐只说明绘制坐标正确，不能证明平台检测正确，也不能证明有栏杆或不平整轮廓的图块踩踏面正确。需核查跳跃、地洞、角色遮挡、纵向场景和第 4/7 关上半屏平台。
4. **俯视障碍只是装饰。** 当前两侧周期排列图块没有与真实碰撞数据绑定。核查第 2/6 关实际通路，避免可见障碍与可走区域矛盾。
5. **滚动与朝向需要真实场景验证。** 第 2/6 关的 240 像素回绕、增量正负方向、快速切屏和重开均需实测；俯视角色没有输入时当前旋转会回到默认朝上，是否应保留最后朝向需要修正。
6. **敌人与 Boss 识别仍沿用启发式。** 小怪帧依靠宽高选择，Boss 依靠 OAM 聚类尺寸识别；画面匹配测试不证明八关每个实体都识别准确。消失事件也不一定就是死亡，需检查切屏、遮挡和 Boss 多部件。
7. **美术仍应接受实际比例审查。** 核查四宫格是否越界、透明边缘、图块平铺缝、背景重复接缝和角色比例。生成图的语义或像素级一致性不能仅由文件数量与大小保证。不要为通过检查而复制其他关卡图片占位。
8. **加载与运行行为可继续完善。** `loadImage` 失败会返回 null，`assetsReady` 完成不自动代表全部资产有效；测试页有额外完整性断言。主游戏首次绘制、资源失败提示、32 张资源同时加载的耗时与内存占用还需验证。

建议先复跑检查并查看拼图，再用真实 ROM 或可复现存档覆盖八关、双人、道具和结局。每个问题记录触发条件、预期、实测结果和具体修改文件；修改后复跑构建及相关测试。优先补齐状态来源与未接通流程，不要无必要重新生成已合格的 28 张资产。

## 可直接给 Gemini 的任务

> 请进入上述项目，先阅读本交接文档和 CODEX_ASSET_GEN_GUIDE.md。核对 32 张资产、八关渲染接入及已有测试的实际覆盖，不要把“文件齐全”当作“全流程可玩”。重点审查并补齐 2P、道具和结局接入，检查俯视地形、纵向滚动、敌人识别和平台碰撞视觉对齐。对代码缺陷给出可复现证据并修复，保留已合格资产。完成后分别报告静态校验、浏览器固定状态测试和真实游戏测试的结果。所有文档不添加时区标注。


---

## Gemini 整合与验证记录（2026-11-23）

### 已完成整合修复

1. **2P 兰斯（Lance Bean）完整接入**
   - `src/emu/SuperCRamReader.ts`：接入 `$0054`（2P 生命）与 `$00F8`（2P 实时按键输入），仅在 2P 真正激活时输出 `player2Cluster`，避免单人模式误判红衣敌兵为 2P。
   - `src/render/HdRenderer.ts`：接入 `hero_p2_sprites.png`（横版 4 动作 + 枪口焰）及 `hero_topdown_sprites.png` 下两格（第 2、6 关俯视 2P）。
   - `index.html`、`src/style.css`、`src/main.ts`：增加 2P 兰斯战术立绘 HUD 栏（`portrait_p2.jpg`，双人激活时自动显示）与双人键盘映射（2P：`TFGH` 移动、`N` 射击、`M` 跳跃、`R` 开始）。
2. **道具与通关结局接入**
   - `src/emu/SuperCRamReader.ts` 与 `src/render/HdRenderer.ts`：拆分空中武器胶囊（`items_fx_sprites.png[0]`）与掉落飞鹰勋章（`items_fx_sprites.png[1]`）并附带动态发光。
   - `ending_bg.jpg`：仅在真正到达第 8 关（`stage === 7`）且保留生命退出战斗后触发 `isEnding`，渲染电影级通关结局画面，不会在标题或死亡时误触。
3. **俯视地形、朝向记忆与空中误判修复**
   - 第 2、6 关俯视玩家松开方向键后保留最后朝向，不再回正朝上。
   - 第 2、6 关俯视障碍改为从 NES 帧缓存采样真实高对比度墙体/掩体区块绘制 `tiles[0..2]`。
   - 横版平台扫描上移至 `row = 5`（覆盖第 4 关电梯塔与第 7 关洞穴上半屏平台），并放宽底部主地面（`row >= 21`）深色地形连续性检测。
   - 修复第 1 关高空跨调色板飞行器（运输直升机）被拆成多个空中炮台误判的问题：高空（`y < 105`）相邻跨调色板精灵自动合并，且禁止在天空区域渲染地面炮台。

### 本轮验收结果

| 验收项 | 结果 | 范围说明 |
| :--- | :--- | :--- |
| 32 项全游戏资产完整性 | `Total required: 32 \| Missing/Broken: 0`，退出码 0 | 覆盖全局 8 项 + 全 8 关 24 项 |
| TypeScript & Vite 生产构建 | `npm run build` 退出码 0 | 零类型报错、零打包报错 |
| 浏览器全 8 关固定状态测试 | `PASS: 8/8 stages; P1+P2; pickups; ending; explosion; classic/split` | `scripts/render-smoke.html`，0 控制台报错，41/41 请求成功 |
| 真实 ROM 实机浏览器测试 | 通过标题界面与第 1 关实机渲染 | `http://127.0.0.1:5173/`，0 控制台报错，50/50 请求成功；第 2～8 关实机流程暂以固定状态测试覆盖 |

