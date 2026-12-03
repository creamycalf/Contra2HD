# 魂斗罗 2 高清八关完整版交接

## 制作2交接入口（2026-11-25，优先阅读）

最新权威进度与继续命令见 [HANDOFF_PRODUCTION_2.md](HANDOFF_PRODUCTION_2.md)。旧聊天已停止修改，新聊天独立接管。前六关已从开机独立连续重放；第七关仍在可破坏蛋壳区搜索；八关单人和双人尚未验收。第一至七关共73页前景已接入，但存在实际CHR/配色变体、边缘和视觉质量缺项。第一至六关主要Boss已接入，完整阶段仍未全部验收；第七、八关Boss与完整UI/结局待做。第八关十二页生图已落地，尚未确认映射安装。交接前构建通过48模块，没有最终或新试玩ZIP。下文旧进度不能覆盖本入口及新交接文档。

## 最新继续工作状态（2026-11-25）

优先读 DELIVERY_STATUS.md 的最新实施证据。前四关已从开机独立连续重放，稳定输入 solo-through-stage-4.fm2；第四关清除状态在 46633 帧，第五关正常开始在 47447 帧。第五关的空输入尾段会自然死亡，继续规划应从 47447 帧开始。planned-route.fm2 仍会被搜索覆盖，继续前保存前缀。stage-4-upper-prefix.fm2 保留前三关和第四关下半段，可从 38888 帧重新搜索。

按键搜索增加落地前保持方向的动作和近期位置惩罚，解决第四关中途反复改向导致落空的问题。只输出手柄输入；任何搜索内部回滚均不算通关证据。最后必须 replay-controller-movie.mjs 独立从开机重放。

第一关 15 页、第二关 14 页场景资源已接入。新增敌人映射 105，总映射 316。第二关 Boss 机体、炮座损毁和有限战区地面在 NativeBossRenderer 接入；floor 图像逐扫描线检查原版 CHR 和调色板许可。实际流程截图 output/stage-2-hd-boss，隔离检查 output/boss-references/stage-2/render-verification.json。第三关两种 Boss 的原版参考由 build-stage-three-boss-references.mjs 产生；机械蜘蛛 CHR 起始 1KB bank 18，九步绘图表由原版程序解码。第三关场景和 Boss 生图进行中，尚未全部安装。

所有缺项继续实施，未创建最终或中间态 ZIP。禁止以资源数、编译成功或入口诊断称八关完成。文档不得添加时区标注。

## 当前入口更新（2026-11-25，优先于下文历史状态）

用户明确要求不要停在中间态，继续完成最终八关。本轮未结束实施、未生成新交付包。现行 ROM 已还原美版 PRG：SHA-1 `2653456c91031dfa73a50cab3835068a7bface8d` 与公开卡带数据精确一致；CHR 保留用户本地图形。当前文件 SHA-256 `c9cb2aab9363775d17e40880487394e019db1b4fae66ba92f0d95a3a690c6ee3`。旧 ROM 存在持续写 255 生命的 hack，用户确认没有其他原版；旧文件已备份到 `output/rom-audit/original-hack/`。详见 `public/roms/SOURCE.md` 与 `DELIVERY_STATUS.md` 顶部。不能再把旧 ROM 哈希视为当前版本，也不能把保留本地 CHR 的重建文件称为完全原版转储。

253 项精灵定义现已全匹配参考，八关地图数据与旧提取数据相同。生产菜单改为 `NativeMenuDriver` 读取标题状态，通过 START/SELECT 按键选单双人，选项地址是 `$22`、游戏中人数才是 `$20`。八关入口存档已由新 PRG 重建。`NativeSceneFragments` 支持真实 PPU 粗滚动定位及 240 行换页半块；`NativeSceneRenderer` 已接入第一关两页场景材质（32 模块条目，远非完整场景）。原生背景观察器新增粗坐标和经 64 个采样值验证的缓存。全部剩余场景、Boss/异形/UI/完整流程仍须继续。

当前相关脚本：`build-scene-atlas-references.mjs`（全八关素材参考，85 页，非完成资源），`test-native-scene-fragments.mjs`，`check-native-environments.mjs`，`audit-rom-behavior.mjs`，`rebuild-reference-rom.mjs --relocate-audio`。重建脚本只能读取备份旧 ROM 并写诊断输出，二进制音频偏移必须修正后才会得到正确 PRG。`output/rom-audit/reconstruction.json` 包含准确程序哈希证据。不要对未通过的 FM2 重放称通关。

更新日期：2026-11-24。本文是新聊天的实施入口；与旧 GEMINI_HANDOFF.md 等历史说明冲突时，以本文、AGENTS.md 和 DELIVERY_STATUS.md 的当前事实为准。不要把历史演示的完成声明当作当前产品验收。

## 用户最终授权与目标

用户要求直接做出可交付的八关游戏，不再停在样稿、计划或角色试玩包。最新指令是“写交接文档吧，开新窗口，直接弄完整版”。在新聊天接着实施，不需要再次询问是否继续。

- 对象是 NES《Super C／魂斗罗 2》，以项目现有 ROM 的实际行为为准。
- 原版规则、八关布局、流程、敌人行为、武器、跳跃、碰撞、镜头及双人合作不变；只更新全部美术。
- 基于原版辨识特征生成高清 2.5D 美术，统一材质、比例和光照，具有明显立体感。每关有符合原版特色的背景和景深，不能八关共用一张壁纸。
- 主角、杂兵、Boss 的动作与原版帧切换和姿态对应。包括跑动、翻滚跳跃、卧倒、水平和斜向射击、仰射、水中与下潜、俯视动作、受击和死亡，以及各敌人独有动作。
- 用户已否定零散高清贴片混着像素图、滤镜和程序化替身的效果；不要回到这些路线。第一关整屏统一概念稿已认可，沿该方向生产实际资源。
- 常规代码修改、生图、接入、构建、测试及本地打包已授权。不要每完成一个小步骤就请求继续；实际存在关键阻塞时说明证据。
- 所有新增、更新文档不附带时区名称、缩写或偏移。

## 工作区和当前事实

用户最新要求为不再发布中间态，直接达到最终八关交付标准。新代码给共享特效增加 CHR 内容校验与合成时资源锁定，25 个真实生图编号存于 `public/hdpack/effects/`。实际入口射击只验证到 05 与部分 04，不能当全特效覆盖。新加入的公开 FM2 输入重放执行了 44,318 帧仍仅第一关，未通过通关验收，结果在 `output/controller-validation/`；来源与限制见 `output/validation-inputs/SOURCE.md`。不得把失败记录或入口测试改写为通过。完整前景、所有 Boss/阶段及真实单/双人全程仍待完成，未生成最终 ZIP。

最新推进：正式入口已接入八关各自的装饰远景 `NativeDepthRenderer`，第一关复用生成资源，其余七关为新 image_gen 资源；这不是完整场景替换。透明显示许可使用真实 CHR 零色、原版图块非碰撞分类及精灵覆盖，证据在 `output/native-depth/`。实测 CHR/调色板变体在 `output/scene-variants/`；按实测变体重新解码的参考在 `output/scene-production-observed/`。优先阅读 DELIVERY_STATUS.md 顶部的最新状态。入口静态 CHR 旧参考仍保留用于比较，勿当全关正确素材依据。

接管后的新增基础：见 DELIVERY_STATUS.md 的“接管后的场景基础实现”。`NativeBackgroundObserver` 提供实际 CHR 逐扫描线记录（正式运行默认关闭），`NativeSceneModules` 提供完整模块身份解析。`scripts/test-native-background.mjs`、`scripts/build-scene-production-references.mjs`、`scripts/test-native-scene-modules.mjs` 按此顺序执行可重建新证据。入口 CHR 不能代表后续屏幕：已发现直升机临时图形造成后续模板错图，所以 `output/scene-production` 的 138 屏参考均只标入口图形库版本。新生成的第一关环境图位于 `public/hdpack/scenes/candidates`，尚无边界/接缝验收，不得直接铺场景。没有新增完整版包。

项目根：`F:\aiworkspace\codexworkspace\rea\FCHD\Contra`。

实际 Node/Vite 游戏目录：`F:\aiworkspace\codexworkspace\rea\FCHD\Contra\superc-hd`。命令在此执行。项目根没有 Git 仓库；`references/nes-super-c` 是单独的参考仓库。不要假设主项目能建立 worktree。

**现有版本是角色高清接入试玩版，尚不是八关完整高清游戏。** ROM 引擎有八关；目前高清替换仅两位主角和部分基础兵种，背景、异形、Boss、子弹及界面等仍大量使用原图。八关入口诊断成功，不等于连续通关。

当前入口 `src/main.ts` 使用 `NativeSceneObserver`、`NativePresentationObserver`、`NativeHdRenderer`。旧自制关卡物理引擎、RGB 图块贴片、启发式人物识别等代码仍留在仓库，仅作历史和诊断，不是生产路线。

可玩草稿包：`output/releases/SuperC-HD-actor-preview.zip`。解压双击 `启动游戏.cmd`，本机需 Node.js，无需 npm install；使用包内 dist 和内置 HTTP 服务。正式完整版应另命名打包，避免把这个草稿改名冒充最终成果。

## 接手首先阅读与检查

1. 阅读 `AGENTS.md`、`DELIVERY_STATUS.md`、本文；`REMASTER_CONTRACT.md` 和 `ART_DIRECTION_V2.md` 补充方向与历史。
2. 看 `public/art-direction/v2/stage1-unified.png`，这是认可的统一美术方向；看 `output/native-reference/hd-stage-1.png` 至 `hd-stage-8.png`，了解实际成品距离目标的差距。截图还是“角色高清、原版场景”。
3. 读 `src/main.ts`、`src/emu/NativeSceneReader.ts`、`NativeSceneObserver.ts`、`NativePresentationObserver.ts`、`src/render/NativeMetasprites.ts` 和 `NativeHdRenderer.ts`。
4. 直接开始补完整场景与运行时接入。保留测试基线，持续推进敌人/Boss、界面特效及完整验收，不要只生成另一份计划后结束。

## 原版来源与不可踩的坑

当前 ROM：`public/roms/superc.nes`，786464 字节，带本地修改内容，不能称为未经修改的美版。

SHA-256：`8a32772433528b52c54018cb4a84d40156ff2ddd9d82035bbfbb60737765d8fd`。

参考注释反汇编：[vermiceli/nes-super-c](https://github.com/vermiceli/nes-super-c)，本地 `references/nes-super-c`，固定提交 `be6ccce97a73ce1ea0d3ebace85e22fca01e4ed9`。主要看 `src/ram.asm`、bank-0 人物逻辑、bank-6 精灵、bank-f 关卡与图形，以及 Enemy Glossary、Aim Documentation。参考目录未见根 LICENSE，不要把整份参考源码不加判断地拷贝进发布包。

本地 ROM 的标题精灵 B8 比参考短 16 字节，主角表及后续数据发生偏移。`scripts/build-native-catalog.mjs` 已独立定位本地表并解码核对：61 个主角编号、192 个非主角编号，共 252 项定义一致，只有 B8 不同。不能照抄美版绝对地址；这项核对也不能证明整个 ROM 未修改。

第二关和第六关是俯视，其余是侧视。旧文件中“第四关俯视”等假设错误。

### 实际显示状态

| 内容 | 原版 RAM / 行为 |
| --- | --- |
| 游戏状态 | `$18` 游戏例程，4 为游戏；`$38` 关卡例程，3 正常、4 关尾；`$50` 为关号 0–7；`$5D` 为俯视 |
| 主角显示 | 编号 `$0518/$0519`，X `$054C/$054D`，Y `$0532/$0533`，属性 `$0566/$0567` |
| 主角动作 | `$AE/$AF` 跳跃状态；`$B0/$B1` 是空中输入，不是跳跃布尔值；`$B4/$B6` 动画帧/计时；`$C6` 动作类别 |
| 地表 | `$B2` 等于 4 表示水；动作类别含跳跃 1F、卧倒 3F、斜坡 5F、水中 7F、俯视 BF、普通 FF |
| 敌人显示 | 14 槽：编号 `$508+slot`、X `$53C+slot`、Y `$522+slot`、属性 `$556+slot`；例程 `$668`、类型 `$6D8`、动画 `$710` 起 |
| 弹丸显示 | 8 个实际显示槽：编号 `$500`、X `$534`、Y `$51A`、属性 `$54E` 起；不能把 16 个逻辑弹丸槽全部画出来 |
| 镜头参考 | `$FD/$FC`、屏幕 X `$63`、屏幕 Y `$82`、竖向标记 `$61`；世界映射仍需实际验证 |

在 OAM DMA 时抓取显示状态，不能用帧结束物理坐标或自己设定的动画时钟代替。原版可能有后坐力、闪烁和精灵复用，显示坐标与物理位置不同。正式游戏不得写 RAM 选关、改生命、改变碰撞或跳过 Boss。

## 当前实现结构

- `NesCore.ts` 包装 jsnes，安装独立观察器。ROM 装载后验证哈希，未知 ROM 回退原图。
- `NativeSceneObserver.ts` 包装 `ppu.sramDMA`，执行原函数后只读复制 2048 字节 RAM、256 字节 OAM，形成准确显示快照；不修改模拟状态。
- `NativeMetasprites.ts` 按原版图块/属性/位置精确匹配 OAM 元组，歧义时保留原图；不按颜色、邻近位置或矩形猜角色。
- `NativePresentationObserver.ts` 独立重合成背景和剩余精灵，只移除已完整匹配且有高清资源的对象；没有直接涂黑矩形，也不写 CPU/OAM。通过原版 PPU 图块和调色板读取支持局部渲染变化。
- `NativeHdRenderer.ts` 加载目录、映射和透明 PNG。主角 key 为 `player:${slot}:${code}`，敌人为 `enemy:${attr & 3}:${code}`。目前运行时按透明内容裁切单元并映射原版边界。
- `src/main.ts` 提供单人、双人、暂停、重开、声音、键盘与触控、原版/高清/对比分屏。失焦释放按键，游戏按原版 60Hz 步进。
- 快捷开局只向原版菜单发送按键：1300 帧内 START 在 600/790 按下、610/800 松开；双人 SELECT 在 750 按下、760 松开。开局会快进一部分菜单/入场，最终界面与完整流程须评估这一体验。

已知需要精修：透明边界缩放可能改变比例/锚点；枪口、分部件后坐力、翻滚轮廓、敌人整体后坐力、原版遮挡优先级、无敌变色和重叠精灵歧义。编号与时序匹配不代表美术已逐帧完美对齐。

## 美术资源与生成方式

实际角色 PNG 在 `public/hdpack/actors/`，均为透明 4×4 格图集：

- P1 与 P2 分别有 `*-native-01-10-v1.png`、`11-20`、`21-30`、`31-3d` 四页；每人 61 编号，最后一页 13 帧。
- `soldiers-side-green-v1.png` / `red`：编号 1B–28、37、38，16 帧，尚缺水中第三帧 39。
- `soldiers-overhead-green-v1.png` / `red`：编号 3B–4A，16 帧。曾生成错误朝向，已做单独修正后接入。
- 合计 12 张图集、186 个编号/人物/配色映射；这是草稿覆盖量，不能当作完整游戏的美术数量证明。
- `manifest.json` 由 `scripts/build-actor-manifest.mjs` 生成，记录格位、原版边界、配色；`prompts.json` 与 `variant-prompts.json` 保存原版姿态提示词、派生配色和修正记录。

现有新美术由内置 image_gen 真正生图。继续生图时读取对应 imagegen 技能，先查看原版参考与已有图片，再按同一角色、姿态、比例、材质和光照生成/编辑。不要用滤镜、几何人形、SVG 或程序绘制假装完成用户要求的美术。

原版人物参考：`output/native-reference/player-reference-1.png` 至 `4.png`；士兵参考 `soldiers-side.png`、`soldiers-overhead.png`；对应 JSON 记录真实边界。人物水中 25–2B 要使用第三关 CHR，俯视 2C 以后使用第二关，第一关 CHR 不能正确解码全部动作。

第一关概念与旧生产预览在 `public/art-direction/v2/`。`stage1-unified.png` 是美术方向，`stage1-environment.png`、`production/stage1-far.png`、`stage1-foreground.png` 只是单屏资源。不得循环一张单屏概念图替代整关；不得把人物、弹丸、HUD 烘焙在游戏背景。旧 p1-run/p1-poses 不是当前 61 编号图集。

## 八关地图数据和剩余地图工作

`public/hdpack/native/levels.json` 来自实际 ROM，包含布局、屏幕、32×32 原版超级图块定义、CHR 编号与属性；共 1504 模块定义、139 屏幕模板条目，其中一条无有效定义。`art` 仍为空，数据提取不等于高清地图完成。

| 关 | 原版参考名 | 视角 | 布局格宽×高 | 屏幕条目 | 模块定义 |
| --- | --- | --- | --- | --- | --- |
| 1 | Fort Firestorm | 侧视 | 14×4 | 19 | 244 |
| 2 | First Base | 俯视 | 2×13 | 16 | 245 |
| 3 | Jungle | 侧视 | 22×1 | 17 | 129 |
| 4 | Inner Base | 侧视 | 7×13 | 19 | 176 |
| 5 | The Cliff | 侧视 | 9×7 | 18 | 156 |
| 6 | Entry to HQ | 俯视 | 2×13 | 12 | 147 |
| 7 | HQ | 侧视 | 2×14 | 15 | 177 |
| 8 | Final | 侧视 | 16×4 | 23 | 230 |

以上是数据网格与模板统计，不是可直接铺开的关卡总像素尺寸或连续通关长度。

`scripts/build-native-levels.mjs` 根据原版初始化存档中的 `$30/$32/$34/$36` 指针解码，PRG 的 8KB bank 映射为 `[4,0,6,6,8,8,10,10]`。每屏 8×8 个超级图块，即 256 逻辑高度；可视 PPU 高度是 240。竖向滚动和跨屏切换必须核实，不能混为一谈。

第二关布局引用 0F 的屏幕指针为 0，原参考也显示该未定义/未使用条目。目录保留 `tiles:null`、`status:'undefined-native-layout-entry'`，不能虚构地形，更不能未经路径证据断言它可达。

接下来必须读取实际 CHR bank、背景调色板、动态背景图块和镜头滚动，结合原版场景截图生成完整、可接缝的高清场景模块；核实斜坡、桥、可破坏结构和背景 Boss。`chr-snapshots.json` 当前包含每关入口图块和精灵调色板，还没有完整动态背景调色板轨迹。参考 bank-f 的 `load_level_graphic_banks`、`level_graphic_bank_tbl`、`level_pattern_tile_banks_tbl`。

新增景深远/中/前景只改变显示，实体坐标和碰撞边界由原版保持。远景可以丰富黑色留白，但必须区分装饰和可站立地形，不能用 RGB 黑色抠除原版前景。

## 后续实施顺序和完成标准

1. **八关场景**：先打通根据原版布局/CHR/镜头绘制高清场景的可靠链路，以完整场景模块统一画面。随后完成八关各自的远景、中景、地表、结构和动态变化；同时覆盖横向、竖向、镜头转折和两关俯视。不要以八张概念图代替八关场景资源。
2. **全部敌人及 Boss**：利用 `native/enemy-types.json` 的 92 类型目录与真实出现记录建立覆盖表。补异形、机械、炮台、全部 Boss、背景部件、阶段转换、攻击、受损与死亡；枚举精灵目录含别名/未用编号，不等于实际游戏覆盖表。
3. **玩家动作精修**：两位主角保持同一骨架比例和动作语义，按原版帧验收脚点、枪口、跳跃旋转、卧倒、斜坡、水中/下潜、俯视各朝向、受击、死亡、闪烁与遮挡。不能自行增改帧时长或位移。
4. **所有其他美术**：武器/子弹、爆炸、道具、载具/装置、菜单、HUD、标题、过场和结局统一高清化；UI 数值与原版状态绑定。尽量保留现有稳定操控和原版声音，先完成用户明确要求的美术及流程。
5. **完整流程验收**：实际单人和双人，从菜单依次过八关、击败每关 Boss 到结局；验收死亡、复活、续关、武器变化、水中、斜坡、平台边界、双人镜头与 Boss 多阶段。测试存档可辅助覆盖，但不能替代真实流程。
6. **最终打包**：构建正式发布目录与 ZIP，保留一键启动、运行要求、操作说明、真实验收记录。清楚标记仍有缺项的构建；只有完整要求通过才能称“八关高清完整版”。

逐关验收表至少记录：实际完整路径、特色背景与景深、所有场景段、动态地形、所有敌人/Boss 阶段、投射物/特效、单人、双人、真实过关、截图/录像/输入记录证据。状态分别使用待做、已生成、已接入、诊断通过、真实流程通过，禁止混用。

## 已有验证、操作命令和限制

依赖：jsnes、TypeScript、Vite。node_modules 已存在。`npm run build` 已通过；上一轮构建包浏览器验收也通过。不要只因本次交接写文档就重跑全部测试；新代码改动后运行相关检查。

```powershell
Set-Location 'F:\aiworkspace\codexworkspace\rea\FCHD\Contra\superc-hd'
npm run build
npm run verify:native
node scripts/serve-build.mjs --open
```

开发使用 `npm run dev`。此前开发服务在 5176、构建服务在 5178；进程可能已结束，使用前检查，避免盲目重启或重复占端口。构建服务是 Node 内置 HTTP 服务，只提供 dist。

当前操作：1P 方向键/WASD，J/Z 射击，K/X 跳跃；2P TFGH、N 射击、M 跳跃。Enter 原版开始/暂停。1/2/3 切换高清人物/对比/原版。完整版 UI 文案也需随最终覆盖范围更新。

浏览器测试可使用本机 Playwright：

```powershell
node scripts/check-native-game.mjs 'C:/Users/lxx/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs' http://127.0.0.1:5178
node scripts/check-native-stages.mjs 'C:/Users/lxx/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs' http://127.0.0.1:5176
```

第二条依赖开发服务的 TS 模块导入，不应直接对 dist 服务执行。缓存模块路径可能变化，缺失时重新定位。Chrome 路径 `C:/Program Files/Google/Chrome/Application/chrome.exe`。

已有证据均在 `output/native-reference/`：

| 证据 | 已验证的范围 | 不能据此声称 |
| --- | --- | --- |
| verification.json | 原版开局 1300 帧后 900 帧按键对照；CPU/RGB/最终状态一致；3299 次人物 OAM 匹配；关闭替换后 900 帧及八关各 300 帧重合成像素一致 | 全游戏所有状态绝不出错、全动作美术已对齐 |
| game-browser-verification.json | 实际主页 1P/2P、移动、卧倒、跳跃、仰射、暂停、显示模式、重开通过 | 已真实通关 |
| stage-browser-verification.json | 测试存档初始化八关并采样 360 帧，高清人物可见；前五关样本有基础高清兵 | 八关所有敌人/Boss/美术覆盖 |
| stage-1..8.state.json | 原版例程初始化后的诊断存档 | 正式玩法中的合法选关功能 |
| hd-stage-1..8.png | 当前真实渲染入口截图 | 完整高清地图截图 |

`test-native-scene.mjs` 诊断中会写关卡相关 RAM 并运行原版初始化；这只存在于测试。曾修复等待初始化尚未发生就提前退出的测试错误，保留 `seenInit` 检查。测试观察器必须保持纯读取；增加背景替换后继续保留无替换时逐像素等价与模拟状态一致验证。

## 新聊天的执行边界

本交接完成后旧聊天只负责告知交接和新聊天位置，不再并发修改游戏。新聊天接管本地同一目录，持续完成用户要求。不要把工作转成发布网站、重写自制物理游戏或再次讨论是否要完整版。最终交付时如仍有缺项，明确写未完成项和实际证据，不能以编译成功、图片数量或入口截图代替完整版。
