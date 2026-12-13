# 2026-12-13 厂区坡道、断崖和双人回踩

[试玩 5262](http://127.0.0.1:5262/) · [第一关两段坡道](../assets/candidates/repair-d/stage1-deck.mp4) · [第三关远山断裂](../assets/candidates/repair-d/stage3-ridge.mp4) · [双人回踩窄块](../assets/candidates/repair-d/stage3-two.mp4)

三段为静音 60 帧回放节选，分别 1160、1140、460 帧。第一关第 7 秒看坡顶过渡，之后看厂房左墙和后坡下方。厂房沿用 009 右侧墙体局部镜像补齐，撤下 006 接片，原文件保留。坡道下方部分板缝和亮度差仍可见。五张接片与来源逐字节一致，亮度统计见 repair-d/tones.json。墙炮新版平均亮度 91.99，上一版 136.30，未自行放宽色调验收标准。

第三关调整远山断口宽度、边缘细节和受光，保留原版塌方触发。双人连续回放各有 872 帧可见着地。另从双人完整回放第 35755 帧后两人向左 39 帧再松开，各测得 167 帧站在顶行 192 的 32 像素窄块，绘制底边相对接触线最大误差为 0 原生像素。测量对象为贴图底边。录像为便于观察将两人向左时长改为 47 与 27 帧。未逐一覆盖全部岩块、姿势和其他双人路线。

# 2026-12-13 第 3 关地震落脚二次校准

[试玩 5248](http://127.0.0.1:5248/) · [固定平台六倍慢放，左旧右新](../assets/candidates/foliage-c/feet.mp4) · [瀑布前重生实机](../assets/candidates/foliage-c/stage3-boots.mp4) · [回踩实机](../assets/candidates/foliage-c/stage3-walk.mp4)

前次静态偏移修正未消除镜头震动时人物和平台的相位差。第 28470 至 28493 帧，世界横坐标 4184，原人物画面底边在 182 到 186 之间变化，平台接触线为 184。现在仅对已确认着地且相差不超过 2 原生像素的玩家绘制位置进行校准。不修改游戏状态、跳跃或坠落。旧端口仍缓存旧版。

两条路线用 Canvas 绘制变换测量主角贴图底边。地面顶行 160 的 682 帧及 176 的 302 帧均对齐顶行加 8。仅覆盖可见着地姿势，非逐像素鞋底检测，未验证全部窄块或双人。

# 2026-12-13 第 3 关落脚复现

最新试玩 http://127.0.0.1:5241/ ，录像见 REVIEW_SUMMARY_B 顶部。原连续跑动路线一直走在塌方前面。复现使用 solo-eight-stages-fullcredits.fm2 到第 27980 帧，按左 88 帧，松开至 28200。世界 x 4064，岩块顶行 176，脚底参考线 184。原草皮绘制在顶行减 2，现改为顶行加 6，岩壁与边缘同步调整。未移动玩家或改碰撞。对照记录在 assets/candidates/foliage-c 下的 baseline.json 和 landing.json。

StageAtmosphere 复用透明树冠原图分离上层叶簇，按支点旋转，保持树干固定。地表绘制后补林地、河岸及岩块草叶，沿用环境开关。瀑布右侧断口跟随首次塌方，随后左侧和远峰继续开裂。后续验证窄块、双人、草皮边缘及远峰裂面。

# 2026-12-13 厂区与断崖复查

本轮试玩 http://127.0.0.1:5231/ ，录像和测试见 REVIEW_SUMMARY_B 顶部。只改第 1、3 关显示。沿用环境开关。FactoryJoins 在生成天空遮罩前使用世界坐标修补第 1 关图集，未覆盖原始贴图。join-006、007、008、009、013、014 来自 assets/candidates/stage1-night-material/full-stage 同编号原画。wall-steel 根据 wall-fc 保留原版造型重绘金属表面。七张本地 PNG 放在 public/hdpack/scenes/stage13-depth/，清单见 assets/candidates/fault-b/gate.json。

StageAtmosphere 增加城市风吹烟柱和火光，远山跟随实机地面断裂序列。地震段有 15 次塌方。下一轮检查第 1697、2010、7650 帧附近的平台边缘及厂房左墙，继续弱化裂面轮廓的重复感，补色调证据。保留原有素材及旧录像。

# 2026-12-13 本轮入口 5226

[原版与高清同帧对照、录像](REVIEW_SUMMARY_B.md)。运行 `node assets/candidates/storm-b/fc/valley/serve.mjs` 启动。墙炮以后按原版形状和配色高清化，先取同帧原版。wall-fc.png 与 palm.png 仅本地，bastion.png 不接入。StageStorm.ts 负责雷声、闪电和远景交通，NesCore 仅扩展音频输出混合。树干保持固定，叶丛绕支点转动。地震远近联动按原版塌陷信号执行。旧 dist 保留。下方为历史。

---

# 2026-12-13 最新交接 · 地震远近景联动

[试玩](http://127.0.0.1:5217/) · [录像和未验项](REVIEW_SUMMARY_B.md)。从项目根目录运行 `node assets/candidates/moon-b/review/linked/final/serve.mjs` 可重启。旧端口与 dist 不含此次更新。

新底板 moon-city.png、karst.png 和透明墙炮 sentry.png 位于 public/hdpack/scenes/stage13-depth，仅保存在本机。StageAtmosphere 管理水域采样、远景和分层震动，NativeStage3ArtPreview 在画场景前读取原版塌陷块，NativeQuakeDebris 避免动画被连续下沉重置。motion.json 按帧记录模拟帧、环境帧、相机横纵坐标、震动横纵分量和累计断裂块数。复录时使用新输出目录。下一步重点细查旧底板遮挡、短树干接冠、岩块断口和水面循环。其余六关未改。

以下为历史记录。

---

# 最新交接 · 2026-12-13 工业远景与树冠支点

先看 [本轮录像与逐屏检查](REVIEW_SUMMARY_B.md)。试玩使用 [5203](http://127.0.0.1:5203/)，重启命令为 `node assets/candidates/horizon-b/final/verify/serve.mjs`。该服务关闭文件监视，修改源码后需重启。未刷新旧 dist。

- 第 1 关使用新增 `public/hdpack/scenes/stage13-depth/refinery.png`，2172 × 724，运行尺寸 960 × 320。横向视差 0.187，纵向 0.085，云层单独移动。原图集缓存遮挡，地形透明度优先，独立 Boss 地面继续服从 IRQ。新底板仅本地保存。下一步把固定厂房和旧天光做成独立美术层，检查斜坡下沿和出口的动态接边。
- 第 3 关读取现有各屏 layers.json 的树冠支点与透明 foliage。重叠区支点去重，树上敌人共享叶片变换。游泳水花受原水域遮罩限制，裂口尘石读取原塌陷高度。下一步补树后纵深和独立树干，精修直立岩块侧壁及桥头。未改原版逻辑。
- 新证据在 `assets/candidates/horizon-b/final`。录制脚本 record.mjs，检查脚本在 verify。再次录制和检查请指定新目录，保留现有证据。新图门禁在上一级 gate/report.json，色调待确认。双人只验开局，局部接边、全部姿势和落脚精度仍需核查。其余六关及旧 Gemini 批次保持原样。

以下为上一轮交接。

---

# 魂 2 高清重制交接｜第 1、3 关与八关动态规划

交接日期 2026-12-13。代码基线 `f824954`。工作目录为 `F:\aiworkspace\codexworkspace\rea\FCHD\Contra\superc-hd`。父级 Contra 也有 docs，实际 Git 仓库在 superc-hd。

**新窗口先看两段录像，再从第 1 关工业区拆层开始。** 第 1、3 关已经能玩，环境动态完成第一轮。其余六关仅规划。尚未完成两关逐屏美术终验。

- [本地试玩](http://127.0.0.1:5178/) · [第 1 关 30 秒](../assets/candidates/stage13-depth/stage1-depth.mp4) · [第 3 关 43 秒](../assets/candidates/stage13-depth/stage3-depth.mp4)
- [实机截图和历史复核](REVIEW_SUMMARY_B.md) · [八关实施方案](HD2D_PLAN_B.md) · [本线进度](NEXT_B.md)
- [仓库规则](../AGENTS.md) · [父目录唯一规格](../../docs/魂2_唯一规格_2026-12-05.md) · [审计第 25、26 条](../../docs/AUDIT_魂2.md)。同时查看 STATUS.md 和 docs/NEXT.md，注意区分旧任务队列与本次交接。

## 一、用户要看到的效果

以原版关卡布局、色彩和氛围为依据，参考《魂斗罗：加鲁加行动》的空间层次，制作有材质感的高清 2.5D 场景。停下角色也能看到远近景各自运动。避免塑料高光、整体泛白、过饱和、悬空地面和剪纸式断口。远处最暗，平台边界清楚，人物、敌人、弹体辨识度最高。第 1 关保持紫黑夜空、红钢架、银管和浅色混凝土，第 3 关保持深蓝夜林和墨绿植被。

建议按天空、远景、中景、可玩地形、角色物件、前景遮挡六层管理。完整静帧用于复核。每屏生成时带相邻 64 原生像素输入参考，底图补足被遮挡区和最大视差余量，近景导出透明图，树冠带支点，水面带遮罩。统一世界坐标、预乘透明度和相邻采样余量。近景有效密度至少 4.5，远中景至少 2，脚底误差目标不超过 1 原生像素。尺寸错误、白边黑边、接缝失败的素材重做。此前讨论的亮度百分比和分层速度是调试建议，按实际镜头验证。

## 二、当前实现和下一步

| 关卡 | 已接入 | 下一步与检查点 |
| --- | --- | --- |
| 1 工业基地 | 20 个取景含出口，连续地图、云烟、直升机绳降、炮台边缘识别。跑步已恢复原版跨步节奏 | 先拆厂房、钢架后方的独立天空和城市，补全遮挡后再做视差。烟从烟囱起并受屋顶遮挡。分区增加风机、警示灯、探照灯或少量火星。复查跑步左右腿、斜坡落脚、炮台进出屏、直升机与出口 |
| 3 夜间丛林 | 26 个取景，树冠摆动、水纹、出林后的山谷视差和瀑布、地震碎石与断面。已调整泳姿水线、树上敌人遮挡、机械 Boss 腹部绿块和要塞右缘 | 林内补中远景层次，按树干支点错开风相位。补草丛、藤蔓、水花和局部雾。复查草地接岸、游泳比例、桥面脚底、机械 Boss 各姿势、裂口、最终 Boss 出土及地面连续性 |
| 2 俯视基地 | 本轮未改 | 格栅下机械、风扇、蒸汽和局部反光，俯视无横向视差 |
| 4 工厂 | 本轮未改 | 深井、管道、风机、活塞、滴水和局部电火花 |
| 5 山崖 | 本轮未改 | 云海、山峰、瀑布、风与落石，单独处理纵向镜头及锁屏 |
| 6 俯视异形通道 | 本轮未改 | 深层腔体、组织呼吸、沟槽液体与微光，俯视无横向视差 |
| 7 巢穴 | 本轮未改 | 深渊、骨架、触须、孢子和滴液，复查纵向过渡 |
| 8 核心 | 本轮未改 | 冷暗洞穴、骨桥、组织脉动、湿润反光，控制最终战亮度 |

先完成第 1、3 关并分别交付视频。其他关等待用户明确推进。各关表内后续效果均为设计建议，按实际画面取舍。

## 三、代码与素材导航

所有路径相对 superc-hd。

- `src/main.ts` 管选关、试玩、显示比例和「1、3 关环境动态」。减少动画偏好会默认关闭动态。第 3 关宽屏切换改变画面填充，未扩展玩法范围。不要把默认侧边留空当成内部贴图缺口。
- `src/render/NativeStage3ArtPreview.ts` 同时服务两关。主渲染走 `paint()` 的 atlas 分支，旧 `drawDemo()` 不负责当前试玩。注意 Boss 独立滚动、地震缺口和物件重绘都必须使用同一时间和相机。
- `src/render/StageAtmosphere.ts` 管云烟、树冠、水纹、山谷和瀑布。山谷素材 `public/hdpack/scenes/stage13-depth/valley.png` 为 2172 × 724，显示 720 × 240，局部视差 0.27。第 1 关 far 内仍包含固定建筑，整层平移会导致漂移。
- `src/render/NativeHdRenderer.ts` 管人物、遮挡和绘制顺序。第 11 帧为收腿姿势，上一轮错误替换已撤回。未安装整套新跑步帧。检查 `NativeBossRenderer.ts`、`NativeWorldPropRenderer.ts` 与 `src/emu/NativeBackgroundObserver.ts` 的匹配和回退，保留未知物件原图。
- 当前清单在 `public/hdpack/scenes/stage-1-preview-b/manifest.json` 与 `stage-3-preview-b/manifest.json`。对应美术目录为 `stage-1-material-remaster` 和 `stage-3-night-reference`。地图构建脚本为 `assets/candidates/stage1-night-material/build-full-stage.py`、`assets/candidates/stage3-audit26-reference/build-world.py`。先检查输出路径，在独立候选目录工作，保留当前可玩基线。

## 四、复现和验收

1. 先运行 `git status --short`，保留现有未提交工作。5178 提供 dist，若已运行直接复用，若未运行可执行 `node scripts/serve-build.mjs --port=5178`。改源码后可用 Vite 开发服务验证，避免误看旧 dist。
2. 运行 `node node_modules/typescript/bin/tsc --noEmit`。新素材入库前按项目规则跑 `node tools/hd-kit/art-gate.mjs`，结合实机检查。脚本位于 `assets/candidates/stage13-depth/`，从仓库根目录用 node 运行。先确认脚本中的本机 Chrome、Playwright、FFmpeg 路径和端口，另设输出目录保存新证据。
3. `playable.mjs` 和 `duo.mjs` 验证实际试玩入口、选关、移动、动态开关和 99 命。上轮通过 16:9 单人和 16:10 双人开局。双人全程未验。开场从下绳到落地均应正常。
4. `check-scenes.mjs` 检查 36 个时点，`swim.mjs` 检查 11 个水域时点，`sweep.mjs` 用原版手柄输入连续跑到第 4 关。上轮两关抽检 252 帧，未检出整条黑边。仍需检查局部细线、瞬间闪烁、角色遮挡与不同分辨率下的采样。
5. `record-two-stages.mjs 1` 和 `record-two-stages.mjs 3` 分别录制。旧脚本使用 FFmpeg 的 -n，须换新文件名或新目录。现有视频是 960 × 896、60 帧、无声选段，第 3 关含单独游泳路线。下轮增加静止镜头对比、跨屏、入水、地震和 Boss 近看。自己看完再交付，更新两处 REVIEW_SUMMARY_B.md 顶部和 NEXT_B.md。

## 五、边界

原版 ROM 决定地形、碰撞、AI、伤害、计时和流程。选关及 99 命仅限现有试玩辅助，正式流程验证不写 RAM、不载入存档。保留 `public/hdpack/gemini-stage1-audit23` 原样，勿接入或继续加工。不删、不移、不覆盖正式素材或玩家数据，不推送、不打正式包。媒体只在本机保存，Git 仅选择本轮源码、清单和文本。不得混入其他窗口的改动。文档不加时区标注。
