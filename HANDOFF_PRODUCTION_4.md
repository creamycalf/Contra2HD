# 魂斗罗2 HD｜八关完整版制作4：完整接管交接

2026-11-29用户要求转至“魂斗罗2 HD｜八关完整版制作5”。最新完整交接为 HANDOFF_PRODUCTION_5.md，制作4交接完成后停止修改。音乐 https://www.youtube.com/watch?v=uSXcfiArtIA 未完成，链接/现状/下一步已持续保留到制作5交接及MUSIC_HD_TRACKER.md。

日期：2026-11-28

## 制作4续作记录（优先于原交接快照）

### 2026-11-29：DTOD 核查、后三关恐怖远景与稳定性修订

- 三关新远景实际 START 专项已完成：各自独立开机原单人电影至55612/62565/78884，START暂停300PPU帧，原时钟冻结、远景逐像素稳定、只读、恢复后继续变化全部 PASS。报告 late-stage-horror/pause/report.json；不含音频或全部前景动作验收。本轮所有检查和生图已结束，仅5177验证server继续运行；不复用旧exec会话，复查端口进程后再启动。
- 用户补充 DTOD 只听别人提到，无仓库。已实际查 GitHub 索引与四个原仓库 README/部分源码，未确认“DTOD”身份，不能用同名格斗游戏或其他转换器冒认。结论与采取边界见 GAME_3D_RESEARCH.md。output/research/game-3d 保存四仓精确 commit、目录、README 和所读文件；未安装运行外部工具或下载权重。2Dto3D 是立体视频；Depth3D 是深度后处理；Zaxnes 是 NES profile/体素路线；Effigy 离线模型/绑定/动作生产可能有帮助。保留现有原模拟，不能照搬 Zaxnes 宽屏 ROM hack。当前识别 Radeon 880M，不假定支持 Effigy 文档的显卡路线。
- 已查看第6/7/8关完整原图、旧远景和最新三张实战。真实新远景分别 exec-abf00fb4（6，骨桥下的湿黑骨架/空茧/薄膜）、exec-5b87ce3b（7，深巢肋骨/空茧/黏丝）、exec-05d3ac28（8，机械被暗红组织吞噬）。全部原图保留，public/hdpack/scenes/depth/stage-{6,7,8}-far-horror-v2.png 已接 depth manifest。完整 prompt、参考与失败重试记录在 output/whole-map-redesign/late-stage-horror/jobs.json；安装器 install-late-stage-horror-depth.mjs 保留旧 manifest。初次并行三任务连接失败，逐个重试成功，没有伪称首次成功。
- 后三关新远景：独立从开机原单双人电影，各9个实际点（共18）重复渲染、序列化只读、精灵/边框/原非空前景零改写、错误俯视/侧视拒绝全部 PASS，报告 late-stage-horror/{solo,coop}/report.json。已看 solo55612/68593/78884。6保持俯视。7仍有亮绿方块旧前景、8仍有高饱和紫色重复材质，与新远景不统一；不能称完整场景通过。呼吸/滴液/茧内动作/原毁坏联动还未生成接入，旧程序脉冲不能冒称完成。world manifest 仍 enabled:false。
- 撤回 CPU 候选的四处 willReadFrequently:true（旧候选源码与61失败点全部保存 cpu-buffer-candidate-source/cpu-buffer-stage-solo）。NativeDepthRenderer 改用已有 loadNativeEffectAtlas 的1×1原 RGBA 源，避免 HTMLImage 首次缩放路径不一致，不改像素或加同帧缓存。rgba-depth-source-stage-solo7648帧/80重复只读/240负例 PASS；但 coop10315帧/108检查/324负例 **FAIL：60283 重复渲染差异**。首/次 PNG 和 first-failure 保留，独立分层60283未复现，不能称根因修复。更早53115/54459及其他关历史失败仍开放。
- 第六关lower安装器源高度端点1829修为真实1828，29地标/300原源重新安装；不代表裂口配准/材质alpha最终通过。八关 depth-mask 各90帧 CPU/framebuffer parity 与精灵保护 PASS；最新 build73模块 PASS。
- 音乐持续必做：https://www.youtube.com/watch?v=uSXcfiArtIA 。仍无下载、试听、截取或生产高清BGM接入；原事件与独立副输出实验结果及下一步见 MUSIC_HD_TRACKER.md。后续交接必须继续保留来源、保音效/原声道所有权、曲目/循环、实际暂停/恢复与八关验收事项，直到高清音乐完成。

- CPU缓冲候选结果**FAIL**，反而将单人47451..53211的61个高分辨率检查点变成持续重复渲染差异，原图看似相同但大量像素通道不同。cpu-buffer-stage-solo完整报告/首末图保存。不能把它当已修；当前cpu-stability-layers正在可稳定复现条件下逐层定位，之后应依据结果修正或撤回候选。原默认路径仅2个偶发失败仍保留。
- 第六关lower首轮55600stable:false已保留unstable首/次PNG，55800稳定；56200以后已经超候选覆盖（0像素，不能算覆盖验收），56600/57000/57400同理。当前测试使用CPU候选，不能称新段稳定通过；源匹配与裂口脚底另待核对。
- 音乐https://www.youtube.com/watch?v=uSXcfiArtIA 持续必做，现状与下一步见MUSIC_HD_TRACKER.md，HD音乐未完成。

- 正在测试CPU缓冲候选：NativeHdRenderer主context、NativeDepthRenderer layer、NativeWorldSceneRenderer layer与NativeSceneRegistration静态UV栅格从创建起willReadFrequently:true。每帧仍实际重绘，没有同帧缓存/结果复用；这是针对GPU/CPU分数缩放舍入的候选，不是已证明根因。原53115失败仅(69,61,42)→(69,61,43)，54459边缘也仅通道差1。stability-sequence-solo按原整关绘制顺序再跑未复现；CPU候选检查在cpu-buffer-stage-solo，结果待核实。原FAIL永久保留，不把重跑PASS写成根因已修。
- 第六关lower真实首稿exec-ec173536(860×1829)骨面纹理过细未装；同入口尺度修订exec-8816f7e6(860×1828)已内部安装world2160..2704，64衔接、29 UV地标与300本地原源。stage-6-lower-render正在独立开机55600..57400检查。两裂口及原外缘仍需原图叠加审查，alpha0=72298/partial1499782/opaque0，不能称全不透明；原图/prompt在stage-6-lower*-job.json。第六关其他段还没完成。
- 最新构建73模块PASS。音乐持续必做https://www.youtube.com/watch?v=uSXcfiArtIA ，原视频仍未下载/试听/截取、HD音乐未生产接入；事件和音效副输出实验详见MUSIC_HD_TRACKER.md，后续交接继续保留现状/下一步。

- 最新整关连续检查：continuous-stage-coop10315帧51451..61765 PASS；solo7648帧47451..55098 **FAIL**，53115与54459重复渲染不一致。两处first/second PNG和first-failure.json完整保留。第一处差异bbox806,637..807,638（1像素），第二984,664..992,671（8×7范围）；其余逐帧精灵边界、只读及240/324负例没有失败。不能用双人PASS或小差异声称稳定性修复。当前stability-layers独立逐层诊断正在运行，根因未定。
- 第六关已从完整实测地图提取lower-continuation(0,2160,256,544)与bone-middle(0,1680,256,544)，lower连续真生图在进行；不是已安装/验收。现第六关仍只有入口正式内部候选。音乐https://www.youtube.com/watch?v=uSXcfiArtIA 未完成，继续保留MUSIC_HD_TRACKER.md的来源/原事件/音效副输出状况与下一步。

- 最新修订发射口连接：原固定第7CHR行上沿也纳入精确匹配，与原两行动态口组成96×24整器官；区域为(16,56,96,24)，scripts/extend-krypto-port-cap.mjs。首次16高下半接法造成双层挂件；terminal-v2仍不解决父体重复，已保留旧图。现在复用同母版完整口图v1但核验/重绘整个连接，53900/54000截图已看双层减少为一体，仍需连续和艺术复核。
- Boss整机图现wholeFrames:true、rotorRegions空，避免把不同生成姿态的左右矩形拼回固定头造成竖缝；原完整CHR选整姿态。最新boss-whole-pose-render53900/54000/54100技术通过，截图已看。continuous-boss-*-ports正在此修订重跑；前次带艺术失败说明报告已保留report-before-whole-cap.json。
- 屋面金属盖炮台exec-8145da4d真实6格已接，原roof CHR32/34解码与实战135/136/137三态图案一致，右3态仅解码不能称全动作已见。metal-turret-render52565/52577/52597/52945稳定只读、保护及错误图案拒绝通过，52945已看旧中央黄白机关已换同屋面绿钢。
- 最新build73模块PASS。world继续关闭，alpha与全滚动/动作美术、其余关卡最终版仍未完成。音乐参考https://www.youtube.com/watch?v=uSXcfiArtIA 及MUSIC_HD_TRACKER.md持续必做，现无下载/试听/截取/HD配乐接入；后续交接继续保留。

- Boss地面/当前身体/发射口真实START暂停专项已过：独立开机53900后START暂停300PPU帧，原时钟冻结、重复渲染稳定、只读，START恢复后继续变化。报告boss-pause/report.json。此项不含音频验收。
- 底部发射口首稿exec-cd098e7a已内部接入并完成continuous-boss-solo-ports/coop-ports：1073/1202帧、portStates0/1/2全部经历、36/39 floor/body/port错误CHR负例与每帧精灵边界保护PASS。首稿美术未过（重复完整器官/圆唇），正在编辑截断末端；新结果需落盘核对再装，不能以技术PASS掩盖。
- 屋面中央旧机械件已确证为enemy$32金属盖炮台，不是屋顶装饰；bank9模块$87..$8c为左右升起/完整/毁坏6态。capture-cliff-props.mjs增加--metal正在独立采集solo/coop；下一步按实际CHR库建立6态源参考、生图并独立对象接入，不烘焙屋面。
- 音乐持续必做：https://www.youtube.com/watch?v=uSXcfiArtIA 。仍未下载/试听/截取/生产接入，原事件与副输出实验不等于高清完成；下一步按MUSIC_HD_TRACKER.md取得可听来源/循环点与保持音效的正式输出方案。所有后续交接保留到完成。

- 最新Boss连续solo1073/coop1202帧技术PASS（states5/7/8/9/10，floor全帧9120、12/13高分辨率只读稳定、24/26错误CHR负例）。但53900底部旧骨爪为实质美术失败，不能把技术PASS冒充美术通过。
- 底爪根因已定位为原bank8独立发射口动画，不是可擦掉的噪点：krypto_crustacean_ports_bg_tile_ptr_tbl驱动closed/half/open三态；原五态仅臂姿态，漏了底部3×32×16发射口。build-krypto-port-reference.mjs导出原三态参考及templates，半开53900实际行93 indices87..90而原五态底行只含闭口83..86。需用同母版三态独立接入原动态区域x16,y64,w96,h16，并保留下方超body8像素，不可按RGB擦除。真实三态生图正在进行；在结果落盘并验收前不要说发射口已完成。
- 当前world仍关闭，无最终包。音乐持续必做https://www.youtube.com/watch?v=uSXcfiArtIA ，现状/下一步仍见MUSIC_HD_TRACKER.md，后续交接持续保留。

- 2026-11-29最新：已重启5177清旧模块缓存，boss-floor-fresh-server52945/53377/53600/53900/54200/54450/54600技术全通过。IRQ0b期间普通world解析0行，独立floor9120像素，拒绝源0；原空气/地面分离正确。NativeCliffArena负例测试arena-permissions.json通过：原9120、索引/CHR/fine/coarse/IRQ错误0，错非零色板仅保留6行空气1440像素。首轮错误期望保留first-failure文件。Boss战floor逐帧连续单双人、暂停仍待。
- 最新build73模块PASS。Boss五态候选exec-d7b67289经背景修订exec-08bd501e保存boss-atlas-v2并内部安装，原frame0/1/2/3/4按完整CHR证据映射cell2/0/1/3/4；旧manifest已保存在boss-manifest-before-candidate.json，旧图未删。所有新图/prompt/provenance在stage-5-cliff各job；部分alpha与姿态一致性仍未最终验收，不能说Boss五态完成。最新boss-five-states-render正在检查。
- 音乐持续必做参考https://www.youtube.com/watch?v=uSXcfiArtIA ，原视频仍未下载/试听/截取、HD配乐未接入；原槽事件和音效副输出只读实验见MUSIC_HD_TRACKER.md。之后交接持续保留链接、现状和下一步直到实际完成。

- 后续已推进第五关middle/upper/roof-west/roof-east和独立枪箱，详情以WHOLE_MAP_REDESIGN.md最新条目及stage-5-cliff各job/verification为准。middle/upper已内部装，并非仅参考；旧“尚未生成/安装”历史快照已过时。
- upper-render50800..51800六点技术通过、51400已看。roof-east exec-019c6bf8(1341×1173)已内部安装69地标；52625/52945/53100/53200技术通过，但52945已看仍有原材质行，不能称屋面艺术通过。当前正修原地址解析。
- 原屋面横向阶段scrollType0也使用Y_SCROLL240回卷的实际PPU源行。NativeWorldMapResolver已将stage5 scrollType0加入逐列原地址核对，避免动态列让整行旧素材漏出。独立53300帧新专项：182样本/41941行、181单列与181相位负例、168回卷样本、只读确定性PASS。未扩散到其他关卡的横向解析。最新全画面复查仍需看最终ground-gun-full-native-footprint报告与截图。
- 地面弹出炮台：首稿exec-a21ebc66偏像素未装；修订exec-7708e06f中0/6缺炮管，另由exec-ff84fb54两格补首升起状态。所有真实图与prompt已保存。原32×64最下面16行是所在岩台的局部材质；中途48高匹配虽技术通过仍有旧岩块，该失败截图保留。capture-cliff-ground-guns已改成原前48确证枪体再记录完整64实际图案；solo9变体/coop10变体。安装器恢复严格完整64核验与底图恢复，最终检查正在ground-gun-full-native-footprint；不得用先前48高PASS声称旧块已修。
- 音乐持续必做：https://www.youtube.com/watch?v=uSXcfiArtIA 。原事件采集和音效副输出实验进度已保存MUSIC_HD_TRACKER.md；原视频仍未下载/试听/截取、HD配乐未接入。900帧原混音逐采样与模拟状态一致仅证明副输出实验不扰动原模拟，不是音乐验收。
- 本轮test-native-scene再跑3236 OAM全部匹配、CPU/framebuffer/序列化PASS。world仍关闭，历史偶发稳定性根因仍开放，无最终包。

- 已读取本交接与AGENTS/WHOLE_MAP_REDESIGN/MUSIC_HD_TRACKER，继续同目录无Git；未启动子代理。
- 第五关入口mesh苔藓尖峰已修正：左平台底边源起点y1164改1138，避免采入相邻斜坡。entry-mesh-fixed四帧独立开机全部稳定/只读/保护通过，47857截图已看、尖峰消除。
- 真实材质修订exec-7b28bd7b保存entry-v4.png，内部以node scripts/install-stage-five-cliff-entry.mjs --v4安装。entry-v4-render四帧同样技术通过，47857已看。alpha仍partial961933/opaque861，不称实体透明问题已解决；旧炮台/箱模块材质仍可见。图源/prompt/alpha在entry-surface-job.json。
- 扩展middle首稿exec-24408e6c保存middle-v1.png，883×1782。middle-job.json保存全部prompt、来源及几何审核问题；尚未安装，不称通过。入口top64继续排除。
- 新增capture-cliff-props.mjs，不改模拟，按第五关bank9表采集1..18完整模块。solo实际42变体/coop40变体，均观察ids1..6、13..18，7..12缺实际观察。不能拿第四关四向对称炮台的三种外观直接代替第五关十二方向。
- 音效副输出实验probe-native-sfx-output.mjs已生成对照WAV，独立900帧baseline确认原音频逐采样与CPU/PPU序列化一致，sfx-output-parity.json保存PASS。尚未试听/生产接入，noise积分精度和跨采样所有者问题开放，不能称分离验收通过。
- 音乐持续必做：https://www.youtube.com/watch?v=uSXcfiArtIA 。已完成独立solo91844/coop91122原音乐事件只读采集，各45次序列化核对、14个BGM曲号、83/82次流程变化；文件output/music-hd/native-events-*.json。yt-dlp公开来源获取被YouTube人机验证拦截；没有下载、试听、截取或接入。下一步获取可听来源/分段与循环点，按原槽和寄存器所有者分离音效输出，再接BGM并验收暂停/切换；完整说明MUSIC_HD_TRACKER.md。后续交接必须继续保留。
- 本次npm run build仍72模块通过。world仍关闭，没有最终包，历史偶发重复渲染失败根因仍未修复。
- 原5177进程已退出，本次重新运行node scripts/serve-verification.mjs；检查复用实际监听状态，不复用旧exec session。

## 接管与最新用户要求

用户明确要求写交接文档，新开聊天“魂斗罗2 HD｜八关完整版制作4”，然后继续制作。制作3在本交接完成后停止修改，避免两个聊天同时写同一目录。直接推进最终八关版，不停在计划、阶段报告，不逐步询问。

项目绝对路径：F:\aiworkspace\codexworkspace\rea\FCHD\Contra\superc-hd。无Git，不创建worktree。PowerShell。所有新建和更新文档不添加时区名称、缩写或偏移。没有授权并行子代理，不自行开子代理。

阅读顺序：AGENTS.md → 本文 → WHOLE_MAP_REDESIGN.md（最新实施条目优先）→ MUSIC_HD_TRACKER.md。HANDOFF_PRODUCTION_3.md及更旧交接仅补历史。旧“双人第八关未完成”已经过时。

用户整体纠偏：先反代八关完整地图，按整关统一设计与相互重叠的连续区域真实生图，停止32×32局部贴片生产。真实次世代2.5D；第二/六关为俯视；地面与墙面统一投影。动态根据主题配置叶片、水流、蒸汽、滴水、落尘、电弧、远雷、生物脉动和原生毁坏响应，不照效果清单乱加。人物/敌人/Boss完整动作无穿帮，开始/AREA界面整体重设计。所有玩法、碰撞、镜头、AI、武器、跳跃、合作和结局由原ROM负责；禁止写RAM绕过或自制物理。

## 音乐高清化：每次交接必须持续保留

用户提供：https://www.youtube.com/watch?v=uSXcfiArtIA&list=RDuSXcfiArtIA&start_radio=1 ，要求参考并研究能否截取。
**音乐未完成前，之后所有交接文档都必须保留本事项及链接，持续到音乐高清化实际完成。**
MUSIC_HD_TRACKER.md已建立并将规则写入AGENTS.md。

YouTube官方公开oEmbed已核实标题“[BGM] [AC] スーパー魂斗羅 エイリアンの逆襲 [Super Contra]”，上传者user6681。web直接读取限流；oEmbed成功。尚未下载、试听、截取或接入，不编造音质/曲目/时长。标题AC为街机版，不直接假定等于NES八关曲目。下一步试听和来源确认、分段/循环点、八关与Boss/标题/AREA/结局事件映射、响度和循环接头、实际暂停/切换/双人验收。

生产NesCore.ts目前JSNES onAudioSample的已混合双声道 →8192 ring buffer→44100 AudioContext/ScriptProcessorNode。直接mute整APU会一起删掉枪声爆炸，禁止作为高清BGM方案；须研究原sound driver的音乐/SFX区分与只读驱动混音，原模拟不变。完整细项见MUSIC_HD_TRACKER.md。

## 真正已验证与总体未完成

- 原美版PRG已完整哈希一致，无需再问ROM。ROM SHA256 c9cb2aab9363775d17e40880487394e019db1b4fae66ba92f0d95a3a690c6ee3。
- 独立开机单人八关+完整结局：output/controller-validation/solo-eight-stages-fullcredits.fm2，91844帧，PASS。
- 独立开机双人八关+完整结局：coop-eight-stages-fullcredits.fm2，91122帧，PASS。
- 这证明输入和原版流程，不证明全部高清美术合格。world manifest仍enabled:false，只在内部检查显式启用。
- 没有新最终ZIP。旧actor-preview.zip不能改名冒充最终。全关美术、完整动作、Boss全阶段、所有自然UI/动态/音乐和最终一键交付仍未结束。
- 最新构建72模块PASS，执行于本次第五关地址修复之后。
- 最近test-native-scene为3236 OAM匹配、CPU/framebuffer/序列化PASS；本次仅地址读取改变，完整终验仍需最终重跑。

## 制作3最后一步：第五关连续岩壁正在制作

### 真实地图与素材

八关静态逻辑图在output/whole-level-maps，八关实际单/双通关背景拼图在physical-solo/physical-coop。
第五关逻辑2304×1792；真实画面地图2304×1680。实际先攀岩，后向右下落到工业屋面；不是世界坐标错误。实际frame52113相机262/9，52369为518/115，52625为773/303，52945为1067/482，53377以后Boss专用IRQ。

原版Y_SCROLL在240回卷，而逻辑图每屏256行；世界美术坐标必须native-camera，相机X=$63*256+$fd，Y=$82*240+$fc；逻辑源地址只作CHR/索引/色板证据，不能直接拿作画图Y。

scripts/build-physical-production-references.mjs当前第五关参考：
- cliff-entry：(0,1120,256,560)
- cliff-middle：(0,624,256,624)，**本次由560扩到624**，用于覆盖入口候选错误的顶64行，并留64衔接。
- cliff-upper：(0,128,256,560)
位置output/whole-level-maps/physical-art-reference。原参考里的蓝紫小云由深远景替代；圆盘枪和武器箱独立对象，不能烘焙。

已生成并完整落盘，无待恢复imagegen cell：
1. exec-9d79b263-0679-4fb1-934b-a1d6e6b1573e，848×1855，entry-v1-rejected.png。错误烘焙了山景且零全透明像素，遗漏顶端岩台，拒绝未装。
2. exec-582b0a94-c0f0-4036-a010-8de681218180，entry-v2.png，透明空气恢复，但全岩大多仍partial alpha；顶部拓扑错误。
3. exec-3ec7ca07-007e-45fc-a048-f50c30fb9468，entry-v3.png，要求修正opacity；仍不等于全alpha255：transparent607212、partial964754、opaque1074、alpha>=240为900256。不要把此图称全不透明验收。
原图目录C:/Users/lxx/.codex/generated_images/01a215bb-10e2-7351-a9bc-857ed0ccb282。
工作素材output/whole-map-redesign/stage-5-cliff。entry-job.json、entry-corrections-job.json保存全部prompt、源和失败原因。

scripts/install-stage-five-cliff-entry.mjs已内部安装v3，334地标，500本地源证据。
registration=(0,1120,256,560)，**clip=(0,1184,256,496)**：首64行错误top形状明确不使用，由扩展middle重新接管。preserveModules1..18原枪和武器箱保持独立，不强行擦掉。
源文件public/hdpack/scenes/world/stage-5-cliff-entry-v3.png及sources/provenance。顶端未用范围不得称完整入口母版通过。

### 第五关真实漏条修复（本次新增）

第一次实战entry-render四帧47457/47665/47857/47953技术检查稳定只读但艺术失败：背景成整条新旧混合，47857仅114解析行。
原因NativeWorldMapResolver对stage5仍走旧“至少三种完整CHR行投票”，一列动态枪会让整行不匹配。第五关攀崖同样bank-f write_y_lvl_tiles，scrollType1。

本次把stage5加入已有vertical-address路径：原PPU coarse/fineX/Y与原Y_SCREEN逐行一致，逐列比较原索引，仅动态改写列拒绝。不改模拟，不按RGB猜地形。stage5其他scrollType仍原路径。
新增scripts/test-cliff-world-addresses.mjs独立从开机52500帧：
137样本、31742解析行、979012匹配列、137单列改写负例、137错fineY负例、125回卷样本；确定性与序列化只读PASS。
报告output/whole-level-maps/cliff-address-verification.json。

修复后同四帧独立再次开机：
output/whole-map-redesign/stage-5-cliff/entry-address-fixed/verification.json。
全部232行，覆盖53184/50880/49472/49720原像素；stable/readOnly/精灵边框保护/错prop图案负例通过，source reject0。最新构建72模块PASS。
已看47857新截图，大条带消除。**仍未美术通过：**
- 左炮台下面/圆盘枪与武器箱完整模块范围仍有旧石头草皮，这正是独立对象尚未换的地方。
- 下方大斜坡苔藓有明显三角尖峰（约屏幕x380/y790附近），来自网格配准，需修复；不能忽略。
- 新石头材质有偏圆润塑料感的风险，须对照认可参考审核，不以像素覆盖量认定次世代合格。
- 原灰白岩体为实体；现候选alpha多partial，需进一步核实实际背景渗透和内部空洞。
- 入口top64行尚不完整；middle/upper仅参考裁图，尚未生成。不要说中段在生图。
- 入口斜坡/各平台脚底位置需连续实战细核，不仅看抽样稳定性。

### 第五关建议紧接着做

先解决入口mesh尖峰与alpha/材质，补独立原枪/箱完整状态，再按同母版生成扩展middle及upper；完整地图右转工业屋面和Boss专用场地也必须做。
bank-9.asm：模块1..12为圆盘枪方向，13毁坏，14/15/16/17/18武器箱开闭/中间；另68/69与72..83为地面弹出旋转枪/底座，不要烘焙。
现有scripts/capture-shaft-rotating-guns.mjs只stage4，不能直接拿它当stage5动作覆盖；可按原bank9表改造独立只读采集。
样本来源实际gun坐标/状态在entry-address-fixed/frame-*-background.json中，含ram/rows/tiles/enemies。

## 第四关最新完成与开放问题

- 完整横廊、入口井、lower-middle/middle/upper/exit连续母版已内部安装。具体源/配准和生成失败在WHOLE_MAP_REDESIGN.md与对应job。
- 正常/坠落天花管件来自同整图49cd61b1，原enemy2c/2d和sprite98驱动。两次机关抽样已过；完整连续和真实暂停专项仍待。
- 升降平台整梁59a82679，NativeElevatorScanlines实际IRQ2/PPU$2280扫描解码，8fine相位；terminal原删enemy后最后已绘IRQ帧仍正确识别（fc0、46=31、47=0）。
  continuous-solo5777/5777、coop5805/5805，0rejected；真实START升降专项、逐帧完整高清尚待。
- 四格旋转炮台f85d0a74，三种四向对称姿态+毁坏；原12射击方向不等于12独立图。
  隐藏顶部发生在tile内部：solo38185隐藏2扫描行，coop44453隐藏1行。nativeElevatorGunTop精确读零CHR前缀，保留原边界。66负例PASS。
- 工业远景637b76b2、真实8曝光小电弧b6eb2b27、已有蒸汽。NativeIndustrialEffects绑定实际远景管口，时钟为原暂停感知帧。
  actual START暂停300PPU帧+恢复PASS，93原像素变化，0精灵边框损伤。不是全工业动态完成。

第四关Boss整机d11bc8ae、管件5984f9a6、统一beam6629b9f4、整房间fa3dab53，均已安装。
NativeChandelierArena独立源行：solo3572、coop1506，合并1362变体。轨道用整机同材质，由场景统一绘，移动Boss仅中央车架；地面配准到原y204。
正常管复用整机图，破损管单独；code99实际上激光，不是机械臂；背景beam与精灵用同一图。

最新check-chandelier-continuous：
solo3573帧43252..46824、coop1507帧49320..50826，包含Boss原states4..10、管states2/3/4/5/7/8。
beam1888/353帧，19/8高分辨率稳定只读抽样，38/16错arena/beamCHR负例，每帧精灵边框保护，最新PASS。
**首轮solo46708重复渲染不一致，first-failure.json保存；重跑与独立三层诊断未复现，根因未明，不能称已修复。**
输出output/whole-map-redesign/stage-4-boss。未来失败自动保存first/secondPNG。
类似历史：stage3 25800、stage4 36600、stage8毁坏87900等偶发不稳定仍需追查，不能删失败记录或加缓存隐藏。

## 其他关卡当前覆盖边界

- stage1入口7d93a877/ascentbadc8abe仅部分，接缝784等仍待。认可目标public/art-direction/v2/stage1-unified.png。
- stage2连续俯视通路、坦克三态、旋转炮六态、门洞、Boss独立arena和离场exit8111a5c6已内部接入；全滚动边界艺术验收仍待。
- stage3连续0..5120，树冠/水面真实START暂停恢复通过；原地震15段以真实原列移动同母版，双模式1103帧通过；碎屑单独START专项待。堡垒地面已独立IRQ来源接入；所有Boss阶段美术还未全验。
- stage6只有新入口裂口5d140410已按真实中央约120像素高轮廓配准并从开机55280/55400/55525通过；全关继续。
- stage7/8连续整关新母版尚未完成。stage8旧整条arena band与毁坏87900稳定性开放问题不得遗漏。
- 角色当前379绑定数量≠完整动作艺术验收。泳姿敌兵3态已统一绿服，但全玩家/敌人/Boss动作仍需连续核验。
- 标题真实8de1ab22（赤膊修订）、16 AREA独立简报与自然UI检查曾通过；最终全流程仍须新资源回归。
- 结局六个真实状态已生图接入，不代替完整最终验收。
- 动态源使用原暂停感知时钟、无新增伤害；不把雪花等随意塞进不合主题的关。

## 工具、运行环境与继续命令

无生图运行cell，无规划器/通关生成任务。交接时本次两个检查已完成，exec session不要在新聊天复用。
Vite5176可能仍运行（PID86992）；无HMR验证server5177当前PID92280，命令node scripts/serve-verification.mjs。先查监听/进程，存在就复用；不重复占端口。旧UI开着并不代表最新资源已加载，必要时重启专用server。

Playwright模块：
C:/Users/lxx/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs
Chrome：
C:/Program Files/Google/Chrome/Application/chrome.exe

常用：
- node scripts/serve-verification.mjs
- node scripts/test-cliff-world-addresses.mjs
- node scripts/install-stage-five-cliff-entry.mjs
- node scripts/check-whole-scene-candidate.mjs <playwright路径> 5 47457,47665,47857,47953 --layers --url=http://127.0.0.1:5177 --output=output/whole-map-redesign/stage-5-cliff/新目录
- node scripts/check-chandelier-continuous.mjs <playwright路径> solo（或coop）
- node scripts/test-native-elevator-scanlines.mjs solo（或coop）
- node scripts/test-native-elevator-gun-occlusion.mjs
- node scripts/test-native-scene.mjs
- npm run build

通用checker默认5176；长回放用5177避免HMR清window.lab。--recorded-intro仅诊断，不是独立开机等价：JSNES toJSON漏APU导致RNG/敌人差异，已有FAIL-NOT-POWER-ON-EQUIVALENT证据，不得冒充精确通关复播。
--layers背景JSON含ram；fullrenderer失败会保存首/次PNG。
通用checker原尺寸保护层不包含backgroundEffects，第四关连续Boss专用脚本包含它，不要混称覆盖范围。

生图使用内置image_gen与imagegen skill，已实际可用。不切CLI、不寻找密钥、不用程序画素材替代真实生图。原图读后再编辑，真实PNG和完整prompt/provenance都保存。图集数量、raw0、编译和技术检查通过均不等于艺术验收。

## 制作4继续工作原则

接管后直接继续第五关当前问题，并把音乐高清化加入实际待办。完成所有关地图/完整动态/人物动作/Boss/自然UI/音乐后，独立单双人全流程最新高清连续验收，再制作真正最终一键本地包。用户未要求发布外网。不要以中间候选或交接报告冒充最终完成。

