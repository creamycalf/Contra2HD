# 2026-12-15 八关高清版 F1

[交付包 F1](../output/releases/SuperC-HD-8-F1.zip) · [通关录像 F](../output/releases/SuperC-HD-8-F-Playthrough.mp4) · [同帧对照](../output/releases/SuperC-HD-8-F-Compare.png)

修整第一关厂区、直升机边缘和无敌期间的角色显示，降低第二关地板亮度。第四关根据原版图块移除已落下的滚筒并调整激光，第五关侧门跟随原版敌人类型 88 的状态。第六关采用本地 bosses/stage-6/skull-f.png，第七、八关采用 scenes/stage-7-preview-b/hive-f.png，均位于 public/hdpack。第七关补首领战地面，卵墙沿用逐格破坏。玩法与判定未改。

F 录像采用软件渲染重录，见 output/run-hd-b/resultSW.json。早期并发录制有缺层，旧 resultF.json 不作为验收依据。F1 在录像版基础上给部分缓存加入 willReadFrequently 提示，未改绘制内容。交付包八关双人原比例与宽屏入口检查见 assets/candidates/polish-n/checkPackF1。1601 个文件通过校验，录像完整解码，人工抽查未遍历全部帧。录制分段与临时截图已清理。

# 2026-12-15 八关高清版 E2

[八关交付包](../output/releases/SuperC-HD-8-E2.zip) · [同帧对照](../output/releases/SuperC-HD-8-E2-Compare.png) · [完整通关](../output/releases/SuperC-HD-8-E2-Playthrough.mp4)

后四关降低地形高光并修正落脚。检查记录及本地素材路径见 HANDOFF_HD2D_B.md 开头。

# 2026-12-15 八关高清版 D

[八关交付包](../output/releases/SuperC-HD-8-D.zip) · [下塔实机](../output/releases/SuperC-HD-8-D-Tower.mp4) · [完整通关](../output/releases/SuperC-HD-8-D-Playthrough.mp4)

第六关用 ossuary-v3.png 将大块肋骨和残骨铺回地面。第七关 nest-v3.png 用于入口、坡道、塔壁、卵壳及孵化囊。HiveForeground 读取原版背景行的图块索引，分别绘制完整、破裂、残缺状态，空格不再绘制。第八关 reactor-v3.png 用于斜坡和压顶通道等近景。保留第七、八关动态远景和原游戏判定。三张新图分别位于本地对应关卡的 preview-b 目录，未提交媒体。

交付版双人切换检查见 assets/candidates/polish-n/checkD，单人八关过关标志、章节和时长见 output/run-hd-b/resultD.json。前四关沿用原录像，后四关以同一输入重录。全片与下塔片段通过解码，压缩包清单 1598 项校验通过。已清理单帧缓存、中间音视频、B 版重复解压目录。重录需在新路径重新生成分段，旧记录的临时帧不再保留。人工抽查不覆盖全部路线与姿态。

2026-12-14 八关高清版 C 更新第六关地面。保留 B 版作为对照。

[交付包](../output/releases/SuperC-HD-8-C.zip) · [双人入口](../assets/candidates/polish-n/checkC/fill6.jpg) · [15 个固定镜头](../assets/candidates/polish-n/nest2.jpg)

用户反馈高清地面的密集小孔引起不适。用 imagegen 重新生成实心骨板和大幅褶皱两种材质，本地文件在 public/hdpack/scenes/stage-6-preview-b 下，分别为 ivory-v2.png、fold-v2.png。素材只在本机和交付包中保留。NestFloor 按世界坐标铺设，保留两侧肋壁、岔路和巢穴入口。OverheadLight 改为采样新地面，骨板不随环境脉冲闪烁。未改游戏数据和判定。

验证记录在 assets/candidates/polish-n。nest2 对照 15 个固定镜头，关闭动态后相隔 120 帧的画面保持一致。checkC 从交付目录进入双人，八关两种显示模式共 16 次截图。第六关两张新图均实际加载，未出现页面或资源错误。压缩包 1595 个清单文件逐项校验通过。视频复用 B 版未改动的片段，以同一单人输入重录第五、六关所在片段，脚本在 output/run-hd-b/joinC.cjs。

# 2026-12-14 八关高清交付版 B

[八关单人通关视频](../output/releases/SuperC-HD-8-B-Playthrough.mp4) · [校验文件](../output/releases/SuperC-HD-8-B.sha256.txt)

单人控制器输入共 91844 帧，从开机连续覆盖八关，八个过关标志齐全，结局阶段 3044 帧。视频按 30 帧每秒输出 45922 帧，1280×720，时长 25 分 30.73 秒。录音取自 JSNES 原声音乐与音效，保调同步，不含额外环境混音。开场、八关和结局共十章，音视频时长一致，FFmpeg 全片解码通过。录制使用同版本渲染代码和原始通关输入，未注入选关与 99 命。实际交付游戏保留选关和 99 命。

[八关交付压缩包](../output/releases/SuperC-HD-8-B.zip) · [第 2、6 关分层动态固定镜头](../assets/candidates/polish-n/layers.mp4) · [双人节选](../assets/candidates/polish-n/wide-coop.mp4)

- 高清版默认宽屏拉伸，可切回原比例。固定游戏可视区 240×224。人物、普通敌人、载具、独立 Boss、勋章按锚点补偿。堡垒、横梁、吊架等与场地对齐的结构跟随地形。FC 原版、分屏对比、菜单与结局保留原比例。
- 第一关接坡和厂墙衔接，第三关远山、支撑和烟雾，第四关风机、排气、停梯与吊架光柱，第五关云雾与锁屏，第七关巢道平台和骨堆延伸，第八关压顶、断层、台阶及关底收边已在渲染侧处理。
- 第 2 关保留 17 张金属场景，第 6 关保留 16 张骨道和巢穴。浏览器实际请求及解压文件 SHA-256 与原候选图逐张相符。重叠区沿相邻图色差较小的位置拼接，两处锁屏房优先整屏。深槽暗光、钢面反射、组织脉动和表层高光独立于角色，骨道降低亮度，人物与敌人补接触阴影。没有改变俯视投影或横移地图。
- 单人 5038、双人 2140 条共有抽帧状态与上一轮一致。第 2、6 关再测单人 844、双人 486 条，第四关再测单人 554、双人 215 条，相机、角色坐标、状态和环境计数均相符。96 次固定镜头检查，关动态后全部稳定，开动态后 94 次有变化，余下两次在原版淡出缓存期。
- 解压核对全部 1593 个清单文件。交付目录单人和解压目录双人分别走八关，两种比例同帧切换，检查暂停、输入、环境开关、声音开关、分屏及原版切换，均无页面错误及资源失败。证据在 assets/candidates/polish-n/package1 和 package2。上述记录属于输入回放、状态比对和画面抽查，未逐帧人工验收所有动作或所有显示设备。

# 2026-12-14 停住镜头看远景

[原速实机，第四关与第五关各五秒](../assets/candidates/motion-m/gameplay.mp4) · [固定镜头，左旧右新，每关六秒](../assets/candidates/motion-m/still-camera.mp4)

实机为单人输入索引 39840–40139 和 53350–53649，960 × 540，静音 60 帧。第四关看管线后方的列车和车灯，第五关看山峰前向左飞的鸟群。固定镜头对照仅绘制环境，分别在第 0、6、12、18 秒切至第四、五、七、八关，第七关看两侧下垂的绿光触须，第八关看紫红光点沿触须向下传播。四关检查关闭动态后固定镜头相隔 120 帧输出相同，开启时同一时刻重复绘制一致。第七、八关本次没有录制带角色的战斗，也未全程检查动态遮挡。

# 2026-12-14 第四关停梯、第五关锁屏和巢穴宽屏

[第四关单人修复前](../assets/candidates/relay-l/solo.jpg) · [同段复测及第五关](../assets/candidates/relay-l/fixed.jpg) · [双人修复前](../assets/candidates/relay-l/duo.jpg) · [双人复测](../assets/candidates/relay-l/pair.jpg)

[第四关单人](../assets/candidates/relay-l/solo.mp4) · [第四关双人](../assets/candidates/relay-l/coop.mp4) · [第五关进入锁屏](../assets/candidates/relay-l/arena.mp4)

三段均为本地 430 × 240、60 帧、静音诊断录像。第四关按手柄回放索引拼接交接短段，第五关连续 53257–53435。帧号均为从零开始的输入索引。

- 第四关停梯时原版将平台转交给地图，高清层曾在 IRQ2 停止后提前撤台。现按世界纵坐标 1600 和 400 保持地面，顶层继续固定在屏幕第 200 行。单人 174 帧、双人 204 帧逐帧复测，保存的原版 JPEG、镜头、扫描带、状态字段及玩家记录与修复前逐帧相同。单人 38633–38644、43210–43250 和双人 44911–44944、49278–49318 共 128 个受测帧补回平台。区间端点是本次取样边界。单人 43251、双人 49319 转顶层。未测所有姿势的鞋底误差。
- 第五关原先在锁屏时切到旧山景，宽屏两侧另有旧画稿。现在按最后的进场位置固定钢板，独立展开背景滚动计数，保留缺图回退。[锁屏前](../assets/candidates/relay-l/lock.jpg) · [新远景及坡顶](../assets/candidates/relay-l/cliffcheck.jpg) · [双人固定地面](../assets/candidates/relay-l/fifth2.jpg)。单人第 53362 帧开始 IRQ11，至 54399 抽到 87 帧。双人 59919–61039 抽到 15 帧，双人录像取样在远景计数调整前。两批中央画面从 192 行起查找红通道均值超过 100 的第一行，均为 202–203。这项检查只测钢板亮边。
- [第七、八关宽屏初查](../assets/candidates/relay-l/rest.jpg) · [接入统一绘制后](../assets/candidates/relay-l/wide.jpg)。第七关抽查 77 帧，进场、骨弓和入战两侧已有连续远景。骨弓下缘及横梁止于原版边界处仍需美术复核。第一、三关各抽查 56、57 帧，只对照中央范围的厂房、投掷平台、坡脚、出林及地震段。未改这两关，未逐姿势核验投掷或逐帧复验地震。
- 第八关第 79999 帧上下坡端与原版仍有局部形状差异。另发现两段压顶的地板跟随顶板移动。现在按原版扫描行定位顶板，首段循环时保持连续地面，第二段保留缺口和半宽支柱，出口随镜头下降，补回终点地板亮边。[中间版本](../assets/candidates/relay-l/tunnel1.jpg) · [修正后](../assets/candidates/relay-l/done.jpg)。单人每 40 帧抽查，共 241 帧，前后两次保存的原版 JPEG 一致。82199–85399 的 81 个样本中，按地面 194 行起的红通道均值区分地面和空隙，跳过 32 像素块两端各 5 列。原版取 13 行阈值 50，高清取 11 行阈值 94。在 12791 个取样点里，两边分类不同的点从 1336 减至 64。颜色分类会受贴图亮度、缩放和人物遮挡影响，不能证明碰撞或全部边缘对齐。压顶材质有重复，出口和双人路线仍需复查。

# 2026-12-14 第四关升降台与顶层地面

[升降台修复前](../assets/candidates/join-k/shaft-f39959.jpg) · [修复后](../assets/candidates/join-k/ascent-f39959.jpg) · [双人分站](../assets/candidates/join-k/split-f43769.jpg) · [顶层](../assets/candidates/join-k/ascent-f43559.jpg) · [检查记录](../assets/candidates/join-k/lift-review.json)

新版预览漏绘了独立滚动的升降台，顶层也缺地板。现在读取原版升降台扫描行位置，复用第 12 号画稿的绿色平台。升降中裁去静态出发平台，进入顶层后按原版画面固定地板。修补两处蓝管错口，清理顶层背景中的残留贴片。未改角色位置、碰撞或时序。

单人回放抽查 435 帧，双人 355 帧。两段升降共抽到 387 帧，顶层共 157 帧。另用双人分开输入测试站位。三条路线保存的 102 张升降或顶层画面中，预期平台中部取 540 × 8 像素检查，绿色占比最低 81.8%。此项检测仅用于排查地板漏绘。未逐帧覆盖全部交接状态，其他墙面与管线细节仍待复核。

# 2026-12-14 第四关入口平台与竖井接缝

[同帧修复前](../assets/candidates/depth-j/depth2-f34349.jpg) · [修复后](../assets/candidates/join-k/corridor-f34349.jpg) · [宽屏](../assets/candidates/join-k/corridor-wide34349.jpg) · [竖井入口](../assets/candidates/join-k/corridor-wide34724.jpg)

旧版在世界横坐标 642 附近切换两张画稿。碰撞面一致，但金属板的斜边深度和蓝管高度不同。HallWalkway 以完整板块铺设入口两层走道，灯管按组安装，风机按原版位置绘制，修正第二组风机取样圆心。宽屏背景也走同一渲染路径。没有移动人物或地形碰撞。

[单人回放](../assets/candidates/join-k/corridor.json) 从入口至竖井抽查 114 帧，无空边报警或页面错误。[重叠检查](../assets/candidates/join-k/overlap.json) 在环境动态开关两种状态下，对相距 64 原生像素的镜头做 24 组对比。平台表面重叠区未见超过 2 级的单通道色差。竖井转角另看截图。未覆盖整段纵向升降及双人路线。

# 2026-12-14 第四、五、七、八关第一批独立远景

[第四关](../assets/candidates/depth-j/depth2-f34349.jpg) · [第五关](../assets/candidates/depth-j/depth2-f52349.jpg) · [第七关](../assets/candidates/depth-j/depth2-7.jpg) · [第八关](../assets/candidates/depth-j/depth2-8.jpg)

新生成工业深井远景、透明钢架管束以及一张三行全景图集。三行分别为冷蓝山谷、青绿骨弓和紫色巢室。SideDepth 按原版各屏生成遮罩，保留已有高清地面、平台和部分管线。第四关额外使用 TurbineHall 独立滚动钢架与微弱灯光。远景开关沿用侧视环境动态，关闭时保留新画面并固定远景位置。第五关锁屏战仍走旧渲染路径。

[固定镜头](../assets/candidates/depth-j/check2.json) 的 84 个画面均有帧差且未新增透明缺口。[单人回放](../assets/candidates/depth-j/depth2.json) 经过八关，在四关分别抽查 87、84、104、64 帧。未触发空边检测或页面错误。第七关进入锁屏区附近仍见水平裁边，第四关部分管线有零碎暗边，第八关需继续处理个别斜坡端部。没有逐屏重画全部地形或验证双人全程。

# 2026-12-14 第五关连续洞景与巢穴战斗光照

[第 52349 帧修正前](../assets/candidates/side-i/pre-f52349.jpg) · [修正后](../assets/candidates/side-i/finish-f52349.jpg) · [坡顶](../assets/candidates/side-i/finish-f51899.jpg) · [最后一级落差](../assets/candidates/side-i/finish-f52979.jpg) · [四关固定镜头](../assets/candidates/side-i/check.json) · [回放](../assets/candidates/side-i/final.json)

旧版第 5 关滚动时曾露出粉色山景。固定画面和纯黑边检测都没有发现这个问题。CliffPass 复用 17 号洞景、9 号厂房和现有平台画稿，分别控制远洞、厂房与游戏地面。根据原版同帧画面核对阶梯，补齐横坐标 1152 至 1250 的平台，统一浅色面板。锁屏战保留独立旧画面，尚未完成洞景与锁屏战的衔接。

第 4 关按 7 张原图的局部坐标配置 12 处旋转叶片，保留轮毂和外框。第 7、8 关扩大骨边遮挡，分别根据敌人类型 81、109 的活动状态调整两侧光色，并在战斗中减少中央粒子。沿用侧视环境动态开关。

固定镜头 84 处均有帧差。单人连续输入经过八关，第 4、5、7、8 关分别抽查 87、84、104、64 帧，无空白边报警。第 5、7、8 关共 50 组 Boss 抽样的关卡、帧序号和状态值与修改前相同。第五关锁屏时预览相机停止更新，因此不拿旧预览坐标与模拟器坐标作比较。最后补齐墙脚和坡底后另跑第五关，抽查 78 帧。未逐帧验证全部平台和双人路线。

# 2026-12-13 六个侧视关卡的环境动态

[第五关修正前](../assets/candidates/side-h/final-5-20.jpg) · [修正后](../assets/candidates/side-h/sky-5-20.jpg) · [逐屏与落脚记录](../assets/candidates/side-h/summary.json) · [连续回放抽查](../assets/candidates/side-h/recheck.json)

第一关末段墙板交界改为十行过渡，墙炮在加载时调暖中间色，保留轮廓和暗槽。第三关沿用现有落脚逻辑，双人原路线和单人提前回踩分别检查 1744、452 个着地样本，覆盖支撑顶面 160、208、224。绘制底边与接触线相差四舍五入到原生像素均为零，不含鞋底透明像素检查。

第四关入口风机、滴水和蒸汽，第五关双速云层，第七关深腔呼吸光与液滴，第八关冷紫脉动和孢子已接入侧视环境开关。第五关 10、11 号图重合区统一底图，15 至 20 号图共用洞景并单独恢复平台。原版锁屏战沿用旧图。第 2、6 关不变。

固定镜头比较第 30、126 个环境帧，四关 20、21、18、25 个画面均有通道差至少 3 的像素，未新增透明缺口。单人输入连续跑过八关，四关抽查 87、46、104、64 帧，未触发空边检测。第五关实机抽查横坐标最大 1261，末段拼图以固定镜头检查。以上不代表全程画质验收。

# 2026-12-13 屋顶站位与双人断口复测

[本地试玩](http://127.0.0.1:5319/) · [第一关 60 帧片段](../assets/candidates/check-g/stage1-roof.mp4) · [第三关 60 帧片段](../assets/candidates/check-g/stage3-ledge.mp4) · [断口左旧右新](../assets/candidates/check-g/compare.mp4) · [测试记录](../assets/candidates/check-g/summary.json)

第一关录像取 1020–1300、1880–2360、2780–3270、7700–8200 四段，共 1750 帧。约 18 秒可看厂房两人站位。将上层走道顶面贴合世界高度 425。抽查左右投掷离手帧，未发现需要移动投掷物的偏差。保留原版角色位置和轨迹。

第三关录像共 460 帧。修整断口岩壁裁边与草沿，接触阴影限制在角色脚下的支撑块。双人回放一人停在横坐标 3982，另一人分别停在 4000、4001、4024。每条路线采集 513 个着地样本，角色绘制底边与支撑面接触线的差值四舍五入至原生像素后均为零。该检查不测鞋底透明像素，也未覆盖全部地震路线。

单人、双人入口及移动测试无页面错误。连续回放进入第四关，第一、三关分别抽查 125、127 帧未发现空白边。两段均为局部实机回放。末段墙板色差、墙炮材质和其他塌陷组合仍待复核。

# 2026-12-13 出林前的树后瀑布

[试玩 5309](http://127.0.0.1:5309/) · [左旧右新，局部放大](../assets/candidates/falls-f/compare.mp4) · [第三关 60 帧实机](../assets/candidates/falls-f/stage3-cascade.mp4)

StageAtmosphere.karstFalls 绑定林区远景 karst.png 的水口，按 780 × 260 绘制空间定位在 (662, 99.5)。采用与山体一致的横向视差，在树干遮罩前画加速水纹、飞沫和雾，沿用环境动态开关。此处与地震山谷瀑布分开绘制。

原版输入回放至 25244 帧后松开按键。前后两版的 180 帧镜头记录一致。固定镜头时，在 960 × 896 录像中取 (810,342) 起的 14 × 58 水帘区域，去除时间均值后比较相隔两帧的灰度相关性。旧版峰值在零位移，新版峰值在向下 4 个录像像素。全景录像前 8 秒为两次停留，随后跨屏。底部水雾会被近处植被遮住。

# 2026-12-13 坡脚、投弹平台与下沉时的落脚

[试玩 5289](http://127.0.0.1:5289/) · [第一关 35 秒](../assets/candidates/contact-e/stage1-review.mp4) · [第三关深坑 12 秒](../assets/candidates/contact-e/stage3-support.mp4) · [地震六倍慢放，左旧右新](../assets/candidates/contact-e/slow.mp4)

![左旧右新，上排沙袋，下排投弹平台](../assets/candidates/contact-e/compare.jpg)

第一关对照原版选取 40 个时点，从入场至出口。第 1640 帧校正沙袋下方的平路长度和接缝，第 2010 帧延长厂房下墙，将投弹平台上沿移到人物脚下。另修入口墙脚、末段坡下墙板和收回后残留的格栅。40 个时点敌人记录与原版一致，绘制前后模拟器状态一致。录像为六段静音 60 帧回放。仍能看见个别墙板明暗差，尚未逐个姿势核对手与投掷物的衔接。

第三关第 28142 至 28146 帧、第 28157 至 28162 帧，地面图块清空时人物仍短暂着地。根据原版着地标记和人物世界坐标，仅校准相差一至两行的显示高度。深坑路线中 342 帧可见着地的贴图底边对齐显示接触线，独立检查慢放画面。双人窄块复测各 167 帧。未覆盖所有双人分站及边缘状态。第 1、3 关连续回放抽查 125 和 127 帧未发现空白边。

# 2026-12-13 厂区坡道、断崖和双人回踩

[试玩 5262](http://127.0.0.1:5262/) · [第一关两段坡道](../assets/candidates/repair-d/stage1-deck.mp4) · [第三关远山断裂](../assets/candidates/repair-d/stage3-ridge.mp4) · [双人回踩窄块](../assets/candidates/repair-d/stage3-two.mp4)

三段为静音 60 帧回放节选，分别 1160、1140、460 帧。第一关第 7 秒看坡顶过渡，之后看厂房左墙和后坡下方。厂房沿用 009 右侧墙体局部镜像补齐，撤下 006 接片，原文件保留。坡道下方部分板缝和亮度差仍可见。五张接片与来源逐字节一致，亮度统计见 repair-d/tones.json。墙炮新版平均亮度 91.99，上一版 136.30，未自行放宽色调验收标准。

第三关调整远山断口宽度、边缘细节和受光，保留原版塌方触发。双人连续回放各有 872 帧可见着地。另从双人完整回放第 35755 帧后两人向左 39 帧再松开，各测得 167 帧站在顶行 192 的 32 像素窄块，绘制底边相对接触线最大误差为 0 原生像素。测量对象为贴图底边。录像为便于观察将两人向左时长改为 47 与 27 帧。未逐一覆盖全部岩块、姿势和其他双人路线。

# 2026-12-13 第 3 关地震落脚二次校准

[试玩 5248](http://127.0.0.1:5248/) · [固定平台六倍慢放，左旧右新](../assets/candidates/foliage-c/feet.mp4) · [瀑布前重生实机](../assets/candidates/foliage-c/stage3-boots.mp4) · [回踩实机](../assets/candidates/foliage-c/stage3-walk.mp4)

前次静态偏移修正未消除镜头震动时人物和平台的相位差。第 28470 至 28493 帧，世界横坐标 4184，原人物画面底边在 182 到 186 之间变化，平台接触线为 184。现在仅对已确认着地且相差不超过 2 原生像素的玩家绘制位置进行校准。不修改游戏状态、跳跃或坠落。旧端口仍缓存旧版。

两条路线用 Canvas 绘制变换测量主角贴图底边。地面顶行 160 的 682 帧及 176 的 302 帧均对齐顶行加 8。仅覆盖可见着地姿势，非逐像素鞋底检测，未验证全部窄块或双人。

# 2026-12-13 第 3 关回踩塌方平台、树冠与山裂

[试玩 5241](http://127.0.0.1:5241/) · [落脚同帧对比，左旧右新](../assets/candidates/foliage-c/compare.mp4) · [林地、跑动与游泳](../assets/candidates/foliage-c/stage3-grove.mp4) · [地震全段](../assets/candidates/foliage-c/stage3-valley.mp4)

![回踩平台，同帧左旧右新](../assets/candidates/foliage-c/compare.jpg)

对比片第 7 秒看靴底，以及瀑布两侧的裂面。林地片头停止输入，敌人仍会攻击，随后是跑动和游泳。地震片从约 2.6 秒开始看瀑布右侧，再看左侧和远峰。三段均为无声 60 帧实机节选，分别 500、780、1140 帧。

已核对回踩路线的 500 帧人物、相机和岩块状态，改前改后相同。地震正常跑动路线记录 15 次断裂。单人和双人入口测试无页面错误，连续回放至第 4 关入口，第 3 关抽查 127 帧未发现空白边。尚未逐块验证全部人物姿势和双人落脚，山体裂面部分棱角仍明显。树冠和草地采用分区动画，底图中的每一片叶子、远处树影没有单独拆分。

# 2026-12-13 厂区接缝、硝烟与山体断裂

[试玩 5231](http://127.0.0.1:5231/) · [第 1 关 32 秒](../assets/candidates/fault-b/storm.mp4) · [第 3 关 19 秒](../assets/candidates/fault-b/stage3-crest.mp4) · [同帧对比，左旧右新](../assets/candidates/fault-b/compare.mp4)

第 1 关依次看开场烟带、第一道坡、厂房钢架、墙炮和后段坡脚。第 20 秒起看墙炮。第 3 关第 2.6 秒开始看瀑布左侧，第 9 秒以后看后方主峰。六处断口分别由第 1、3、5、7、10、13 次塌方触发，震动停止后仍保留。远山使用原画局部位移、裂面遮罩和尘石，部分裂口仍显线状。

两段为 960 × 896、60 帧每秒的控制器回放节选，分别 1930 和 1140 帧。第一段仅附环境雷声，第二段静音。第 1、3 关单人 16:9 及双人 16:10 入口实测无页面错误，连续回放到第 4 关入口，分别抽取 125、127 帧，未发现空白边。抽查不能排除局部错位。后段坡下墙面仍有拉伸，厂房左缘有色差。七张图通过密度检查，色调证据待补，本轮未做全关逐帧验收。

# 2026-12-13 原版墙炮校正与雷雨、地震复拍

[试玩 5226](http://127.0.0.1:5226/) · [第 1 关 17 秒](../assets/candidates/storm-b/fc/storm.mp4) · [第 3 关 28 秒](../assets/candidates/storm-b/fc/valley/stage3-depth.mp4) · [地震左旧右新 13 秒](../assets/candidates/storm-b/fc/valley/quake-compare.mp4)

![第 3100 帧左原版右高清](../assets/candidates/storm-b/fc/compare.jpg)

按本地 ROM 的 9 个时点复核，墙炮在第 3100 帧可见区域约 32 × 48。原先把两个模块共 64 行都用于显示。现从第 16 行开始绘制，恢复浅色拱罩、左侧短管、右侧深格栅和斜底，撤下红色机头候选。新稿对照原画重绘，未逐像素验收。

第 1 关约 1 秒有闪电，9.5 秒进入墙炮段。音轨仅含按实机装饰帧合成的雷声，没有录入原版音乐。第 3 关前 4 秒可查看树冠，9 秒起进入地震路段。保留静态后层，前层叶丛围绕树干支点旋转，移除分条剪切。远山与瀑布位移加强，远崖落尘错时，近景岩面和碎石随原塌陷联动。第 3 关录像及对比片无声，均为 60 帧选段。

单人和双人开局、环境开关及单人连续进入第 4 关通过，抽检 252 帧未检出整条黑边。未验证全部姿势和双人全流程。叶丛仍复用一张独立图，色调和树冠疏密待复核。

---

# 2026-12-13 月夜远景、河流与地震联动

[本轮试玩](http://127.0.0.1:5217/) · [23 秒同帧对比，左旧右新](../assets/candidates/moon-b/review/linked/final/comparison.mp4) · [第 1 关 19.5 秒](../assets/candidates/moon-b/review/stage1-depth.mp4) · [第 3 关 28 秒](../assets/candidates/moon-b/review/linked/final/stage3-depth.mp4)

三段为无声 60 帧实机选段。对比片从开场开始，4.5 秒进入墙炮，9 秒游泳，14 秒进入地震路段。单独第 3 关片从 9 秒进入地震路段，包含 15 处塌陷。两关片头各有 4 秒松开手柄展示。

![绳降与工业城](../assets/candidates/moon-b/review/linked/final/game-305-occlusion.png)
![墙炮](../assets/candidates/moon-b/review/linked/final/game-3100-occlusion.png)
![泳姿与河面](../assets/candidates/moon-b/review/linked/5.7.jpg)
![震动与碎石](../assets/candidates/moon-b/review/linked/final/quake.jpg)

- 以用户截图为参考重绘墙炮，补接触阴影。月夜工业城、丛林雾谷为新底板，保留原有场景位置和遮挡。水流在登记的水域内分带采样并叠加波峰，岸边固定。
- 同一原版塌陷事件驱动阻尼震动，远山、瀑布水雾、岩面、裂口、前景碎石与扬尘分别响应。脚下接触线不额外平移。未改模拟器、原版抖动、伤害或输入。保留环境开关。
- [回放](../assets/candidates/moon-b/review/linked/final/runtime-verification.json)的 11 处检查未发现状态写入和页面错误。[连续抽查](../assets/candidates/moon-b/review/linked/final/sweep.json)覆盖两关 252 帧，进入第 4 关，未检出整条黑边。16:9 单人及 16:10 双人仅验证开局。三张新图密度与透明度检查通过，色调待确认。
- 尚未终验。林内部分树冠和树干衔接、工业旧底板局部残影、岩块直边和水面周期纹理可能仍可见。震动由二维分层渲染，未改地形物理。旧录像保留供复核。

---

# 2026-12-13 工业远景与丛林支点试玩

[本轮开发版](http://127.0.0.1:5203/) · [第 1 关 37.5 秒](../assets/candidates/horizon-b/final/stage1-depth.mp4) · [第 3 关 45.5 秒](../assets/candidates/horizon-b/final/stage3-depth.mp4)

选择第 1 或第 3 关，开启新图和「1、3 关环境动态」。旧 5178 与 dist 沿用上一版。两段均为 960 × 896、60 帧、无声的手柄输入选段，开头各有 2.5 秒松开手柄的环境展示。每个模拟帧采一张，切换路线重新从开机回放。

| 关卡 | 录像定位 | 逐屏检查 |
| --- | --- | --- |
| 1 | 2.5 秒下绳，12.5 秒斜坡，16.5 秒墙炮，23.5 秒直升机，28.5 秒起退场和出口 | [20 屏](../assets/candidates/horizon-b/final/verify/stage1.jpg) · [斜坡下沿复拍](../assets/candidates/horizon-b/final/fixed.jpg) |
| 3 | 8.5 秒入水，13.5 秒桥及机械 Boss，24.5 秒塌陷，33.5 秒要塞升起，39.5 秒爆炸 | [26 屏](../assets/candidates/horizon-b/final/verify/stage3.jpg) · [游泳和树上敌人](../assets/candidates/horizon-b/final/verify/swim-24180-occlusion.png) |

![厂区](../assets/candidates/horizon-b/final/verify/game-865-occlusion.png)
![丛林游泳](../assets/candidates/horizon-b/final/verify/swim-24180-occlusion.png)
![机械 Boss](../assets/candidates/horizon-b/final/verify/game-26400-occlusion.png)
![地震断口](../assets/candidates/horizon-b/final/verify/game-28194-occlusion.png)

第 1 关新增工业全景、烟柱、塔灯、扫光、风机和浮尘。第一段斜坡下沿曾露出旧墙面，已用同图集中等比例的检修墙补齐并复拍。第 3 关接入透明树冠及支点，增加草叶、藤蔓、落叶、林雾、泳姿涟漪和塌陷碎屑。沿用原山谷、瀑布、桥、地震块及 Boss 画稿。

[65 处截图记录](../assets/candidates/horizon-b/final/verify/runtime-verification.json)和[11 处水域检查](../assets/candidates/horizon-b/final/verify/swim.json)未发现页面错误或渲染修改模拟器状态。[连续回放](../assets/candidates/horizon-b/final/verify/sweep.json)进入第 4 关，抽检 252 帧未检出整条黑边。[单人](../assets/candidates/horizon-b/final/verify/playable.json)与[双人](../assets/candidates/horizon-b/final/verify/duo.json)仅验证开局、移动、开关和命数。录像以抽帧及重点画面复核。

**画质终验仍待完成。** 新远景密度 2.2625，色调待确认。工业天空与城市共用一张新底板，固定建筑通过旧图集遮罩保留。局部旧云和细小轮廓仍需精修。两关未逐屏重新生成完整六层。林内树干和远林尚未完全分离，塌陷仍可见原版直立块形。跑步、桥面、斜坡脚底误差和全部 Boss 遮挡组合未逐帧量测。双人全流程未验。[第 1 关灰度](../assets/candidates/horizon-b/final/verify/gray1.jpg)与[第 3 关灰度](../assets/candidates/horizon-b/final/verify/gray3.jpg)缩览中，部分敌兵与草地或混凝土的亮度接近，需继续改善轮廓对比。

---

# 第 1、3 关动态试玩

[本地试玩](http://127.0.0.1:5178/) · [第 1 关 30 秒](../assets/candidates/stage13-depth/stage1-depth.mp4) · [第 3 关 43 秒](../assets/candidates/stage13-depth/stage3-depth.mp4) · [八关画质与动态方案](../docs/HD2D_PLAN_B.md)

两段均为单人实机片段，960 × 896、60 帧、无声。每个模拟帧采一张画面。第 3 关含单独游泳路线。开启新图后用「1、3 关环境动态」对比，系统减少动画时默认关闭。

第 1 关保留下绳，修正落地命数与炮台边缘识别，恢复原版跑步跨步节奏，工业夜景新增云烟。第 3 关调整游泳水线和树冠遮挡，修正机械 Boss 腹部绿块、地震裂缝和要塞右缘。新山谷底图在林外慢速滚动，瀑布、云雾、水面和树冠分别运动。

![第 1 关工业区](../assets/candidates/stage13-depth/game-865-occlusion.png)
![第 3 关游泳与树上敌人](../assets/candidates/stage13-depth/swim-24180-occlusion.png)
![第 3 关机械 Boss](../assets/candidates/stage13-depth/game-26400-occlusion.png)
![第 3 关瀑布与塌陷](../assets/candidates/stage13-depth/game-28194-occlusion.png)

实际页面 16:9 单人、16:10 双人均通过选关、1P 右移、环境开关和初始命数检查。原版手柄输入连续跑到第 4 关。第 1、3 关共抽检 252 帧，未检出整条黑边，单帧近白像素比例最高约 0.133%。另有 36 个场景和 11 个入水路线检查点。局部接缝、双人全流程和所有过渡姿势仍需核验。部分物件保留原版像素。

---

# 第1／3关问题复核与新录像（2026-12-13）

[第1关实机审看片（约52秒，60帧，无声）](../assets/candidates/stage13-runtime-repair/stage1-review.mp4) · [第3关实机审看片（约69秒，60帧，无声）](../assets/candidates/stage13-runtime-repair/stage3-review.mp4)。两段均为本轮实际渲染与原版输入回放，第3关另含释放跳跃后的真实游泳（306个游泳模拟帧）。录制负载造成的墙钟延时已按模拟帧数校正，未生成插帧。

本轮修正：第1关启动不再快进到可操作状态，保留直升机、绳索和下降；绳索与旧云层分开绘制。原版六阶段跑步中重复使用的横向过渡帧，按原版阶段绑定现有独立姿势，移动速度和动作计时不变；新六姿势画稿衔接未通过，未安装。第1关墙炮补高清本体，按原版动态背景块定位和去重。第1／3关已识别的背景炮台无法匹配完整高清姿势时保留原版当帧显示，避免被新地图抹掉；完整匹配不再被重复证据误判为空。第3关塌陷处扩大旧画面清除范围，保留真实岩块、碎石与固定Boss地面。

![实际开场：直升机、绳索及主角下降](../assets/candidates/stage13-runtime-repair/game-400-occlusion.png)

![实际游戏中的高清墙炮](../assets/candidates/stage13-runtime-repair/game-3434-occlusion.png)

核查：36处整关回放＋13处最终专项回放无页面错误，渲染前后模拟器状态一致；启动页面实测经过下降再进入可操作状态，类型检查和本地网页构建通过。启动从原版第290帧进入展示，旧实现直到第438帧才交还显示。未匹配的炮台过渡姿势仍使用原版图；跑步连贯度及全部贴图接缝仍需结合录像审看，不宣称所有姿势和所有接缝均已终验。

本地试玩已更新。其他关素材、gemini-stage1-audit23旧批次保持原样；未推送、未打正式包、未删移文件，媒体仅留本地。下方为历史记录。

---

# 第1关整关高清重制：已安装，可玩审看（2026-12-12）

本节为当前交付，下方保留历史记录。正常关卡000～017及击败Boss后的018/019出口视口，共20屏已接入本地试玩。按原版浅色混凝土、红钢架、银管和黑紫夜空重绘，增加粗糙石材、磨损金属和远处厂房、烟囱、起重机。透明近景与独立远景采用同一世界坐标，20屏叠合与登记整图一致。

[打开本地试玩](http://127.0.0.1:5178)，选第1关后开始；新图默认开启，可用“FC 原版／高清画面”比较。[快速实机录像（约54秒，无声）](../assets/candidates/stage1-night-material/stage1-remaster-complete-review.mp4) · [完整实机录像（约3分17秒，无声）](../assets/candidates/stage1-night-material/stage1-remaster-complete.mp4)。录像来自原版开机输入回放，覆盖开场、厂区、斜坡、坑道、直升机Boss及爆炸、进入出口。

![原版／此前接入版本／本次高清重制](../assets/candidates/stage1-night-material/installed-original-old-new.jpg)

![第一关带敌人实际游戏画面](../assets/candidates/stage1-night-material/game-673-occlusion.png)

![Boss战与独立固定地面](../assets/candidates/stage1-night-material/game-9500-occlusion.png)

本轮修正：第1关使用完整场景合成；角色与场景共用原版坐标，站立脚底重新对齐；直升机Boss的独立卷轴和固定坑底按真实IRQ扫描行分别绘制，旋翼透明区不再露出旧日景；补齐两屏出口及地面下沿；清掉画进场景的白线、紫色残影和空中横条。

核查：类型检查、本地网页构建、30处原版输入回放和启动页面均通过，页面错误0，截图渲染前后模拟器状态一致。近景发布密度5／原生像素；20屏分层叠合逐像素一致。完整美术终验尚未通过：20项门禁为needs-evidence，缺独立可见落脚分割及用户配色认可，不宣称所有动作落脚误差均≤1像素。未采样的地面下沿保留原有高清材质，侧边未扩画，视差未启用。

[全关缩览](../assets/candidates/stage1-night-material/full-stage-contact.jpg) · [最终录像抽帧](../assets/candidates/stage1-night-material/complete-video-review-contact.jpg) · [核查记录](../assets/candidates/stage1-night-material/delivery-evidence.json)。第3关沿用本轮之前的修复成果，其他关素材未改；gemini-stage1-audit23旧批次原样保留、未接入。未推送、未打正式包，未删除或移动文件，图片与录像仅留本地。

---

# 第1关厂区远景与分层候选

001保留浅色墙、红钢架与银管，钢架后分出黑紫天空、远城轮廓、烟囱、起重机和仓库。透明近景叠独立远景后的效果见下图。

![第1关001分层重叠预览](../assets/candidates/stage1-night-material/001-layered-factory-preview.png)

002按自己的原版构图重绘并保留同一远景风格。001与002真实相交区域为48×194原生像素，第二屏相机低30像素，后续按世界坐标检查接缝。当前两屏为画稿候选，精确轮廓和接缝尚未通过校对，试玩仍使用现用第1关画稿。

---

# 第3关整体修复复拍

当前试玩版已更新。地震的32/64原生像素岩块换成独立透明画稿，带破裂侧壁、岩缝、根系和掉落碎石。图块分次写入时保留上一次确认的塌陷状态。堡垒地面用避开透明右缘的一次连续绘制补齐。录像抽查中，脚下地面保留到出土后，原来的右侧地面竖线已不见。

[本轮实机录像（53秒，无声）](../assets/candidates/stage3-audit26-reference/stage3-repaired-current.mp4)涵盖树林、桥面、机械蜘蛛、地震、堡垒上升和爆炸、真实游泳。回放记录含322个碎石绘制帧和306个游泳模拟帧，页面错误为0。两种宽屏比例的开关通过本地构建页面检查。机械蜘蛛所有遮挡组合仍没有逐帧验收。

![地震断裂侧壁](../assets/candidates/stage3-audit26-reference/repaired-fracture.jpg)

![堡垒与连续地面](../assets/candidates/stage3-audit26-reference/repaired-fortress-edge.jpg)

---

# 第1关原版风格转2.5D：新代表屏候选

![原版与新风格对照](../assets/candidates/stage1-night-material/001-original-style-comparison.jpg)

保留浅色墙体、红钢架、银管和黑紫底色，仅增强材质、厚度、侧面阴影与边缘受光。新001未校准拆层、未接入；前两张暗色写实工地稿不作为全关风格。下方第3关自查为当前未通过结论，仍须处理。

---

# 视频自查结论：未通过，不能按“已修复”交付

已对33.9秒实际录像拆帧检查。此前根据构建/少量截图作出的“已修复”结论过早，本段为当前结论。

| 用户指出的问题 | 视频里实际看到的结果 |
|---|---|
| 草地/土层接缝 | 深褐色长条减弱，但草根材质仍在过渡处换样，未通过 |
| 地震像剪贴图 | 仍然是矩形岩柱，断面装饰和碎石缺少明显表现，未通过 |
| 关底细竖线 | 地面已保留，右侧接边仍可见，未通过 |
| 机器绿紫残片 | 抽查姿势本体连贯，但不能证明所有帧均无残片，待专项检查 |
| 桥上落脚、游泳错位 | 这段录像没有覆盖对应状态，不能据此验收 |

![视频自查抽帧](../assets/candidates/stage3-audit26-reference/self-review/remaining-issues.jpg)

后续修法：地震采用与原版32/64像素块对应的完整断裂岩体正面/侧壁，不再只给矩形切口贴窄条；碎石落尘必须在连续录像中可见且不盖住危险物。关底在同一张地面源图补齐右边界，取消额外采样条拼接。桥上跑步和真实游泳另录对应动作，机器覆盖全部九姿势和原版前后遮挡状态。

第1关此前001/002暗色写实工地候选不作为已定风格。新方向保留原版浅色墙体、红钢架、银色管道和黑底紫红云层，以现代2.5D材质、厚度、侧面阴影重绘。先纠正001代表屏，不直接用旧候选铺全关；原素材和gemini-stage1-audit23保留不动。

---

# 最新复拍：池岸土层过渡、机械遮挡与地震碎石

已撤掉单独贴上的土层长条，改用完整草地—根系—土壤画稿，并在池岸过渡区衔接原地面。地震复用原版塌陷触发的独立碎石/落尘特效，裂缝断面不改变碰撞。机械蜘蛛的背景优先级原版精灵不再挖穿高清本体。关底补边采样位置已调整，减少竖线；这些改动仍以实际试玩画面审看为准。

[当前第3关实机录像（无声）](../assets/candidates/stage3-audit26-reference/stage3-review-coherent-ground.mp4)

![池岸过渡复拍](../assets/candidates/stage3-audit26-reference/coherent-transition-review.jpg)

第1关已另开候选目录 `assets/candidates/stage1-night-material`：首段工地001、002新材质稿已生成，002使用前屏64原生像素输入。新稿未接入，尚未拆层/逐屏几何验收；本次没有修改第1关现用清单，也没有接入或改动 `public/hdpack/gemini-stage1-audit23`。

---

# 第3关：脚掌统一、落脚与地面补画

机械足下方不需要夸张的底座。旧高清九姿势有的画成厚脚台、有的连脚掌都省了，设计不统一。本轮统一改成克制的小型机械脚掌，抬腿/后腿也保留；保留旧图，仅第3关试玩加载新九帧。

![九姿势统一脚掌](../assets/candidates/stage3-audit26-reference/spider-consistent-feet-review.jpg)

![游戏内机械蜘蛛行走](../assets/candidates/stage3-audit26-reference/ground-repair-26700.png)

另外，按用户前一条五张截图处理：修正落地脚底偏移；森林近景草沿向原版落脚线对齐并在底部补实土层；塌陷边缘增加独立破岩断面透明图；关底原裁切缺掉的右侧地面补到原生视野边界。未增加碰撞或可站立区域。断面仍是试画效果，不能视为真实破坏效果终验。

![桥面落脚复拍](../assets/candidates/stage3-audit26-reference/ground-repair-25885.png)

![森林土层](../assets/candidates/stage3-audit26-reference/ground-repair-22100.png)

原版输入回放8处复拍，0页面错误，渲染前后模拟器状态不变；类型检查与本地网页构建通过。宽屏按钮已在16:9和16:10分别开关检查，0页面错误，默认关闭。dist已更新，刷新后可试玩。

---

# 第3关宽屏效果切换

顶部新增“第3关宽屏：关/开”按钮，默认关闭。关闭保留原版可玩视野及两侧深色边；开启把同一场景横向铺满当前16:9或16:10画面，并对高清角色宽度作反向补偿，使人物保持等比。不会增加侧边地图、敌人出生范围或可玩区域，其他关显示方式不变。

切换无需重开游戏；本地dist已更新。此项用于比较铺满效果，不是扩展原版模拟器视野的方案。

---

# 第3关：纠正游泳比例、塌陷贴图与Boss出土坐标

本轮替代上一轮的按列平移修法。上轮“已修复”的结论过早，用户截图指出的问题有效。

- 游泳：保留画稿自身已标定的身体边界，不再用包含水花的33像素原版合并框拉伸19像素高清姿势；移除水兵额外半身裁切。主角与敌人共用原版身体原点水线。真实游泳检查为surface=4、code=37，截图如下。
- 地震：删除按首个碰撞图块估计高度的代码。草沿本来就可能不带碰撞，旧算法误判为空。改用已有的原版PPU塌陷块解析器，校验整块实际图块及相位，再绘制完整下沉岩块；覆盖草沿边缘，处理跨两个屏源图的64像素塌陷块。台阶和缺口仍遵循原版，不改碰撞。
- Boss：独立读取堡垒IRQ地面起点、地面X滚动和原始地形行，Boss上升不再带走脚下地面。落地角色按原版身体原点+16像素的脚底线对齐，避免画稿边界令脚陷进地面。

![真实游泳姿势](../assets/candidates/stage3-audit26-reference/swimming-alignment-fixed.png)

[本轮地震与Boss出土录像](../assets/candidates/stage3-audit26-reference/stage3-native-corrected-final.mp4)（无声；最终微调脚底线另以截图为准）。

![Boss出土阶段](../assets/candidates/stage3-audit26-reference/native-corrected-29100.png)

类型检查、本地网页构建、原版塌陷解析器正反例及堡垒分屏边界测试通过。实机截图渲染前后模拟器状态不变、0页面错误。新版已复制到本地dist，旧素材与构建资源保留，未推送、未打正式包、未删移文件。这里记录本轮已检查范围，不替代其余敌人/机器/Boss所有状态的最终验收。

---

# 第3关接入修复：显示边界、水中姿势、地震地形

本轮按用户反馈修复，仅影响第3关。下面的修复状态优先于历史记录。

1. 第3关停用只含静态地图的宽屏侧边，使用完整原版可玩视野，两侧留深色边。原版只在原生窗口激活和显示实体，不能用额外的空地图冒充可玩范围。这修正了实体在宽屏中途出现/消失的明显边界问题；不擅自扩展AI或出生范围。
2. 水中主角和水兵采用各自原版姿势的精灵边界；主角水中姿势包含下方水花精灵，高清身体不能延伸占用水花区域。水面裁切按原版身体原点执行。专门用原版输入走到池边后松开跳跃，验证真实游泳状态surface=4、code=37。
3. 地震段的新地面读取当帧PPU显示的实体地形行，跟随下沉和缺口；保留原版0/2像素相机抖动。静态地图不再盖回已塌陷地面。未写入或改动碰撞、AI、时序。

[桥、地震与Boss实机复拍录像](../assets/candidates/stage3-audit26-reference/stage3-fixes-review.mp4)（无声；分段回放）。最终水中裁切另见下图，录像中的入水跳跃不能作为游泳验收。

![实际游泳姿势对齐](../assets/candidates/stage3-audit26-reference/swimming-alignment-fixed.png)

![地震段下沉与缺口](../assets/candidates/stage3-audit26-reference/quake-fixed-preview.jpg)

类型检查、本地网页构建通过；原版输入复拍0页面错误，另做真实游泳状态检查。此轮是接入修复，尚不宣称所有机器/Boss逐状态最终验收完成；实体识别的个别状态仍需试玩审看。原素材和旧构建资源均保留，不推送、不打正式包、不删移文件。

---

# 第3关材质重绘：26屏已接入本地游戏

实机录像：[播放第3关新地图试玩（约44秒，无声）](../assets/candidates/stage3-audit26-reference/stage3-playable-review.mp4)。包含树林、水池、桥、岩台、Boss五段实际输入回放。

按用户提供的材质参考完成000～025。保留原版棕榈林、水池、桥和岩台布局，以细草叶、纤维树皮、苔藓和粗糙岩面表现体积；夜空、远林和山谷保持深色。参考图中的雪山、海岸和强光束没有搬进关卡。

下面是本次实际安装稿；此段取代下方历史记录中的“两屏待确认”和“进行中”。

## 010水池：原版 / 11-28段图 / 新图

![010三图对照](../assets/candidates/stage3-audit26-reference/010-comparison.png)

![010实际游戏截图，含水中敌人](../assets/candidates/stage3-audit26-reference/game-24168-occlusion.png)

## 017桥：原版 / 11-28段图 / 新图

![017三图对照](../assets/candidates/stage3-audit26-reference/017-comparison.png)

![017实际游戏截图，含敌人和子弹](../assets/candidates/stage3-audit26-reference/game-25885-occlusion.png)

## 全关与分层

![全关连续地图缩览](../assets/candidates/stage3-audit26-reference/world-review.jpg)

![树林、水池、桥、岩台及Boss实际游戏截图](../assets/candidates/stage3-audit26-reference/game-review.jpg)

26屏均保存背景底板、透明近景地面平台、透明树冠及支点、白色水面遮罩；原版没有对应元素的屏保留空层。全部从同一世界分层图裁回，逐像素重叠合成与整图一致。示例：[010分层清单](../assets/candidates/stage3-audit26-reference/010-layers.json)、[017分层清单](../assets/candidates/stage3-audit26-reference/017-layers.json)。树冠和水面动画本次未启用。

逐屏生成时使用前屏64原生像素及原版相邻上下文；原版重复屏复用对应画稿。平台保持原版轮廓，远景重叠区作柔和衔接，近景采用硬接缝避免双重轮廓。导出密度5倍，运行时图集最大边2052像素。没有绘制宽屏侧边扩展。

## 接入与验证

已更新第3关预览清单及本地dist，原启动方式不变：工程目录运行 `npm start`，选择第3关。旧网页需要刷新。“新图”开关可切回原版。

- TypeScript检查、Vite本地网页构建通过；构建到新目录后复制更新，旧文件保留。
- 从开机原版输入回放一次，覆盖树林、水池、桥、岩台、Boss及退场，共15处实机截图；0页面错误，全部渲染前后模拟器状态一致。实际加载26屏、26图集块、5张水面遮罩。
- 水中敌人按原版状态遮挡下半身；敌人夜景提亮仅作用于此版第3关。AI、碰撞、伤害和计时不变。
- 美术门禁审计：26屏尺寸密度检查通过、0失败；色调认可和独立精确落脚证据仍为待验，不能把试玩接入当成最终几何验收。[回放记录](../assets/candidates/stage3-audit26-reference/verification-occlusion.json)、[门禁摘要](../assets/candidates/stage3-audit26-reference/art-gate-summary.json)。

踩坑清单：已核对。动态效果和精确几何终验保留为后续项。其他关及 `public/hdpack/gemini-stage1-audit23` 原样保留；未推送、未打正式包、未删除或移动文件。

---

# 第3关：按用户参考图重绘全关（进行中）

用户已授权全关生成并接入。原版决定布局与夜景，用户提供的图片决定手绘2.5D材质；旧塑料感样片不再作为风格基准。

当前000~007独立层候选已生成，010为新风格整图参考；尚未全关完成、尚未安装。以下是候选，接缝与游戏内效果将在全关素材齐后检查。

![010新风格参考](../assets/candidates/stage3-audit26-reference/010-style-master-thumb.png)

![000~007分层候选](../assets/candidates/stage3-audit26-reference/opening-eight-candidates.jpg)

原始参考：[用户材质图片](../assets/candidates/stage3-audit26-reference/user-material-reference.png)。素材与生成约束保存在同目录，其他关及第1关分块未动。

---

# 第3关夜间两屏样片 — 2026-12-10

继续复核：水下敌人遮挡已修正，截图已更新；全关铺开范围仍待用户确认。

状态：候选，等待用户审看；仅010水池、017桥，未铺全关、未接入正式游戏清单。
已按用户指出的“没有远景”重做底板：010树干后有分层远林，017桥后有深谷、山脊与远林，保留深蓝黑夜色。

## 010水池

![原版 / 11-28段图 / 夜间新图](../assets/candidates/stage3-audit26-night/010-comparison-v3.png)

![010带玩家和敌人的游戏回放截图](../assets/candidates/stage3-audit26-night/game-24168-occlusion.png)

![010灰度缩小检查](../assets/candidates/stage3-audit26-night/010-game-gray-occlusion.png)

## 017桥

![原版 / 11-28段图 / 夜间新图](../assets/candidates/stage3-audit26-night/017-comparison-v3.png)

![017带玩家、敌人和子弹的游戏回放截图](../assets/candidates/stage3-audit26-night/game-25885-occlusion.png)

![017灰度缩小检查](../assets/candidates/stage3-audit26-night/017-game-gray-occlusion.png)

## 分层与范围

- 每屏分别提供背景底板、透明近景、透明树冠、水面遮罩；文件及支点见[010分层清单](../assets/candidates/stage3-audit26-night/010-layers-v3.json)、[017分层清单](../assets/candidates/stage3-audit26-night/017-layers-v3.json)。017原版无树冠和水面，对应透明空层、黑遮罩。
- 整图由独立层叠合得到，重合检查一致。近景源图1298×1212，对应240×224原生视野；统一导出1200×1120。底板从带左右各64原生像素上下文的368×224范围生成，源图约1606×979。近景清晰度重试单独生成。
- 两屏不相邻，各自参考相邻64像素上下文；未生成其间其他屏，不宣称已经验证全关连接。没有宽屏侧边图。
- 截图是原版输入回放至24168、25885帧，在临时审阅渲染中展示新分层合成图和现有游戏角色；不是手贴人物。已改用正常分层渲染路径，水面白色遮罩转为alpha参与水下敌人遮挡；修正了1原生像素的裁取登记偏差。未修改ROM判定、敌人动作、出场时机或正式渲染入口。回放状态未变、页面无错误，服务器已关闭。
- 当前截图只审看静态画面；树摆、水流未启用。审阅渲染已启用原版水下优先级遮挡，正式接入尚未开展。树冠支点附在清单中，动态摆动仍须后续验证。
- 其他关和 public/hdpack/gemini-stage1-audit23 保留原样；未推送、未打正式包、未删移文件。
- 生图使用内置imagegen。废弃的尺寸/分层失败稿保留在原生成目录，不列作交付；最终只引用v3近景与v2远景。

---

# 窗口B审看

| 关卡 | 基调与自查 | 证据 |
|---|---|---|
| 6 | 荧绿肋壁、暖象牙骨道，后段原版钴蓝/暗红，深蓝紫阴影；俯视无地平线。自查：问题——16屏稿齐，8屏已遮罩校正/边缘带重绘，6屏第二轮纠正；实际墙界/配色及后段固定物审看未全通过。旧阈值拉伸稿否定、独立wall-layer零误差不算验收。踩坑清单：已核对；不接入。 | [缩略图](../assets/candidates/rom-foreground/stage-6/contact-sheet.png) / [拼接](../assets/candidates/rom-foreground/stage-6/world-thumbnail.png) / [000三联图](../assets/candidates/rom-foreground/stage-6/screen-000-delivery-comparison.png) |
| 7 | 钴蓝有机块、荧绿肋网、黄橙骨轨、暗红组织，深蓝紫/墨绿洞穴。自查：问题——000~003完整画面及拆层已生成；遮挡带首版有重复前景，修正请求被HTTP 429额度拒绝；004~007同样无生成图，整关未完成。 | [0/±8/16像素视差审看](../assets/candidates/rom-foreground/stage-7/split-parallax-review.png) |


## AUDIT第12条本批已审看
士兵3套已加上左暖背侧冷轮廓光、局部提亮及对比；Boss按本关新背景亮区估计受光方向和色温重新调光。以下是离线色温/轮廓合成，除017外摆位仅为审看布局，不代表游戏落脚、锚点或实机验收。原尺寸及1920×1080均本地保存（保持原比例居中留边，未伪造宽屏背景）。
- 第1关：[原尺寸](../assets/candidates/actors-b/scene-audit12/stage-1-native.png) / [1080p](../assets/candidates/actors-b/scene-audit12/stage-1-1080p.png)。候选：本批场景内轮廓/色温/毛边审看通过，未接入；实机站位和状态验收在第13条另做。
- 第2关：[原尺寸](../assets/candidates/actors-b/scene-audit12/stage-2-native.png) / [1080p](../assets/candidates/actors-b/scene-audit12/stage-2-1080p.png)。候选：本批场景内轮廓/色温/毛边审看通过，未接入；实机站位和状态验收在第13条另做。
- 第3关：[原尺寸](../assets/candidates/actors-b/scene-audit12/stage-3-native.png) / [1080p](../assets/candidates/actors-b/scene-audit12/stage-3-1080p.png)。候选：本批场景内轮廓/色温/毛边审看通过，未接入；实机站位和状态验收在第13条另做。
- 第4关：[原尺寸](../assets/candidates/actors-b/scene-audit12/stage-4-native.png) / [1080p](../assets/candidates/actors-b/scene-audit12/stage-4-1080p.png)。候选：本批场景内轮廓/色温/毛边审看通过，未接入；实机站位和状态验收在第13条另做。
- 第5关：[原尺寸](../assets/candidates/actors-b/scene-audit12/stage-5-native.png) / [1080p](../assets/candidates/actors-b/scene-audit12/stage-5-1080p.png)。候选：本批场景内轮廓/色温/毛边审看通过，未接入；实机站位和状态验收在第13条另做。
- 第6关：[原尺寸](../assets/candidates/actors-b/scene-audit12/stage-6-native.png) / [1080p](../assets/candidates/actors-b/scene-audit12/stage-6-1080p.png)。候选：本批场景内轮廓/色温/毛边审看通过，未接入；实机站位和状态验收在第13条另做。
- 第7关：[原尺寸](../assets/candidates/actors-b/scene-audit12/stage-7-complete-native.png) / [1080p](../assets/candidates/actors-b/scene-audit12/stage-7-complete-1080p.png)。候选：本批场景内轮廓/色温/毛边审看通过，未接入；实机站位和状态验收在第13条另做。
- 第8关：[原尺寸](../assets/candidates/actors-b/scene-audit12/stage-8-native.png) / [1080p](../assets/candidates/actors-b/scene-audit12/stage-8-1080p.png)。候选：本批场景内轮廓/色温/毛边审看通过，未接入；实机站位和状态验收在第13条另做。

- stage-1-intro：[原尺寸](../assets/candidates/actors-b/scene-audit12/stage-1-intro-native.png) / [1080p](../assets/candidates/actors-b/scene-audit12/stage-1-intro-1080p.png)。本批场景审看通过，未接入。
- stage-3-spider：[原尺寸](../assets/candidates/actors-b/scene-audit12/stage-3-spider-native.png) / [1080p](../assets/candidates/actors-b/scene-audit12/stage-3-spider-1080p.png)。本批场景审看通过，未接入。
- stage-6-entrance：[原尺寸](../assets/candidates/actors-b/scene-audit12/stage-6-entrance-native.png) / [1080p](../assets/candidates/actors-b/scene-audit12/stage-6-entrance-1080p.png)。本批场景审看通过，未接入。
- stage-6-face：[原尺寸](../assets/candidates/actors-b/scene-audit12/stage-6-face-native.png) / [1080p](../assets/candidates/actors-b/scene-audit12/stage-6-face-1080p.png)。本批场景审看通过，未接入。
已处理AUDIT第12条（当前3套敌兵/13组Boss；天气特效沿用）。

## AUDIT第16条窗口B已处理
第3关敌人按实际OAM子精灵的背景优先级裁切，不把整个高清人形压到前景；原版半身水兵55～57通过原水域遮罩恢复露头范围。固定炮台及全部已映射敌人均按所在屏环境光/色温调色。原版输入开机回放，同帧切换前后，模拟器状态一致，0脚本错误；服务器已关闭。
- 树中敌人：[前](../assets/candidates/actors-b/stage3-runtime/audit16/frame-23752-before.png) / [后](../assets/candidates/actors-b/stage3-runtime/audit16/frame-23752-after.png)。原版优先级遮挡恢复，藏入叶片。
- 水中敌人：[前](../assets/candidates/actors-b/stage3-runtime/audit16/frame-24168-before.png) / [后](../assets/candidates/actors-b/stage3-runtime/audit16/frame-24168-after.png)。3个水兵各恢复144原生像素水面遮挡，只露头肩。
- 固定炮台：[前](../assets/candidates/actors-b/stage3-runtime/audit16/frame-21658-before.png) / [后](../assets/candidates/actors-b/stage3-runtime/audit16/frame-21658-after.png)。调色只作用物体，底板不套矩形滤镜。
- [整关长图](../assets/candidates/actors-b/stage3-runtime/audit16-world-native.png) / [缩略图](../assets/candidates/actors-b/stage3-runtime/audit16-world-thumbnail.png)：风格检查不通过，交A统一；第3关保持旧图，仅保留审查候选。未通过风格门槛不会进入普通试玩，已浏览器验证。

## 第3关动态样片（待确认）
[10秒水流与树冠样片](../assets/candidates/actors-b/stage3-runtime/dynamic-demo/stage3-water-foliage-10s.mp4)：水流只在原水区遮罩内叠加，叶子分组刚性微摆，树干/地面/岸边固定；用统一前009画稿，只确认运动方式，不代表新画法通过。隐藏叶后背景局部补画已保存。录制固定原版输入帧、仅推进装饰时钟，模拟器状态未变；正式读取原版atmosphereFrame，暂停不动。样片未确认，动态未正式铺开。

## 第15条接入候选与旧图回退
第5关21屏原版输入开机回放完成，模拟器状态只读、0脚本错误；实机审看存在转向/Boss IRQ段错接、矩形色差和地形缺口，退回旧图，不以静态必检通过冒充实机验收。其他关当前未具备接入条件，详见actors-b/integration-status-b.json。所有关预览默认关闭，旧图流程保留。
[第5关实机缩略图](../assets/candidates/actors-b/stage5-runtime/contact.png) / [整关长图](../assets/candidates/actors-b/stage3-runtime/stage-5-preflight-world.png)。后续每关必须先整关长图再试接。

## AUDIT第14条候选修复
第6关两张本体已编辑补完整骨刺/透明轮廓，原图眼窝/下颌整张平移缩放对齐，六眼状态仍使用原绑定。自然边缘不触画布边，无方形黑底。四列为三种眼状态、移除本体后的连续底图：[原生尺寸离线合成](../assets/candidates/actors-b/bosses/stage-6/audit14-native-states.png)。未接6关，实机完好/连爆/摧毁仍待验，不能用离线合成冒充。
第3关堡垒已加丛林绿反光、苔藓、水渍、锈迹与上下受光差，原图alpha和画布尺寸锁定：[材质前后](../assets/candidates/actors-b/bosses/stage-3/audit14-weather-review.png)。其余Boss不返工。
第7关015～017无前景纯底板已复跑现有交付脚本，两项必须检查通过；整关未通过、未接入。

第7关011～014假蓝色底部局部修正：只合成审看确认底部区域的蓝色像素，红橙平台与上部原稿锁定，变更计数见各屏blueFloorRepair；颜色仅作美术删除蒙版，不用来推断碰撞。原版落脚/隐藏分层仍待修，不计交付完成。[修图与原版小拼图](../assets/candidates/rom-foreground/stage-7/blue-floor-repair-review.png)。
第4关新交付20屏拆层，15可用，004/013/014/015/017排除，因此整关保留旧图。

第8关000～003补隐藏远景/轮廓边缘修复一轮已保存，实际合成审看不通过：000下沿及002斜坡有平台材质缺口；001/003仍边缘细碎，不能以alpha遮罩一致充当材质完整。四屏待修，不接入；避免重复补画请求。[修后/原版缩略对照](../assets/candidates/rom-foreground/stage-8/fixed-layer-first-four-review.png)。后续应先人工确认整条骨桥实体外轮廓，再从原现代稿局部修，不沿原像素装饰切孔。

第8关004～007修复一轮：004缺口最大21像素超出边缘带，待修；005～007已补隐藏远景并只重绘边缘带。[原版/修后](../assets/candidates/rom-foreground/stage-8/004-007-final-repair-review.png) / [零及正负12像素视差](../assets/candidates/rom-foreground/stage-8/005-007-parallax-review.png)。005～007空洞分层审看通过，精确落脚没有可信参考对应，继续待修，不接入。已找到ROM碰撞和落脚曲线现有文件；须先核对逻辑/相机坐标，再测，不能直接裁剪或以纹理颜色推断。

## 第17条八关试玩预览
已处理AUDIT第17条窗口B分工。1/2/3/4/6/7/8用新图；5普通路段新图，Boss IRQ与退场局部旧图。八关开机原版输入163检查点到结尾，全部只读且0脚本错误；最新1/3/4/2素材与Boss重点22帧复测0错误。开关默认关闭，开启后跨关自动沿用，能关闭回旧图。
[1～3初轮](../assets/candidates/actors-b/audit17-runtime/first-stages-review.png) / [4～7初轮](../assets/candidates/actors-b/audit17-runtime/middle-stages-review.png) / [第8关与结尾](../assets/candidates/actors-b/audit17-runtime/final-stage-ending-review.png) / [最新素材与修后Boss重点](../assets/candidates/actors-b/audit17-final-focus/final-review.png)。
坦克19000～19900存活阶段本体已实际加载156图块，20800为退场；骷髅当前新底板合成已实际加载。1开场旧天空块已消除；3关016右侧亮度细缝/局部站线试玩后再修。7/8零视差先保留完整画稿，不以不合格遮罩挖洞；严格拆层交付不宣称通过。精确落脚/扩色/密度仅记录，未阻断试玩。
本地启动：assets/candidates/actors-b/start-trial-preview.cmd；所有检查服务器关闭，未推送/打正式包。

[第6关存活阶段重点](../assets/candidates/actors-b/audit17-boss-final/review.png)：5点开机输入回放0错误，Boss图块实际加载，状态细节试玩后继续修。构建与开关UI均通过，服务器关闭。

## 用户反馈：画面比例与未见新图
原因是上一版美术预览默认关闭，现改启动等待新图加载并默认开启；顶部明确显示新图状态，去掉容易混淆的旧场景按钮。增加16:9（默认）/16:10切换，中央人物和原玩法等比，不横向拉伸，两侧按世界坐标扩展静态场景，未知画稿边界为暗色远景；未把两侧当作新增玩法区域，也未提前激活敌人。
源码与实际dist构建浏览器各验证：16:9像素比1.7772、16:10像素比1.6003，新图true，切回旧图再开启通过，0页面错误。截图：actors-b/aspect-preview-built/16-9.png及16-10.png（仅本地）。构建完成，测试服务器已关闭。

## AUDIT18/19限时修复及21即时交付
第1关先修并按1920×1080原尺寸同帧复拍：晚霞替换旧白天、宽屏覆盖和32原生像素羽化已实现；仍有600墙体/8737地面重影，已交A以左屏为底接边，不判全通过。
- [305开场](../assets/candidates/actors-b/audit19-stage1/stage-1-frame-305.png) / [600下落](../assets/candidates/actors-b/audit19-stage1/stage-1-frame-600.png) / [1249](../assets/candidates/actors-b/audit19-stage1/stage-1-frame-1249.png) / [8737](../assets/candidates/actors-b/audit19-stage1/stage-1-frame-8737.png)。均已打开原尺寸审看，不用缩略图代替；残留硬边/双影保留问题。
第3关已复制A最新017局部图，默认显示亮度100%；远景不平铺、中央与宽屏共享图集，演员单独覆盖，不再两次画场景。
- [21345](../assets/candidates/actors-b/audit19-stage3/stage-3-frame-21345.png) / [23752](../assets/candidates/actors-b/audit19-stage3/stage-3-frame-23752.png) / [25573](../assets/candidates/actors-b/audit19-stage3/stage-3-frame-25573.png) / [25885](../assets/candidates/actors-b/audit19-stage3/stage-3-frame-25885.png) / [32785](../assets/candidates/actors-b/audit19-stage3/stage-3-frame-32785.png)。21345源图配色与32785重复问题已改善；开头宽屏错图接边、017平铁板仍待A，未声称18/19整条完成。
AUDIT21要求先提交再构建已执行；接下来的复拍统一参数脚本，不再新建每条脚本。

## 第21条A新增素材接入后复拍
已复制A同屏扩画与1关002/017实体接边、3关017桥侧壁，停止不同砖缝半透明重叠；原尺寸复拍后仍有延伸矩形色差，按AUDIT22转整关长图方法，不继续逐补块复拍。
第1关：[305](../assets/candidates/actors-b/audit21-stage1/stage-1-frame-305.png) / [600](../assets/candidates/actors-b/audit21-stage1/stage-1-frame-600.png) / [1249](../assets/candidates/actors-b/audit21-stage1/stage-1-frame-1249.png) / [8737](../assets/candidates/actors-b/audit21-stage1/stage-1-frame-8737.png)。
第3关：[21345](../assets/candidates/actors-b/audit21-stage3/stage-3-frame-21345.png) / [23752](../assets/candidates/actors-b/audit21-stage3/stage-3-frame-23752.png) / [25885](../assets/candidates/actors-b/audit21-stage3/stage-3-frame-25885.png) / [32785](../assets/candidates/actors-b/audit21-stage3/stage-3-frame-32785.png)。已按原尺寸看，未判无缝通过。


## AUDIT22整关母图与16:9离线检查
第3关最终母图已按原rect裁回26屏，并用同源世界分块显示宽屏；1源像素同内容重叠，不再融合不同砖缝。已打开1920×1080离线框21345、25885、32785：开头错贴瀑布硬边消除，桥侧面保留潮湿钢梁材质，远景连续。末端右侧草沿仍有细小明暗接边，列试玩后修，未宣称全无缝。
第1关1249已用真实相机798,676检查，旧报告preview.camera滞后不能用；8737坑后墙深块仍在，A正在更新母图，等待最终导入后才做该关唯一一次实机复拍。离线框不含角色，不能替代最终游戏截图。


## AUDIT22最终接入与实机复拍
已处理第22条窗口B的整关导入、离线审看、每关一次最终复拍及dist重建。1关18屏、3关26屏按原rect裁回；宽屏同源分块直接按世界坐标显示，不混合独立矩形。母图hash匹配，dist/public清单和全部55块纹理逐文件一致；npm run build通过。
第1关1920×1080：[305](../assets/candidates/actors-b/audit22-stage1-final/stage-1-frame-305.png)、[600](../assets/candidates/actors-b/audit22-stage1-final/stage-1-frame-600.png)、[1249](../assets/candidates/actors-b/audit22-stage1-final/stage-1-frame-1249.png)、[8737](../assets/candidates/actors-b/audit22-stage1-final/stage-1-frame-8737.png)。开场为整片新晚霞；地面不再双重羽化。8737坑内虽已换成建筑背墙，仍有明显矩形硬边；1249右下及600底部补画低密度发糊，实体外沿局部黑紫锯齿。已安装供试玩，视觉不判全通过。
第3关1920×1080：[21345](../assets/candidates/actors-b/audit22-stage3-final/stage-3-frame-21345.png)、[23752](../assets/candidates/actors-b/audit22-stage3-final/stage-3-frame-23752.png)、[25573](../assets/candidates/actors-b/audit22-stage3-final/stage-3-frame-25573.png)、[25885](../assets/candidates/actors-b/audit22-stage3-final/stage-3-frame-25885.png)、[32785](../assets/candidates/actors-b/audit22-stage3-final/stage-3-frame-32785.png)。开头同棕榈接续，桥侧钢梁材质已实际显示；末端草沿仍有细接缝。
两关共9位置0页面错误，渲染前后模拟器状态全部相同；仅原版开机输入，不写RAM/存档。所有临时服务器已关闭。离线图含16:9视野框，使用真实相机坐标，旧preview.camera滞后值不再用于定位。
