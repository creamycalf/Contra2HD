# 魂斗罗2 HD｜八关完整版制作8

日期：2026-12-03

用户要求写交接并新开“魂斗罗2 HD｜八关完整版制作8”，继续制作到可交付。制作7在本交接完成并启动新聊天后停止修改同一工程，避免并发覆盖。当前仍是开发版本，不是最终美术交付版，没有最新最终ZIP或覆盖全部最新资源的完整八关实录。

## 工作目录与最新授权

- 实际工程：`F:/aiworkspace/codexworkspace/rea/FCHD/Contra/superc-hd`。Codex项目Contra2HD的项目根目录是其父目录`F:/aiworkspace/codexworkspace/rea/FCHD/Contra`；运行命令先进入superc-hd。
- 继续同一目录，不建worktree，没有子代理授权。用户已授权使用Git和指定GitHub仓库，取代此前“不使用Git”的旧条目。
- 用户反复要求持续完成，音乐先延期，其余不能只写计划或不断询问是否继续。新聊天直接产生可验证的美术与工程成果；不要以中间包或概念图代替最终交付。
- 所有新建、更新文档均不添加时区标注；日期只写日期。
- 先读AGENTS.md最新条目、本文、WIDESCREEN_COMBAT_2026-12-03.md、PRODUCTION_7_PROGRESS_2026-12-03.md、RESOLUTION_AND_MOBILE_ART_2026-12-02.md。制作6的已安装Boss、6/7/8关机制与历史证据详见HANDOFF_PRODUCTION_7.md及其进展文档，不能丢失那些未完成项。

## 已经真实上传的Git基线

仓库：https://github.com/creamycalf/Contra2HD 。分支main，提交`9db20059a26218d2b1180ee4f7b94cc2c780a0b8`，标题为Import eight-stage HD project with verified tower art and widescreen groundwork。

此提交不是仅存在本地：远端main SHA核对一致，全部479个唯一LFS对象、约957MB已上传；从远端实际下载stage-1-tower-storey-v5.png，其SHA256与正式源图一致。关键证据：

- `output/production-7/github/remote-verification.json`：PASS，远端tree1759条目，禁止文件0，下载素材hash匹配；记录的工作区干净状态属于该次核验时点，写本交接后会有新文档修改。
- `output/production-7/github/committed-source-hashes.json`：1168个提交中的源码/正式hdpack文件与塔楼安装后完整流程快照逐文件匹配，448个被核查的LFS指针hash匹配；ROM和本地ROM来源说明未提交。
- 本地`git lfs fsck`通过。

根工程已初始化Git；图片使用Git LFS。`.gitattributes`保留文件实际字节，避免行尾转换导致源hash失配。`references/nes-super-c`是干净的上游子模块，固定`be6ccce97a73ce1ea0d3ebace85e22fca01e4ed9`，上游https://github.com/vermiceli/nes-super-c.git 。不随意改写上游或将其当普通目录再次添加。

克隆后需要git lfs pull、git submodule update --init --recursive、npm ci，并自行放置本地ROM到public/roms/superc.nes。原本地ROM仍在，不需要重新下载。README已有启动说明。node_modules、dist、ROM、绝大多数约19GB历史output和凭据没有提交。原始正常单/双人FM2输入作为例外保留在output/controller-validation；Git中verification/production-7是精选证据快照，不是全部本地诊断存档。

用户明确允许读取`F:/aiworkfb/githubtxt/githubconfig.txt`中的GitHub配置。不得打印、提交或放进日志中的token/恢复码；不要读取不必要的恢复码文件，不要把凭据写入origin URL或持久Git配置。上一轮“临时askpass助手＋ExecutionPolicy Bypass＋推送”的组合命令被自动审批拒绝，未执行，不要重试这个组合。后续获准并成功使用的是进程内、仅GitHub URL作用域的http.extraHeader，凭据只在该命令进程环境中存在。

网络问题与解决：Git直连曾TLS失败；系统现有代理为本机7897端口，Git没有自动继承。采用系统DefaultWebProxy得到的代理，Git本地http.proxy及命令进程HTTP_PROXY/HTTPS_PROXY沿用它，保留证书校验。Git用schannel、HTTP/1.1。第一次LFS批次在约300MB时EOF，后来lfs.concurrenttransfers=2、lfs.keepalive=1、lfs.activitytimeout=120续传全部成功。不要因此关闭TLS验证。以后先检查实际代理状态，不假定旧环境变量仍在。

## 原版原则与新增宽屏要求

原版兼容模式继续由原ROM决定玩法、地图、碰撞、斜坡、敌人行为、武器计时、镜头和流程；美术采用独立原创设计，原版与其他游戏只用作可核查分析参考。禁止将逐32像素贴片、滤镜、插值或程序化人形称为完成高清美术。第一关明亮室外基地，第二关金属设施，夜间树林保留夜景并用分层照明保可读性，第6至8关恐怖巢穴不能统一提白；第7关直角骨甲只改外观，不改原坡面及破坏范围。第二、第六关为俯视。

用户新增指出一代“地图画宽但战斗仍限256x240”，要求本工程也解决。此前只做非交互侧扩展不能满足此新增要求。当前方案是保留原版模式，独立推进真正宽屏战斗；独立模式是实施方案，不是用户指定的菜单文案。

**真正宽屏尚未接入游戏。** 当前style.css仍固定256/240，NativeRenderResolution仍返回原比例整数倍；没有发布一个实际宽屏战斗开关。

已完成的定位和基础：

- `scripts/audit-native-combat-bounds.mjs`：原始开机单/双人各12000帧，分别保存30个右边缘子弹清除及30个边缘敌人激活样本；无RAM写入或ROM补丁。报告`output/production-7/widescreen/native-bounds-audit.json`。这是状态观测，不是执行PC分支追踪。
- 原bank-0 handle_player_bullet使用单字节$0588..$0597，X回绕到0..7后清除；bank-3 update_enemy_pos/apply_x_velocity以#$06为边缘回收条件；bank-4横向关卡敌人加载绑定X_SCROLL检查点和下一原生屏。不能只修改CSS或一个边界常量。
- `src/emu/WideCombatDomain.ts`提供有符号世界坐标、统一视区/激活域、射程和边界分离、覆盖拒绝机制及扫掠线段碰撞基础。`scripts/test-wide-combat-domain.mjs`在16:9、16:10下通过；旧256宽域或缺失任一玩家/敌人/子弹/地形碰撞/敌我碰撞域都拒绝。
- 此模块未被main或实际NES敌人/子弹执行路径使用。测试中的越旧边界飞行与命中不是实战证据。不得启用旧SuperC25DEngine近似引擎、复制独立模拟器、镜像地图或幽灵子弹冒充解决。

后续需要实际接入宽屏世界实体、敌人预激活、背景/敌我碰撞、边界回收、玩家与相机，并处理原14个敌人槽、16个玩家弹丸槽、Boss特殊边界及破坏状态。武器自身射程不能全部取消：俯视#$1a和充能火焰子弹#$0a等属于原武器规则。16:9原高度240需宽约426.667，16:10需384，均超出8位X范围。详细验收矩阵见WIDESCREEN_COMBAT_2026-12-03.md。

## 制作7正式安装的美术

第一关第一座塔楼上层与钢架v5已安装到public/hdpack/scenes/world/manifest.json，总world条目从41增至43；manifest自身enabled:false不代表main没启用，主入口显式load(core,true)。

| 区域 | 图源实际尺寸 | 配准后局部最低源密度 | 正式范围 |
| --- | --- | --- | --- |
| stage-1-tower-storey-v5 | 1729x910 | 6.1875 | registration x2136,y360,w152,h80；完整静态场景clip x2080,y352,w240,h88 |
| stage-1-tower-supports-v5 | 1774x887 | 约12.319 | registration x2144,y440,w144,h72；clip x2080,y440,w240,h72 |

素材来源为内置image_gen，正式PNG均已复制到工程并上传LFS。完整提示词在output/production-7/continuous/prompts.json，精选副本为verification/production-7/scene-prompts.json。材质为暖灰混凝土、红色铆接钢架；registerSceneImage未改碰撞。

使用按X/Y共享地标的registrationGrid，保持建筑轴线和钢柱笔直。新普通连续场景clip覆盖原版已授权的完整静态装饰和空气，原行列/CHR/色板身份保护仍在；它不是取消backgroundEmpty保护的restoreEmptyBackdrop路径。单/双人各三帧的独立新材质测试中，每区真实正向命中，错CHR索引/图案、色板槽/内容四类负例均0字节改变，精灵/边框损伤0，稳定/只读通过。

安装前塔楼单独候选正常开机截图2600/2721/2800/3000已查看：2721旧左侧灰碎片消失，立柱笔直，屋顶/门廊/脚底对应原位置；相邻旧地面仍模糊，不能称第一关完成。安装记录和备份为output/production-7/continuous/installation.json、manifest-before-install.json。安装器拒绝覆盖旧备份，不要为了重跑删除原证据。

第二座塔楼有不同的建筑/支撑结构。参考相似度约94.8%不等于完整同一足迹，未将第一座新图直接复制到第二座。

## 未安装候选与当前具体断点

1. 第一关地面deck-v5（2172x724，局部最小11）和西侧坡道west-transition-v5（1049x1499，局部最小约6.25）均生成；连续候选实战在output/production-7/continuous/seam-gameplay。**仍有重影、旧新清晰度矩形边界和衔接问题，未安装。** 源参考、提示词、网格都在continuous目录。坡道脚本末行地标1498后来修为1499，但修后未重新完整生成候选及复验，不能沿用旧截图声称修后通过。prepare-continuous-tower-v5会先移除同ID再生成，避免已安装v5重复。新生成完整候选含4区，身份脚本要显式--count=4；默认值3不适用。正式接受的tower-only候选仅2区。
2. 塔楼旧v1、full-v2、upper-v3局部密度不达标；upper-v4边缘污染否定，都不是正式安装版本。不要回装，路径见制作7进展。
3. **新卧射四格素材1254x1254已生成，尚未安装或实战验收**：output/production-7/prone/prone-four-v2.png。上排1P蓝色两姿态，下排2P红色两姿态；左为瞄准，右为轻微后坐。源文件exec-9090a7b5-ec1c-48ec-8e06-e128da27928c.png，原工具输出还在本聊天generated_images目录；工作副本已保存在本地工程，不要猜新的生成路径。此次Git提交不包含大部分output，因此候选仍需在当前同一目录接管，不应另克隆后以为候选已丢失。
4. 卧射接入应先实读alpha有效裁切和每格密度，再做候选；沿用原frame code22/23、nativeBounds、CHR/色板和recoil等元数据，只调整图片/图集cell。原1P/2P各61个声明姿态中只有这两帧/人源裁切密度低于6，不能重排其他姿态或修改时机。NativeHdRenderer裁切阈值alpha>=96，cell起点用Math.round，扫描宽高用floor。
5. scripts/find-player-prone-frames.mjs已找到原始输入出现点，output/production-7/prone/observed-frames.json：单人code23在2956、code22在2958；双人两玩家code23都在3283、code22都在3288。双人同坐标可能遮挡，出现/提交不等于两人全部可见，需实际检查后续分开位置与alpha、枪口、脚底、左右翻转和后坐。不要注入存档后把帧号当独立开机证据。

## 分辨率与动作审计

游戏区域物理高度1080要求至少4.5源像素/原生像素，1440至少6，2160至少9；读取真实PNG，不以提示词尺寸或插值算达标。持续采用连续结构区段与统一母版，不能退回32像素拼贴。

`scripts/audit-scene-local-density.mjs`复用实际源点三角划分，用UV映射最小奇异值计算最弱方向。旧41区保守全网格均未过严格1440门槛；第一关upper局部约0.586、第4关部分约0.590、第5关部分严重剪切约0.112。包含透明/裁切边缘，不能据极小值声称所有可见材质都一样差；需结合可见材质及实际画面定位。新正式塔楼2区通过，其他各关没有因此合格。`--require-changed-density=6`是独立生产检查，不是全部历史安装器都已强制调用。

`py scripts/audit-actor-source-density.py`实际执行：379个声明绑定、32图源，空白0；1P和2P各2个卧射不足1440，enemy组67项源裁切密度均>=6；shared3项、native7项不足6。报告output/production-7/resolution/actor-density.json及Git中的verification/production-7/actor-density.json。

不足项：shared code15来自effects-02-11-v3（约5.375）；shared21/22图集约3.5/3.625，但存在NativeLaserArt运行时解析覆盖，应测实际路径，不能仅据图集判最终显示密度。native84..88来自mechanized-v1的电极/电弧状态，约4.344..4.422；native144/145来自serpent-manooki-v1的两种高身紫色组织姿态，约4.61..4.64。不是让全部坦克/蛇重画；以实际帧和CHR绑定定位。这是声明图源密度审计，不是全部实际动作视觉验收或源细节真实性证明。

## 最新流程验收边界

最新正式资源正常回归为output/production-7/campaign-tower-v5/verification.json，已在塔楼安装之后独立执行：单人91844帧/结局3044帧，双人91122帧/结局3052帧，八关进入及清关均8/8。每60帧256x240渲染抽样1530/1518次，每900帧重复渲染/只读102/101次通过，pageerror0，src/hdpack/ROM前后hash一致。没有99命选关或存档注入。Git精选副本为verification/production-7/campaign.json及campaign-source-hashes.json。

这不是逐帧美术、高密屏视觉、全环境动态或最新完整实录。再改资源后需要注明报告版本，不得称旧报告覆盖新素材。

99命16组合最后实测发生在塔楼安装之前：output/production-7/built-trial/ui-report.json，Git副本特意命名built-trial-before-tower.json。真实dist单/双人各8关进入通过，控制台/请求/HTTP错误0；初次favicon404失败已保存，index.html引用现有title-logo-v1.png后修复。**不能把它写成塔楼安装后16组合已复测。** 塔楼安装后仅重新build（81模块）并执行上述正常流程，最新发布前还要重做dist/实际包16组合。

旧2026-11-30 ZIP和25分钟完整视频仍是历史素材，早于多轮Boss/房间/塔楼修订；没有新的最终包、最新完整八关视频或真正宽屏实际通关证据。

## 常用命令与工具

PowerShell，node可用，npm run build。Playwright模块为`C:/Users/lxx/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs`；Chrome为`C:/Program Files/Google/Chrome/Application/chrome.exe`。Python使用py，python命令当前指向商店别名，不能据无输出判脚本已执行。Pillow及numpy可用。

- `node scripts/check-production-seven-campaign.mjs <Playwright> --output=<新目录>`：自启5189，顺序正常单/双人；不要覆盖旧首失败或源hash报告。
- `node scripts/check-scene-candidate-local.mjs <Playwright> 1 2600,2721,2800,3000 <candidate.json> <新目录> --layers`：自启5189，支持--coop及--continuous-from=N。不要与同端口脚本并行。
- `node scripts/check-continuous-tower-identity.mjs <Playwright> solo --manifest=output/production-7/continuous/tower-only-candidate.json --count=2 --output=<新目录>`；coop同理。完整四区候选需count4。
- `node scripts/audit-scene-local-density.mjs <new-materials.json> <输出目录> --require-changed-density=6`。
- `node scripts/test-wide-combat-domain.mjs`、`node scripts/audit-native-combat-bounds.mjs`、`py scripts/audit-actor-source-density.py`。
- `node scripts/check-production-seven-built-trial.mjs <Playwright>`：自启dist服务器5190、真实UI16组合，输出固定built-trial，重跑前保留当前版本证据。不能替代实际新ZIP启动验证。

大多数原历史脚本可能依赖未上传output，先读process.argv和实际路径再执行。不要假定旧服务、sessionId或临时认证环境仍在。只停止当前自己启动的服务。

## 制作8应持续完成

先解决可核查的卧射密度与当前断点，继续全八关场景、人物/敌人/Boss全动作、全弹种、爆炸/道具和环境动态，而非只修一个塔楼。重点1/7/8连续性，其他关不能跳过。真正宽屏战斗需要实质接入和原版模式回归，不以坐标单元测试消项。

最终需要全部最新资产视觉终验、正常原始单双人八关与结局回归、最新完整八关实录、实际包启动及99命16组合、缺图路径/离线启动检查和完整可用包。Git存档不能替代这些交付要求。保持生成、加载、接入、技术PASS、视觉验收、正常完整流程验收各自独立证据。

## 音乐延期持续记录

高清音乐未完成，现有原音乐和音效保留。用户已明确延期，不阻塞其他内容可交付。历史参考：https://www.youtube.com/watch?v=uSXcfiArtIA 。恢复时核对原创或授权音轨、循环、原音效混音、暂停/事件切换与双人/全结局验收。后续交接继续保留链接、状态及下一步。
