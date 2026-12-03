# 魂斗罗2 HD｜八关完整版制作5：完整接管交接

日期：2026-11-29

## 接管指令与阅读顺序

用户明确要求写交接文档，新开聊天“魂斗罗2 HD｜八关完整版制作5”，然后直接继续制作。制作4完成交接后停止修改项目，制作5独立接管，避免两个聊天同时写同一目录。不要停在交接确认、计划或阶段报告，不逐步询问已经授权的正常制作事项。

项目：`F:\aiworkspace\codexworkspace\rea\FCHD\Contra\superc-hd`。无 Git，不建 worktree。PowerShell。所有文档不添加时区名称、缩写或偏移。没有授权并行子代理，不自行开子代理。

先完整阅读 AGENTS.md、本文、WHOLE_MAP_REDESIGN.md、MUSIC_HD_TRACKER.md。DTOD 研究见 GAME_3D_RESEARCH.md。HANDOFF_PRODUCTION_4.md 保存制作4详细过程与失败记录，旧“正在运行/尚未生成”等条目必须结合最新事实，不可照抄成当前状态。

## 用户最新方向与硬性边界

- 完整八关地图反代，以整关统一设计和相互重叠的连续区域真实生图；停止逐32×32局部补贴片作为最终路线。要求真实次世代2.5D、独立景深、材质、自然动态、完整玩家/敌人/Boss动作、漂亮标题与 AREA 界面。
- 第二、六关是俯视，其余按原镜头。原 ROM 唯一负责玩法、碰撞、AI、跳跃、武器、镜头、合作与完整结局；禁止 RAM 绕过、改 ROM 宽屏 hack、自制物理、RGB 判色抠地形或用装饰物冒充可站平台。
- 用户最新特别要求整体检查6/7/8关并增加恐怖氛围。已先做三张新远景，不能只换背景就称整关完成。接下来继续统一前景、动作与真实环境动态。
- 另一新增要求是研究别人提到的“DTOD 开源游戏3D化”。用户没有链接，现未确认准确身份。已完成相关仓库研究，不要再反复向用户索要他没有的链接，也不要为了找名字停下制作。
- 最终八关美术、动作、UI、动态、音乐全部完成后，再进行最新完整连续单双人验收和真正一键本地包。没有最终 ZIP，旧 actor-preview.zip 等试玩包不可改名冒充最终。

## 总体验证与当前开关

- 原美版 PRG 已完整哈希一致，不再询问 ROM。ROM SHA256：`c9cb2aab9363775d17e40880487394e019db1b4fae66ba92f0d95a3a690c6ee3`。
- 原电影独立从开机单人91844帧、双人91122帧，均完成八关与完整结局 PASS：`output/controller-validation/{solo,coop}-eight-stages-fullcredits.fm2`。这证明原模拟/输入流程，不证明最新全部高清美术已合格。
- `public/hdpack/scenes/world/manifest.json` 仍 `enabled:false`，连续地图仅在内部检查显式启用。三张 depth 远景已经写入自己的 depth manifest；不能把 world 关闭误解为全部新资源未接入。
- 最新 `npm run build` 73模块 PASS；`npm run verify:depth` 八关各90帧原CPU/framebuffer parity与精灵保护 PASS；最近 test-native-scene 3236 OAM匹配与只读/CPU/framebuffer PASS。最终全流程新资源验收仍待。

## 第六、七、八关恐怖氛围：刚完成的实际工作

已查看三关完整原图 `output/whole-level-maps/physical-solo/stage-{6,7,8}-observed.png` 和原远景，原来绿/蓝/紫均匀光雾较重。现在按“俯视骨桥深渊 → 侧视繁殖巢穴 → 活体机械核心”递进。

三张真实生图及已安装资源：

| 关 | 生成源 | 项目内资源 | 元素 |
| --- | --- | --- | --- |
| 6 | exec-abf00fb4-310a-4f05-a2cd-dd8de49e9159 | public/hdpack/scenes/depth/stage-6-far-horror-v2.png | 骨桥下湿黑骨架、血管薄膜、破裂空茧与少量黄绿微光 |
| 7 | exec-5b87ce3b-9a81-429d-a393-1e3776cbcebf | public/hdpack/scenes/depth/stage-7-far-horror-v2.png | 深巢凹槽、肋骨、空茧、黏丝、透膜暗影，降低蓝雾 |
| 8 | exec-05d3ac28-bcf2-4823-9844-eb7b59f11562 | public/hdpack/scenes/depth/stage-8-far-horror-v2.png | 暗红肌腱与软骨吞噬紫灰机械，局部组织光 |

原图保留在 `C:/Users/lxx/.codex/generated_images/01a22264-8307-77f2-ae18-647e41567bbf/`。完整 prompt、原版参考、源/安装路径和失败重试记录：`output/whole-map-redesign/late-stage-horror/jobs.json`。初次并行三任务连接失败，逐个重试成功；没有待恢复 imagegen cell。安装器 `scripts/install-late-stage-horror-depth.mjs` 保存旧 depth manifest。

真实验证：

- `check-late-stage-horror.mjs`：独立开机单/双人各9点，共18点，重复稳定、模拟序列化只读、原非空前景/精灵/边框零改写、错误俯视/侧视拒绝全部 PASS。报告 `late-stage-horror/{solo,coop}/report.json`。
- `check-late-stage-horror-pause.mjs`：三关各独立开机至55612/62565/78884，原 START 暂停300PPU帧，时钟冻结、远景逐像素稳定与只读、START恢复后继续变化 PASS。报告 `late-stage-horror/pause/report.json`。不含音频或全部前景/敌人动作验收。
- 已看实战 `late-stage-horror/solo/stage-6-frame-55612.png`、`stage-7-frame-68593.png`、`stage-8-frame-78884.png`。接管先看这三张：第7关仍有亮绿方块和橙红高亮旧前景，第8关仍是高饱和紫色重复贴图，与新远景不统一；第6关全关也未完成。不能称整体美术通过。
- 独立真实呼吸、滴液、茧内运动、原陷阱反应和原毁坏联动尚未生成/接入。现有 NativeAtmosphereRenderer 的程序脉冲和颗粒不能冒充最终完成；新动态仍只在深层环境内，不能遮子弹和落脚点，使用原暂停感知时钟，不增加新伤害。

## 第六关连续场景：当前可直接接着做

- 原入口 `exec-5d140410` 为俯视骨桥。中央裂口真实高度约120原像素，不能画成64。入口 world2640..3120，脚底与坑边必须按原实际地图核对。
- lower参考 `output/whole-level-maps/physical-art-reference/stage-6-lower-continuation.png`，范围(0,2160,256,544)；bone-middle参考 `stage-6-bone-middle.png`，范围(0,1680,256,544)。中段尚未真正生图。
- lower首稿 exec-ec173536，860×1829，细碎骨纹与入口尺度不同，未选；修订 exec-8816f7e6-bdec-4865-aa7f-108fed120229，860×1828，已内部安装 world2160..2704、64底部衔接、29 UV地标、300原本地源。工作图 `output/whole-map-redesign/stage-6-lower-v2.png`，安装器 `scripts/install-stage-six-lower.mjs`。
- 安装器下沿源坐标已从1829改为真实1828并重装。两处裂口和外缘仍需与原图叠加/连续脚底检查。alpha0=72298、partial1499782、opaque0，不得声称实体全不透明；禁止程序强改 alpha 掩盖。
- 旧 `stage-6-lower-render` 首轮55600 stable:false发生于已经撤回的 CPU候选；失败首/次图保留。55800稳定；56200之后0像素已经超出候选，不能算覆盖验收。最新新远景18点只证明该次抽样和遮挡，并不替代全lower配准验收。
- 下一步：先看55612及入口/lower原图核对脚底与裂口，处理实体渗透/纹理一致性；接着按完整骨桥参考制作 bone-middle，再向上蓝色/红色组织区与第六关Boss延伸。第七/八关连续母版与独立原卵/机关/毁坏必须继续做，不能停在远景。

## 第五关：制作4已做的连续地图、对象与Boss

第五关真实路线先攀崖再向右下降到工业屋面。逻辑图2304×1792、真实画面2304×1680。世界美术用 native-camera：X=$63*256+$fd，Y=$82*240+$fc；原 Y_SCROLL240回卷，不能把逻辑256行直接当美术Y。

- entry-v4 `exec-7b28bd7b`，848×1855；左平台底边源y1164→1138已消除苔藓三角尖峰。registration1120..1680、clip1184..1680，错误top64仍不用。alpha仍大量partial，未终验。四点47457/47665/47857/47953技术通过，47857已看。
- middle-v2 `exec-861213d9`，803×1958，277点，world624..1200，registration624..1248，16底混合。upper `exec-248b5af5`，848×1855，246点，world128..688，64衔接。均已内部装，不能再说仅有参考。平台/脚底和材质最终审查未完成。
- roof-west `exec-a61f7876`，1586×992，119点，clip x256..1024/y0..640，左侧错误小桥已排除；roof-east `exec-019c6bf8`，1341×1173，69点，world960..1600/y240..800、64左混合。Boss未烘焙。
- NativeWorldMapResolver 第五关 scrollType0/1均按原bank-f逐行PPU/240回卷逐列核对；动态单列不再拒绝整行。独立53300帧182样本41941行、181单列/181错相位、168回卷、只读确定性 PASS。Boss IRQ0b返回普通world0行，走独立场地。
- 圆盘枪/武器箱：原bank9模块1..18，真实18格 `exec-1d0a7fb2`，53变体，`public/hdpack/props/cliff-mechanisms`。solo42/coop40原变体，方向7..12有部分仍仅解码，不把候选绑定数量当全部实战动作覆盖。
- 弹出地面枪 enemy$0b：原模块72..76/79..83和底座68/77、毁坏69/78。主图 `exec-7708e06f`，初升起0/6另 `exec-ff84fb54`。先前48高匹配导致旧岩台未换的失败保留；当前严格完整32×64实际图案与放置点色板，solo9/coop10变体，恢复整64同母版底图。`ground-gun-full-native-footprint`六点技术通过，47873已看旧岩块消除；未全动作艺术终验。
- 金属屋面盖枪 enemy$32：原135..140左右毁坏/半升/全升6态，真实 `exec-8145da4d`，`props/metal-roof-turret`。左3态52565/52577/52597及52945实战通过；右3仅原CHR32/34解码，缺实际独立观察。
- Boss enemy89/$59：五态主图 `exec-d7b67289`，alpha修订 `exec-08bd501e`；原frames0..4映射atlas cells2/0/1/3/4。当前 `wholeFrames:true`、`rotorRegions:[]`，消除左右矩形混拼。备份 `boss-manifest-before-candidate.json`，原图全保留。alpha大多partial，未终验。
- Boss底口实际为独立 closed/half/open三态，原bank8表驱动；完整96×24区域(16,56)同时核验固定第7行连接和两行动态口。使用 `exec-cd098e7a`完整cap原图v1；先前16高重复挂件与terminal-v2失败都保留。`extend-krypto-port-cap.mjs`、`install-krypto-ports.mjs`。53900/54000已看重复挂件减少，艺术仍待。
- NativeCliffArena：IRQ0b原固定地板194..231，逐行CHR/索引/使用色板/coarse/fine授权，调用在普通world之前；共享roof-east底图。独立采集solo1074/coop1203，38变体；正例9120像素，错CHR/索引/IRQ/相位拒绝。错非零色板仍保留1440空气像素是正确行为，首轮错误断言保留。
- Boss连续最新 solo1073帧53364..54436、coop1202帧59900..61101，floor全帧9120、Boss匹配913/1042、portStates0/1/2、36/39负例、稳定只读保护 PASS。未匹配出入/毁坏仍保留原图，不能称全动作覆盖。真实START53900后暂停300PPU帧/恢复 PASS，仅身体/地板呈现，不含音乐。

各图完整 prompt、配准、原始与失败图、脚本和报告都在 `output/whole-map-redesign/stage-5-cliff/` 与对应 install脚本。不要删除旧失败或把旧记录覆盖成PASS。

## 重复渲染稳定性：必须继续追踪的失败

原默认路径整关：solo7648帧47451..55098在53115和54459重复渲染失败；coop10315帧51451..61765曾PASS。第一处1像素蓝通道差1，第二8×7范围通道差1，也必须保留。

尝试四处 `willReadFrequently:true` 的 CPU候选更差，solo80检查中61处失败；已撤回，不是当前生产代码。候选源码 `cpu-buffer-candidate-source/`，失败 `cpu-buffer-stage-solo/` 保存。

**当前代码**：NativeDepthRenderer 载入远景时用既有 `loadNativeEffectAtlas(url,1,1)` 把未改动RGBA物化为源canvas；主Hd/world/静态UV输出ctx均回默认。没有同帧结果缓存或跳过绘制。直接47835/53115/54459三层诊断均稳定。

最新 `check-cliff-rgba-source-candidate.mjs`：solo7648帧、80次重复只读、240负例 PASS；**coop10315帧、108检查、324负例 FAIL，frame60283重复渲染不一致**。证据 `rgba-depth-source-stage-coop/report.json`、`first-failure.json`、`frame-60283-first.png/second.png`。独立 `rgba-depth-source-coop-layers`60283三次分层未复现，根因未解决。不可用重跑PASS或小差异称已修。

其他历史：第三关25800、第四关36600/solo46708、第八关毁坏87900等偶发失败仍开放。必须保留第一失败和截图，不用缓存隐藏，也不能把大范围CPU候选重新当修复。

## 第四关和其他关当前边界

- 第四关横廊、全井lower/middle/upper/exit与Boss房连续母版已内部装。第3/4关详细源和失败见 WHOLE_MAP_REDESIGN.md / HANDOFF_PRODUCTION_4.md。
- 第四关天花管 `49cd61b1` 与原enemy2c/2d脱落sprite98统一；两次机关抽样通过，完整连续/真实START专项待。升降梁 `59a82679`，实际IRQ2、8种fine相位、删enemy后尾IRQ仍授权，solo5777/coop5805全帧PASS；升降真实START和完整高清连续仍待。
- 第四关旋转枪 `f85d0a74`为三种四向对称+毁坏；顶部隐藏发生于CHR内部扫描行，不是整tile。原行权限66负例通过。蒸汽/局部电弧 `b6eb2b27` 原暂停时钟驱动，实战START300帧PASS，但不代表全工业动态完成。
- 第四关Boss/管/光束/整房分别 `d11bc8ae/5984f9a6/6629b9f4/fa3dab53`。连续solo3573/coop1507包含原states4..10与管2/3/4/5/7/8，beam1888/353，最新技术PASS；首轮solo46708仍失败未修，保留记录。
- 第1关仅部分连续母版，接缝等待修，认可风格 `public/art-direction/v2/stage1-unified.png`。第2关连续俯视通路、炮台/坦克/门洞/Boss/exit内部装，全滚动艺术终验仍待。
- 第3关连续0..5120，原地震15段按实际PPU列驱动，两模式1103帧通过；碎屑真实START专项待。堡垒独立IRQ地面接入，所有Boss阶段美术还未全验。
- 第7/8关连续整关新母版尚未完成；第8关旧arena band与毁坏87900问题勿漏。379角色绑定数量不等于全动作完成。
- 标题、16 AREA简报和结局六状态已有真实图与内部接入；仍须全部新资源最终完整回归。不要以旧PASS替代最终连续验收。

## 音乐高清化：之后每次交接必须持续保留直到完成

用户原参考：`https://www.youtube.com/watch?v=uSXcfiArtIA&list=RDuSXcfiArtIA&start_radio=1`，单视频 `https://www.youtube.com/watch?v=uSXcfiArtIA`。官方oEmbed核实标题“[BGM] [AC] スーパー魂斗羅 エイリアンの逆襲 [Super Contra]”，上传者user6681。**仍未下载、试听、截取或接入高清配乐。** AC街机参考不能直接当NES八关曲目。

`py -3.11 -m pip install yt-dlp`已完成；公开提取遭YouTube人机验证。未读浏览器cookies。web也限流。不能编造时长、曲目、音质、循环点或试听结论。

- `scripts/capture-native-music-events.mjs` 独立solo91844/coop91122，各45只读检查，14 BGM曲号，83/82次事件。报告 `output/music-hd/native-events-{solo,coop}.json`。
- 原SOUND_CODE $010a..0f、FLAGS $0116 bit0、PAUSE $016c。曲号28/2b/2a/29/2c/2d/2e/2f分别关1..8，29与2e同曲谱但事件分开追踪；30/31/32 Boss，33 clear，34最终clear，35 GameOver（本电影未观察），36 ending。标题/AREA/死亡/Continue等仍需专项。
- 原bank-c六逻辑槽共享硬件声道，0/4共pulse1、3/5共noise且3用DMC。当前 NesCore.ts混合APU→8192ring buffer→44100AudioContext/ScriptProcessorNode。**不能mute整APU换BGM，否则枪声爆炸一起丢失。**
- `scripts/probe-native-sfx-output.mjs`只读原积分值，原sample之前tap精确noise积分再调用原函数，输出独立副波形。独立900帧baseline原混音逐采样哈希与CPU/PPU序列化一致 PASS；`sfx-output-parity.json`、`original-output-probe.wav`、`sfx-output-probe.wav`已保存。尚未试听/生产接入，声道所有权跨采样边界、滤波尾音/听感仍待，不能称音效分离完成。旧“noise低4位丢失”已由精确tap修正。
- 下一步：取得可听来源并实际试听、标曲段/循环；完成不改原APU/CPU的音乐与SFX输出所有权/混音；按真实原事件接八关/Boss/标题/结局；实测循环接头、响度、死亡/切关/暂停恢复/双人/原版高清切换与完整结局。

完整持续追踪 `MUSIC_HD_TRACKER.md`。音乐未验收前，后续任何交接都要保留链接、现状与下一步，不能因正在画地图而遗漏。

## DTOD / 开源工具核查

已查GitHub公开索引，不能确认准确DTOD。`GAME_3D_RESEARCH.md` 与 `output/research/game-3d/` 保存4仓README/精确commit/目录/部分源码：2Dto3D为视频立体化，Depth3D为ReShade深度后处理，Zaxnes为NES profile体素，Effigy为离线模型/绑定/动作。均未安装运行，没有“已转换本游戏”的结果。

可借鉴原对象身份到明确深度/遮挡配置、同一模型离线渲染完整动作。不要替换原模拟、照搬ROM宽屏hack或把体素积木当次世代材质。本机识别Radeon880M，不假定支持Effigy文档NVIDIA16GB/特定RX9070路线，不擅自下载大权重或让工具研究阻塞制作。

## 环境、进程和直接继续命令

无生图cell、无检查/采集任务运行。交接检查时仅无HMR验证server5177，PID56768，命令 `node scripts/serve-verification.mjs`。PID只作快照，接管先查实际监听/命令行再复用，不重复占端口；改TS后验证server模块可能缓存旧代码，核实后重启再验。5176可能另有旧Vite。不要复用本聊天旧exec session。

Playwright：`C:/Users/lxx/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs`。
Chrome：`C:/Program Files/Google/Chrome/Application/chrome.exe`。
Python用 `py -3.11`；`python`可能WindowsApps占位。ffmpeg已可用。

在项目根运行（下列 PW 仅为说明，执行时替换成上面的绝对路径）：

```text
node scripts/serve-verification.mjs
node scripts/build-physical-production-references.mjs
node scripts/install-stage-six-lower.mjs
node scripts/check-whole-scene-candidate.mjs PW 6 55612,55800 --layers --url=http://127.0.0.1:5177 --output=output/whole-map-redesign/新目录
node scripts/check-late-stage-horror.mjs PW
node scripts/check-late-stage-horror.mjs PW --coop
node scripts/check-late-stage-horror-pause.mjs PW
node scripts/check-cliff-rgba-source-candidate.mjs PW solo
node scripts/check-cliff-rgba-source-candidate.mjs PW coop
node scripts/diagnose-world-render-stability.mjs PW 60283 output/whole-map-redesign/新诊断目录 --coop
node scripts/test-cliff-world-addresses.mjs
node scripts/test-native-scene.mjs
npm run verify:depth
npm run build
```

通用checker默认5176，长回放显式5177避免HMR清window.lab。`--recorded-intro`只是诊断：JSNES toJSON漏APU会导致RNG分歧，不能把存档续播冒充开机等价。失败截图/JSON不能覆盖丢失。纯技术PASS不等于美术验收。

真实素材继续使用内置image_gen与imagegen skill；看原图再编辑，保留生成PNG和完整prompt/provenance。内置失败可重试，不能擅自切CLI/找密钥或用程序画图代替。全部文档仍不加时区标注。

接管后直接开始实际检查/制作6关连续场景及6/7/8恐怖动态，并继续推进音乐与未修稳定性；完成全部八关目标后才制作最终包。
