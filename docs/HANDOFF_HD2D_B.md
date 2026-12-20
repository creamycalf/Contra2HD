# 2026-12-15 八关高清版 F1

[交付包 F1](../output/releases/SuperC-HD-8-F1.zip) · [通关录像 F](../output/releases/SuperC-HD-8-F-Playthrough.mp4) · [同帧对照](../output/releases/SuperC-HD-8-F-Compare.png)

修整第一关厂区、直升机边缘和无敌期间的角色显示，降低第二关地板亮度。第四关根据原版图块移除已落下的滚筒并调整激光，第五关侧门跟随原版敌人类型 88 的状态。第六关采用本地 bosses/stage-6/skull-f.png，第七、八关采用 scenes/stage-7-preview-b/hive-f.png，均位于 public/hdpack。第七关补首领战地面，卵墙沿用逐格破坏。玩法与判定未改。

F 录像采用软件渲染重录，见 output/run-hd-b/resultSW.json。早期并发录制有缺层，旧 resultF.json 不作为验收依据。F1 在录像版基础上给部分缓存加入 willReadFrequently 提示，未改绘制内容。交付包八关双人原比例与宽屏入口检查见 assets/candidates/polish-n/checkPackF1。1601 个文件通过校验，录像完整解码，人工抽查未遍历全部帧。录制分段与临时截图已清理。

# 2026-12-15 八关高清版 E2

[八关交付包](../output/releases/SuperC-HD-8-E2.zip) · [同帧对照](../output/releases/SuperC-HD-8-E2-Compare.png) · [完整通关](../output/releases/SuperC-HD-8-E2-Playthrough.mp4)

第五关远景使用本地 public/hdpack/scenes/stage-5-preview-b/ravine-e.png，保留雾、飞鸟与动态开关。近景沿草沿修整山石遮罩。第五至八关在载入和建立缓存时压低地形的高光、饱和度，不对屏幕整体套滤镜。第七关按原版卵道收口补台阶，第八关宽屏按首领实时图层延长可站立的前爪。

第四、五、七、八关分别处理主角、跑兵和部分固定敌人的绘制基准。第一、三关保留原先的水面、树冠和地裂处理。第二、六关从俯视角检查阴影与道路。未修改模拟器、碰撞或关卡逻辑。第七关斜坡和第八关轨道复用地形绘制坐标。

核验记录位于 assets/candidates/polish-n。单人 footE 和双视图 dualE 对照 footD，每六帧采集的 14580 组镜头及角色数据一致。双人最终版 pairFinal 与调整前 pairE 共 14456 组数据一致。八关单人录像通过完整解码，45922 帧，含结局和制作人员。录制分段、单帧缓存和临时音轨已清理。交付包复核见 checkE2，八关原比例和宽屏共 16 个视图，资源请求及页面无报错。压缩包内 1599 个清单文件通过 SHA-256 校验。画面为抽查，未遍历所有站位、伤亡及敌人组合。

# 2026-12-15 八关高清版 D

[八关交付包](../output/releases/SuperC-HD-8-D.zip) · [下塔实机](../output/releases/SuperC-HD-8-D-Tower.mp4) · [完整通关](../output/releases/SuperC-HD-8-D-Playthrough.mp4)

第六关用 ossuary-v3.png 将大块肋骨和残骨铺回地面。第七关 nest-v3.png 用于入口、坡道、塔壁、卵壳及孵化囊。HiveForeground 读取原版背景行的图块索引，分别绘制完整、破裂、残缺状态，空格不再绘制。第八关 reactor-v3.png 用于斜坡和压顶通道等近景。保留第七、八关动态远景和原游戏判定。三张新图分别位于本地对应关卡的 preview-b 目录，未提交媒体。

交付版双人切换检查见 assets/candidates/polish-n/checkD，单人八关过关标志、章节和时长见 output/run-hd-b/resultD.json。前四关沿用原录像，后四关以同一输入重录。全片与下塔片段通过解码，压缩包清单 1598 项校验通过。已清理单帧缓存、中间音视频、B 版重复解压目录。重录需在新路径重新生成分段，旧记录的临时帧不再保留。人工抽查不覆盖全部路线与姿态。

2026-12-14 八关高清版 C 更新第六关地面。保留 B 版作为对照。

[交付包](../output/releases/SuperC-HD-8-C.zip) · [双人入口](../assets/candidates/polish-n/checkC/fill6.jpg) · [15 个固定镜头](../assets/candidates/polish-n/nest2.jpg)

用户反馈高清地面的密集小孔引起不适。用 imagegen 重新生成实心骨板和大幅褶皱两种材质，本地文件在 public/hdpack/scenes/stage-6-preview-b 下，分别为 ivory-v2.png、fold-v2.png。素材只在本机和交付包中保留。NestFloor 按世界坐标铺设，保留两侧肋壁、岔路和巢穴入口。OverheadLight 改为采样新地面，骨板不随环境脉冲闪烁。未改游戏数据和判定。

验证记录在 assets/candidates/polish-n。nest2 对照 15 个固定镜头，关闭动态后相隔 120 帧的画面保持一致。checkC 从交付目录进入双人，八关两种显示模式共 16 次截图。第六关两张新图均实际加载，未出现页面或资源错误。压缩包 1595 个清单文件逐项校验通过。视频复用 B 版未改动的片段，以同一单人输入重录第五、六关所在片段，脚本在 output/run-hd-b/joinC.cjs。

# 2026-12-14 八关高清交付版 B

本轮用户追加了第 2、6 关和八关交付版、完整通关视频的要求，覆盖下方历史记录中的对应限制。其余边界保留。优先阅读 REVIEW_SUMMARY_B.md 最新一节。交付目录在 output/releases/SuperC-HD-8-B，双击 START-GAME.cmd。无需修改或覆盖已有 dist。重新构建使用 node scripts/build-hd-delivery.mjs 加全新目录名，需本机 Node 20.14.0 及本地许可证。仅本地交付。

渲染入口为 src/main.ts 和 src/render/SideViewport.ts。高清实战只提供原比例和宽屏拉伸。画面宽度取自可用空间，角色在各自锚点抵消水平缩放。第四关吊架横跨原生列，第三关堡垒核心与两侧墙面分开合成。第 2、6 关进入 OverheadLight，按贴图生成两种亮度遮罩，沿世界坐标运动。仍使用现有 preview-b 图，不连接其他实验入口。

本地测试在 assets/candidates/polish-n。test-review/test-duo 对应 full/joint，depth-review/depth-duo 对应 depth/double，lift-review/lift-duo 对应 shaft/shaft2。portable.mjs 依次接受 solo 或 coop、新证据目录名和交付目录。film.mjs 读取单人 FM2 的同一条输入，按 0 至 6 段各自从开机执行到对应帧，仅输出各自范围。output/run-hd-b/join.cjs 检查总帧数、音频、通关标志并写入章节。已有录制目录须保留，复跑请用新路径。

# 2026-12-14 远景动态补强

TurbineHall 在桥面绘制列车，SideDepth 在远山绘制鸟群、在巢穴绘制发光触须。SideAtmosphere 为第五关云层两端加渐隐。均沿用环境时钟和开关。实机与固定镜头对照见 REVIEW_SUMMARY_B.md 顶部。脚本在 assets/candidates/motion-m，both.mjs 使用该目录旧版渲染文件作对照，run.mjs 回放原版输入。复跑时另用新目录。

# 2026-12-14 停梯与锁屏复测

先看 REVIEW_SUMMARY_B.md 最新一节和 NEXT_B.md。下方旧交接第 2、3 步已执行，保留原记录。新证据在 assets/candidates/relay-l，a、b 是停梯修复前，final1、final2 是第四关单人和双人复测，cliff 是第五关远景展开后的单人复测，other 是全程抽查，tunnel 是第八关压顶中间版本，passage 是再次修正后的版本。复跑脚本时使用独立目录名。第四关用 verify.mjs，单人第五关用 cliff.mjs，第八关用 core.mjs，参数依次为 solo 或 coop、输出目录名。脚本仅保存在本机，浏览器为临时无头验证，退出后不保留服务。

# 2026-12-14 新窗口交接 · 六个侧视关卡

工作区为 Contra2HD 下的 superc-hd，代码基线 main 的 8452736。保留本地未跟踪素材和脚本。进入目录先检查 git status，避免覆盖其他窗口的工作。交接时已有未跟踪的 src/render/Stage1PolishLayer.ts、src/stage1-polish-entry.ts 和 docs/DESIGN_STAGE2_BATCH_2026-12-05.md，均不属于本轮。

## 先做什么

1. 先看下方第四关两次修复记录，再读 [美术规划](HD2D_PLAN_B.md)、[实机记录](REVIEW_SUMMARY_B.md)、[待办](NEXT_B.md)、[项目约定](../AGENTS.md)、[唯一规格](../../docs/魂2_唯一规格_2026-12-05.md) 和 [审计](../../docs/AUDIT_魂2.md) 第 25、26 条。用户后续已授权扩展到 4、5、7、8 关。历史试玩端口不代表当前服务。
2. 从第四关两段升降台交接开始。此前按每 30 帧抽样，切换可能只持续一帧。单人重点逐帧看输入回放索引 36689–36719、38609–38639、39329–39359、43199–43259，索引为候选区间，实际判定按原版状态切换。双人从回放另找事件，不套单人帧号。检查平台缺失、重影、漂浮、侧墙和管线接缝。修复后跑同一段对照。
3. 优先解决第五关锁屏切换。NativeHdRenderer.ts 的 oldCliffArena 在独立滚动时仍回退旧画面。先看 NativeCliffArena.ts 和 CliffPass.ts，分开处理固定地面和移动背景，核对约 53200–54400 帧。不要直接删回退条件。复查坡顶、阶梯及双人落脚。
4. 逐关处理第七关进场骨弓下缘和入战裁边、第八关斜坡端部。回查第一关墙板与炮塔材质、投掷和坡脚，第三关地震全程落脚、远峰断裂、瀑布及植被动态。区分确凿缺陷和待提升的美术效果。
5. 地形连续后继续独立绘制第 5、7、8 关透明中景、前景，并补第 4 关机械细节。相邻屏用 64 原生像素重叠参考，统一世界坐标，留足视差余量。保留动态开关，确保角色和弹体可读。最终按关录制 60 帧实机，覆盖静止、推进、地形事件和 Boss，分别记录已完成与未完成项。

## 已有成果和验收边界

- 第四关入口上下走道及蓝管已按世界坐标连续铺设。见 [原问题同帧](../assets/candidates/depth-j/depth2-f34349.jpg)、[修正后宽屏](../assets/candidates/join-k/corridor-wide34349.jpg)。两段升降和顶层地板已恢复。单人 435、双人 355 个抽样，另有分站输入。绿色像素统计只能排查漏绘，不能证明鞋底和地面贴合。
- 第 4、5、7、8 关均接入新远景。第 4 关另有透明钢架。第 5、7、8 关远景共用三行图集，地形和部分中景仍沿用已有画稿。素材在 public/hdpack/scenes/side-depth-j，来源见 [文件记录](../assets/candidates/depth-j/sources.json)。本地高清媒体不在 Git，优先在当前目录工作。
- 入口代码在 src/main.ts、src/render/NativeHdRenderer.ts 和 NativeStage3ArtPreview.ts。宽屏会把地形背景和角色分开画，必须同时检查 renderWideBackdrop 和角色覆盖路径。HallWalkway.ts 管第四关，SideDepth.ts 管遮罩，SideAtmosphere.ts 管动态。第一、三关另看 FactoryJoins.ts 和 StageAtmosphere.ts。
- 可参考 assets/candidates/join-k 下 ascent.mjs、pair.mjs、split.mjs、overlap.mjs，原版输入位于 output/controller-validation。脚本与媒体仅在本机。新建独立输出目录和文件名，修改脚本的写入路径，保留旧证据。先运行 node node_modules/typescript/bin/tsc --noEmit，再做无头浏览器回放并实际查看截图和录像。遇到 Chrome 沙箱启动失败，按系统流程申请本地无头回放权限。

## 用户约束

保留原版布局、配色、玩法、碰撞、AI、伤害、计时。第 2、6 关不动。public/hdpack/gemini-stage1-audit23 原样保留且不接入。不删除、不移动、不覆盖正式素材或玩家数据。不打包、不另开试玩、不推送、不提交高清媒体。只按路径提交自己的代码、文档及文本证据。文档不加时区。用户希望自主执行，不需要例行进度汇报。继续更新本文件、REVIEW_SUMMARY_B.md 和 NEXT_B.md。

---

# 2026-12-14 第四关升降台与顶层地面

HallWalkway.lift 读取 nativeElevatorBand，顶层使用固定地面。NativeStage3ArtPreview.paint 在角色层之前绘制平台。回放与像素抽查见 REVIEW_SUMMARY_B。

# 2026-12-14 第四关入口平台与竖井接缝

第四关入口统一使用 HallWalkway，宽屏由 NativeStage3ArtPreview.renderWideBackdrop 调用同一套地形绘制。现场对照和范围见 REVIEW_SUMMARY_B。

# 2026-12-14 第四、五、七、八关第一批独立远景

媒体只在本机 public/hdpack/scenes/side-depth-j。来源与文件校验见 assets/candidates/depth-j/sources.json。masks.mjs 从原版抽帧生成四张遮罩，已有同名文件时拒绝覆盖。素材未加载时沿用旧版画面。验收见 REVIEW_SUMMARY_B 开头。

# 2026-12-14 第五关连续洞景与巢穴战斗光照

CliffPass.ts 已取代旧 cliffSky，负责坡顶至锁屏前的洞景和阶梯。SideAtmosphere.ts 负责风机、骨边遮罩与战斗光。后续检查必须包含实际滚动中的彩色缺口。详见 REVIEW_SUMMARY_B。

# 2026-12-13 六个侧视关卡的环境动态

SideAtmosphere 以原版环境时钟生成特效，按远图颜色生成遮罩并在近图前合成。第五关末段由 NativeStage3ArtPreview.cliffSky 统一底图。复核数据见 REVIEW_SUMMARY_B。未打包，未另开试玩。

# 2026-12-13 试玩 5319

FactoryJoins 在世界横坐标 2356 至 2542 内延长上层走道，未移动敌人。NativeStage3ArtPreview 沿断层裁边并按着地状态绘制接触阴影，StageAtmosphere 衔接草沿。验收录像与三组双人边界测试见 [复核记录](REVIEW_SUMMARY_B.md)。保持原版模拟逻辑和正式素材。

# 2026-12-13 出林前的树后瀑布

[试玩 5309](http://127.0.0.1:5309/) · [左旧右新，局部放大](../assets/candidates/falls-f/compare.mp4) · [第三关 60 帧实机](../assets/candidates/falls-f/stage3-cascade.mp4)

StageAtmosphere.karstFalls 绑定林区远景 karst.png 的水口，按 780 × 260 绘制空间定位在 (662, 99.5)。采用与山体一致的横向视差，在树干遮罩前画加速水纹、飞沫和雾，沿用环境动态开关。此处与地震山谷瀑布分开绘制。

原版输入回放至 25244 帧后松开按键。前后两版的 180 帧镜头记录一致。固定镜头时，在 960 × 896 录像中取 (810,342) 起的 14 × 58 水帘区域，去除时间均值后比较相隔两帧的灰度相关性。旧版峰值在零位移，新版峰值在向下 4 个录像像素。全景录像前 8 秒为两次停留，随后跨屏。底部水雾会被近处植被遮住。

# 2026-12-13 坡脚、投弹平台与下沉时的落脚

[试玩 5289](http://127.0.0.1:5289/) · [第一关 35 秒](../assets/candidates/contact-e/stage1-review.mp4) · [第三关深坑 12 秒](../assets/candidates/contact-e/stage3-support.mp4) · [地震六倍慢放，左旧右新](../assets/candidates/contact-e/slow.mp4)

![左旧右新，上排沙袋，下排投弹平台](../assets/candidates/contact-e/compare.jpg)

第一关对照原版选取 40 个时点，从入场至出口。第 1640 帧校正沙袋下方的平路长度和接缝，第 2010 帧延长厂房下墙，将投弹平台上沿移到人物脚下。另修入口墙脚、末段坡下墙板和收回后残留的格栅。40 个时点敌人记录与原版一致，绘制前后模拟器状态一致。录像为六段静音 60 帧回放。仍能看见个别墙板明暗差，尚未逐个姿势核对手与投掷物的衔接。

第三关第 28142 至 28146 帧、第 28157 至 28162 帧，地面图块清空时人物仍短暂着地。根据原版着地标记和人物世界坐标，仅校准相差一至两行的显示高度。深坑路线中 342 帧可见着地的贴图底边对齐显示接触线，独立检查慢放画面。双人窄块复测各 167 帧。未覆盖所有双人分站及边缘状态。第 1、3 关连续回放抽查 125 和 127 帧未发现空白边。

六个侧视关卡的分层、材质、动态和样片顺序见 HD2D_PLAN_B 顶部。其他关卡未改。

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
