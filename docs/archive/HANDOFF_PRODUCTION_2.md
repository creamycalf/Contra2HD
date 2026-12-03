## 制作3接管入口

用户已要求新开“魂斗罗2 HD｜八关完整版制作3”继续实施。最新权威文档为 HANDOFF_PRODUCTION_3.md；本文以下进度为历史，存在过时陈述。单人八关含完整结局已独立通过，双人前七关已独立通过，第八关窄平台仍未通过；103页场景资源已接入，最新构建51模块通过，尚未最终交付。全部生图已落盘安装，无待恢复请求。
## 当前继续实施状态

- 单人 solo-eight-stages-fullcredits.fm2 已独立从开机重放91844帧通过，八关全部清除并到达原版完整字幕结束。保留较短89400帧文件，不覆盖。
- 双人 coop-stage-3-clear.fm2 已独立重放39151帧，确认前三关清除且模式始终为2P，双方自然生命均保留。第四关首轮42267失败，现对齐入口39997帧的 coop-stage-4-aligned.fm2 正在重新搜索；不能宣称双人八关完成。align-coop-entry.mjs只发手柄。
- 新增 NativeEndingRenderer：真实生图山云景与直升机两帧；原版RAM控制直升机位置、姿态、字幕滚动与结束状态。六个真实结局存档只读/稳定/经典模式区别检查通过，证据 output/ending-hd。直升机按alpha裁切回原版bounds。
- 最终Boss额眼三态和面部小眼两态使用eyes-v2.png接入，五个真实战斗样本各2部件，精灵/边框保护、错CHR拒绝、只读稳定检查通过。生成图预览的棕色属于透明像素RGB，角点alpha=0，未做RGB抠除。
- 第八关Boss战CHR108/110的15模块arena图集已安装，真实战斗捕获 output/stage-8-hd-final-phases。上下地形主体已高清，底部半模块歧义仍残留原图，面部小眼截图在新接入后尚待重新捕获。
- 八关共166个早期静态布局漏掉的动态/低频模块全部完成真实生图并接入（15页），其中第一至三关4页为中断后按图核对恢复，提示词缺失如实记录。第四至七关8页完整prompt已存 output/scene-missing/production-jobs-b.json。入口回归全部通过；这不证明全关完整美术覆盖。
- 第一关旧RGB页仍有黑色矩形；02/03/04页已真透明v2，其余01/05/06/07/08/09页正在修订。不能按颜色运行时抠除或回退RGB贴片。
- 最近构建50模块通过。仍需第一二关旧RGB页、场景边界/动画/接缝、所有Boss阶段、全流程视觉与双人八关验证和最终一键交付；没有发布最终ZIP。

## 单人八关流程已独立通过（2026-11-25）

- solo-eight-stages-ending.fm2 从开机独立重放89400帧，报告 solo-eight-stages-ending-lead-0.json 为 PASS-CONTROLLER-PROGRESSION。八关全部可玩、八次原版清除、GAME_COMPLETED=1、600帧结局成立；最后一关清除帧88135，结局入口88800。只认证单人输入流程，不代表美术或双人完成。
- solo-eight-stages-fullcredits.fm2 为91844帧，延续到原版 CREDITS_ROUTINE=4 后180帧；结局原图和状态在 output/ending-native，正在独立复验。
- 第八关窄平台搜索已解决：screen>=9使用16帧步长、12层、宽10的完整按键方案，去重包含实际世界X。保留 solo-stage-8-clear.fm2 与 stage-8-boss-prefix.fm2；禁止覆盖稳定通关输入。
- 双人搜索支持 plan-controller-route.mjs 第5参数 coop，输出 planned-coop-route.fm2。create-coop-controller-prefix.mjs只用原版菜单和手柄把两名角色在第一关对齐。第一关5849帧清除，均未死亡；coop-stage-1-clear.fm2已保存，plan-coop-campaign.mjs正继续第二至八关。未独立验收双人全流程。
- 第八关purple/teal两组18模块变色图、三页37个动态/低频模块已接入。新增 build-missing-scene-references.mjs 审计其余关卡缺项，不能再只按静态layout频次生产。
- NativeSceneRenderer已按完整核实模块绘制，不再把生成轮廓裁回原版不透明像素；精灵及边框保护、同帧稳定、只读检查在八关入口全部通过。第一关02/03/04页已有真透明v2，其他RGB页仍待修正，真实画面还有黑块/接缝/边界缺项。
- 飞行武器胶囊07补palette1映射，共318角色/敌人/特效映射。八关入口特效回归通过；全动作验收仍未完成。
- 最终Boss真实捕获 output/stage-8-movie：主躯体和额眼三态已显示；额眼之外还有面部小眼两态（原版50/51切185/186），原图残留已定位，五态新图制作中。Boss战场景使用CHR108/110，15模块参考arena.png已提取并生图中；不能当现有默认场景图已覆盖。
- 结局高清山云景和直升机两帧正在制作。仍须完整美术精修、Boss全过程与双人八关验收、一键最终交付；没有新最终ZIP。

## 当前制作继续点（2026-11-25）

- UI新增 NativeMenuRenderer：真实生图title-logo-v1.png用于启动面板与原版选择菜单；原版RAM决定单双人选择、闪烁、AREA卡片、GAME OVER与CONTINUE/END。分数按原版三字节BCD附加0显示，生命直接读取。标题原版SELECT切换只读检查通过，卡片只完成模拟状态检查，结局未做。
- 主程序单双人开局、左右、卧倒、跳跃、仰射、暂停、画质切换和重开浏览器回归通过。旧测试误在开场落地前检查卧倒，现等待真实PLAYER_JUMP_STATUS=0且state=2，不使用固定落地高度。
- 第八关主体和三种眼态均已真实生图并接入清单。原版参考由build-kimkoh-reference.mjs和build-kimkoh-eyes.mjs复现，尚未实际Boss战验证。
- 第八关搜索到踏压天花板screen9后数次失败；稳定前缀stage-8-stomper-attempt.fm2的81594帧可继续。发现该区X_SCROLL被分段滚动锁住，最新规划器以机关$079c+slot/$053c+slot组合读取进度；已启动重搜。禁止把失败输入当通关。
- 第七关完整Boss战捕获 output/stage-7-hd-phases（73800到77724）；头部/核心各三态已接入，样本每帧两部件匹配。仍需接缝精修、全局地形/动作/特效覆盖、八关单人及双人结局验收。

## 前七关真实输入验证更新（2026-11-25）

- solo-through-stage-7.fm2 已独立从开机重放78519帧。第七关原版清除帧77707，第八关可玩入口78518；七次清除均观察到。报告 solo-through-stage-7-lead-0.json 状态 FAIL-NO-COMPLETE-ENDING 正确：尚未通过第八关及结局。
- 第七关Boss三种头部、三种核心真实生图已接入，73500/73800/73856实际背景上的隔离验证均为780块、2部件，保护精灵/边框、只读、同帧稳定、错误CHR拒绝通过。真实画面 output/stage-7-hd-boss；头部/胸口横向接缝待精修。没有用资源数宣称完工。
- 第六关残骸帧只有全部可见CHR块一致时才允许无活跃Boss显示，避免错误匹配后续Jagger战区；六个战斗/残骸样本检查通过。
- 第八关Kimkoh主体由原版screen22、CHR112/114解码并真实生图，已建立清单；眼部三态制作中，尚未实际战斗验证。

## 后续实施记录（2026-11-25）

- 第七关蛋壳已突破，stage-7-screen8-prefix.fm2 从开机独立重放70376帧，前六关清除和第七关进入有效；报告仍为未完成八关。搜索进一步到达Boss，stage-7-boss-prefix.fm2保留73856帧，output/stage-7-movie为从开机真实输入捕获。
- 第七关Boss主体真实生图已安装；原版三种头部和三种核心状态由 scripts/build-temple-parts.mjs 解码，阶段图集正在制作。原版核心与头部生命在闭合时分别存于 $0748/$0756，规划器已修正并排除酸滴消失造成的虚假伤害评分。尚未通过第七关。
- 第六关毁坏洞穴 face-3-v2.png 恢复三条骨带，完整提示词在同目录provenance。渲染器新增残骸帧许可，Boss消失后仍须逐块验证原版CHR；60000/60300帧加入检查。
- replay-controller-movie.mjs 增加八关可玩状态、八次清除、原版GAME_COMPLETED及180帧结局判定；只认证输入流程，不能认证美术。extend-controller-transition.mjs支持最终关结局延续。
- 八关双人、后两关通关、完整Boss阶段、UI/结局与美术精修仍未完成；不发布中间态包。

## 制作2接管后的实施（2026-11-25）

- 第八关十二页素材已按原版参考逐页核对恢复，安装到 public/hdpack/scenes/stage-8；恢复索引与提示词摘要见 output/scene-install-stage-8-recovered.json。八关前景现为85页资源接入，不等于全场景覆盖。
- 第八关入口240帧浏览器诊断通过：实际场景替换、精灵/边框保护、同帧稳定、模拟状态不变。证据 output/native-environments-stage-8；截图仍显示配色变体、部分模块/边缘及敌人缺项。
- 红色金属弹丸06增加palette1映射，复用已有真实生图，保留精确CHR限制。合并清单317映射。八关入口特效回归通过，但入口样本未观察到06，尚需真实战斗验证。
- 第七关从69776帧前缀继续600帧向下跳射后到达纵向第八屏，稳定前缀 stage-7-screen8-prefix.fm2（70376帧）。这仍是离线规划结果，未独立重放确认通关。
- 规划器新增先跳后向下射击动作、五步方案完整执行，以及第七关骷髅Boss特殊生命变量读取。正在继续搜索；八关单人/双人和最终美术验收未完成。
- 第六关毁坏洞穴三条骨带正在重制；新最终包不存在。

# 魂斗罗2 HD｜八关完整版制作2：继续实施交接

更新日期：2026-11-25。本文优先于 FULL_GAME_HANDOFF.md 和 DELIVERY_STATUS.md 中较早的进度叙述。旧聊天已停止修改，由新聊天独立接管同一目录。

## 用户目标与授权

实际工程：F:\aiworkspace\codexworkspace\rea\FCHD\Contra\superc-hd。主项目没有 Git 仓库，不创建无意义 worktree。用户要求继续做最终八关完整版，不发布中间态、不每步询问是否继续。最后一次用户指令是写交接后新开“魂斗罗2 HD｜八关完整版制作2”并继续完成任务。

原版规则、布局、AI、武器、跳跃、碰撞、镜头、双人合作全部保留；全部美术采用真实生图、统一高清 2.5D 质感。第二、第六关是俯视。必须完成真实单人和双人八关流程及结局验收，一键本地交付。入口诊断、资源数量、构建通过不能冒充完成。未知对象保留原图，不能伪造已覆盖。所有新建、更新文档不添加时区标注。

先读 AGENTS.md、本文、FULL_GAME_HANDOFF.md、DELIVERY_STATUS.md。查看 public/art-direction/v2/stage1-unified.png 了解认可方向，再看 output/stage-5-hd-boss/frame-54000.png、output/stage-6-hd-boss/frame-60900.png 了解真实现状。

## 当前事实与剩余工作

还不是完整版，没有新最终 ZIP。旧 output/releases/SuperC-HD-actor-preview.zip 只是旧角色试玩，不能改名发布。

- 八关原版引擎已有；正式路线是 NativeSceneObserver、NativePresentationObserver、NativeHdRenderer，禁止回退旧 RGB 贴片或自制物理。
- 第一至七关前景图集已接入：15、14、8、10、7、9、10 页，共 73 页。但这是去重模块素材接入，不代表全关完整高清覆盖。实际 CHR/调色板变化、接缝和模块边缘仍有明显原图残留。
- 第八关十二页实际生图已发出，原始生成图片落地；尚未完成逐张确认、复制到工程、映射安装。见下文恢复方式。运行时第八关前景尚未接入。
- 八关独立远景已接入，有限视差，不循环铺单张概念画。
- 角色/敌人/效果映射合计 316（旧 186、特效 25、新敌人 105），仍有未覆盖帧、配色和动作精修。
- Boss 第一至六关主要主体/部分动画已接入，详情如下。第七、八关 Boss 尚未制作接入；各关完整爆炸、出场、毁坏阶段也未全部验收。
- HUD 只有生命勋章已做。标题、菜单、过关卡、GAME OVER、结局尚未完成。
- 已独立从开机用手柄按键连续通过前六关。第七关搜索卡在纵向 screen 7 的可射穿蛋壳区域。第八关和完整双人均未验收。
- 交接前 npm run build 成功，48 modules。不等于全流程/视觉验收。
- 工具中断后 functions store 已清空，旧 exec session 不可续接；检查进程表未见游戏规划/Vite任务仍运行。新聊天需要重启开发服务和搜索，不要等待旧 session。

## ROM 与规则权威（已处理，不再问用户）

用户回答“没有”其他未修改 ROM。旧文件自带不断写 255 生命的 hack，已备份 output/rom-audit/original-hack/superc.nes。
现行 public/roms/superc.nes：262160 bytes，SHA-256 c9cb2aab9363775d17e40880487394e019db1b4fae66ba92f0d95a3a690c6ee3。
完整 128KB PRG SHA-1 2653456c91031dfa73a50cab3835068a7bface8d，精确匹配美版程序；CHR 仍为本地修改版，不宣称整份文件原版转储。
参考 references/nes-super-c，commit be6ccce97a73ce1ea0d3ebace85e22fca01e4ed9。符号 output/rom-audit/reference-build/restored.dbg。scripts/rebuild-reference-rom.mjs --relocate-audio 修复 bank1 音乐提前 73 字节陷阱。253 精灵定义一致，八关 1504 模块布局保持不变。public/roms/SOURCE.md 有完整记录。

## 连续真实单人输入与搜索

稳定文件 output/controller-validation/solo-through-stage-6.fm2，共 62200 帧。独立报告 solo-through-stage-6-lead-0.json。
六次清除帧（报告零基）11589、20528、32782、46633、54434、61385。
第二至七关可玩入口帧 12402、21339、33593、47447、55246、62199。
只发送手柄，不改 RAM、生命或存档；自然死亡和奖励生命保留。报告 FAIL-NOT-ALL-STAGES 是正确的，因为还不是八关。

scripts/replay-controller-movie.mjs 从开机独立重放；搜索内部回滚不能做验收。
scripts/extend-controller-transition.mjs input.fm2 output.fm2：从已清除输入继续空按键直到下一关可玩入口，避免尾部闲置死亡。
scripts/plan-controller-route.mjs input prefixFrame decisions：离线按键规划，覆盖 output/controller-validation/planned-route.fm2/json/png。每次新搜索前保存旧前缀。
scripts/lib/machine-checkpoint.mjs：完整对象图检查点，jsnes 原生 JSON 缺 APU/控制器/PPU 状态不能可靠搜索；这只限离线规划。
scripts/probe-controller-obstacle.mjs input frame：对六种动作各走600帧，输出 probe-*.fm2/png，仍需独立验证。

关键前缀：
- stage-7-failed-prefix.fm2：旧失败路线，63248前可用于重新搜索。
- stage-7-shaft-prefix.fm2：第七关下降进入蛋壳区，66872帧位置 x142,y163,yscreen7。
- stage-7-eggshell-prefix.fm2：搜索保存，69776帧可继续；已破一部分蛋壳。
- 当前 planned-route.fm2/json：最后保存日志70760，仍第七关screen7，x134,y101，世界y1892；不当通关。
- solo-through-stage-5.fm2 55247；solo-through-stage-4.fm2 47874 末尾有闲置死亡，应从47447继续，不用47874。

搜索器最新修改：
1. 读取实际显示位置 $054c/$0532。旧 $cc/$ce 是计算临时值，实测碰斜坡时 $cc 变0但实际玩家仍142，造成错误评分。
2. 动作增加 drop/drop-right/drop-left（down+jump），尚不足以自动解蛋壳区域。
3. 五步 beam（每步24帧、宽5、深5）用于第5/7/8关纵向非Boss。增加原版蛋壳伤害评分 eggDamage()*90，最新一轮只运行到70760被中断，未解决。
4. 第六关目标包含64/65 Boss，伤害类型允许2e/69/6a/64/65/66；因此六关已通过。
5. 原版蛋壳有三次受击状态，读 bank-0.asm bullet_eggshell_collision/set_bg_col_destroyed_eggshell。碰撞表 $0400-$047f，副表$0480-$04ff记录耐久；每字节两个16px块。必须跳起向下射击。程序 down+jump 只对 surface1浮动平台穿下，surface3蛋壳要打碎。
6. probe-down-jump 从66872持续600帧只把scroll49推进78，仍screen7；不要当已解决。
7. 第七关 tile routines bank-6.asm 4613附近：screen5换CHR顶半40，screen8换底半42，screen12换Boss44/46；总共降到12。第八关还会周期换紫/绿/蓝绿配色，当前只生成紫版不够！

## Boss 与渲染

NativeBossRenderer 精确读取实际显示 CHR，每8行匹配，保护未知原版精灵/边框，不写模拟状态；body+独立部件/原生帧切换，无自造动画时钟。
- stage-1：直升机21，六旋翼和舱门/炮台，实际 output/movie-presentation。
- stage-2：坦克69（目标2e），左右炮座完整/损毁、许可地面，output/stage-2-hd-boss。
- stage-3：堡垒4b，全机+四配色核心，partUnderlay body 修复重复核心；机械蜘蛛4e九姿态 wholeFrames，独立目录 stage-3-spider。蜘蛛红弹仍原图。
- stage-4：吊灯42/九臂43，133块+9部件实测；背景长激光44是PPU tile D2不是OAM！新增 NativeBackgroundEffectsRenderer，public/hdpack/effects/background.json，chandelier-laser-v1.png。每扫描线CHR/palette许可，分连续条带绘制。scripts/check-background-effects.mjs 实际43800隔离PASS（364像素、保护损伤0、只读/稳定/错误CHR拒绝）。
- stage-5：Krypto59（不是51），body0..4-v1，五唯一原生开合状态，左右口区域随原生图切换。scripts/build-krypto-reference.mjs 解码bank8表，CHR顶90、底6，不能误用连续银行。native顺序0/1/3/4/5，manifest重排[2,0,1,3,4]使closed为base。53700/54000/54300隔离PASS。实际output/stage-5-hd-boss。绿色金属地面和红弹仍原图。
- stage-6：Suspicious Face64三嘴态+毁坏洞穴，目录stage-6-face；Jagger65两嘴态+左右眼各三方向，目录stage-6；蛇66已用共享敌人图。scripts/build-stage-six-boss-references.mjs 解码bank8 suspicious_face_bg_ptr_tbl 和 jagger_froid_eyes_ptr_tbl，真实59400/60900捕获。scripts/install-stage-six-bosses.mjs、output/stage-six-boss-install.json 有路径/完整提示词。59400/59700/60900/61200隔离PASS，Jagger182块2眼。实际output/stage-6-hd-boss，60900可见高清Boss/蛇，同时明显原版骨墙/红色地面/红弹。
- 第六关毁坏洞穴生成图 face-3 把原版三条弧形骨带简化成一条，需重做；各嘴态主体存在生图细节漂移，需精修。Jagger出场15阶段未完整接入验证。parts眼图预览背景可能透明RGB残色，检查alpha再判断。
- stage7 Temple of Terror51，核心52/54，酸53；stage8 Kimkoh6d，踩顶49、气口6c/泡6b。均待做。

scripts/check-recorded-boss-render.mjs Playwright路径 stage 支持1..6。它只检查隔离与只读，不是完整视觉验收。
scripts/capture-movie-presentation.mjs Playwright路径 输入FM2 URL 输出目录 minimumFrame：从开机每300帧PNG/JSON捕获。JSON包含RAM/背景逐扫描线CHR/nametable/palette/scene，不含完整OAMdump。
scripts/lib/boss-reference.mjs cropNativeBoss/renderNativeBoss/renderNativeParts 用于解码原图参考。

## 前景素材恢复与质量

public/hdpack/scenes/manifest.json 已有1..7全部页，来源/提示词在各stage目录provenance。模块原图在 output/scene-atlas-references/stage-N-page-XX.png/json；各关modules在output/scene-production-observed。
安装器 scripts/install-scene-art-batch.mjs 输入数组{stage,n,path,prompt}，复制图片和定义、更新manifest；不要用滤镜替代真实生图。
第七关page07初稿错添红色，已生成修正并安装（output/scene-install-stage-7-correction.json）。
已有脚本和资产不应重新从零生成。

第八关原始生成目录：
C:\Users\lxx\.codex\generated_images\01a20cca-16ff-7483-9e8a-fca8a7f10621
本轮已看到的图片文件（exec-前缀）：
667a85a7-7fe9-4f90-a83a-95d6b939700e（page00）
c2826648-8bf2-416e-a47e-0837edf30168（page01）
11820785-6c75-4a4e-a4c4-d4553a739243
5599cf86-f8ed-4985-b761-dc9abee4a143
711a9fcb-3cf1-4d51-8e94-25fbd9939d6a
471e6c7d-60db-422a-b735-2939e1723e81
473871ce-6518-4839-bf3c-d617934dc26a（page07）
6b696895-44a3-4f80-a1e6-670696d4e941（page06）
52463328-392e-4c49-b95e-af2c79ad9781
77bad85d-fbe8-4742-b296-9514484987fd
b9f4f955-4519-4523-be15-548b3a878c54
0d578dff-7e77-4112-a11f-3841b506f6b5
均加 .png。除明确标注外，顺序不代表页码，必须与原图逐张比对后登记。工具store在中断后丢失，不能依赖load。最后四张还未目视检查。先确认文件真实存在再复制；若目录条目/路径不符，用Get-ChildItem查真实FullName。

生成提示词核心（非遗失的完整逐调用记录）：Exact 4x4 equal cells, each cell matches native reference normalized geometry; Super C final alien lair, purple chitin/fibrous tissue with magenta highlights, original oval rings/interlocking ridges/slopes/columns; green marks only at original positions; all black void transparent; orthographic side view, realistic 2.5D upper-left light; no new platforms/borders/gutters/people/text/scenery, no pixel art. page11骨质变体为ivory/charcoal。如恢复提示词需如实标“从交接恢复的提示词摘要”，不能伪称完整原始记录。

重点缺陷：
- 第4关顶部左右x0/224边缘未命中，中央x32..192可匹配，不只是歧义问题。
- 第3关Boss地面、5关Boss绿金属平台、6关Boss骨墙/红地面仍原版，需按实际CHR/配色补完整模块。
- 第8关原版调色板周期紫/绿/蓝绿，现有只紫色资产不能满足运行时；需按源状态做真实素材/映射，不能无依据放宽CHRguard。
- 零散8px原图边缘、素材几何/接缝、生成细节漂移需实际全程清理。
- 原生sprite code06红色palette1弹丸还未替换，共享06只有palette2。不要直接假装已有覆盖。

## 启动与验证命令

PowerShell在实际superc-hd目录；Node已安装。npm run dev -- --host 127.0.0.1 --port 5176；npm run build；双击启动游戏.cmd使用5178构建服务。
Playwright：C:/Users/lxx/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs
Chrome：C:/Program Files/Google/Chrome/Application/chrome.exe
Python：py -3.11，仅用于原版数据诊断/解码，不用于画图代替生图。
内置image_gen是生产生图工具，先读imagegen技能和参考图；保留原始生成文件，工程使用资产必须复制入public并记录provenance。

建议紧接着做：恢复第8关已生成素材并安装；解决第7关蛋壳按键搜索并独立重放，再完成第8关和真实双人；补7/8 Boss、场景变体、红弹/动作/全部UI结局；完成实际全程视觉覆盖和规则回归；最后构建一键交付包。不要以交接或部分成果结束用户的制作目标。

