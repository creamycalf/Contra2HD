# 魂斗罗2 HD｜八关完整版制作3：接管交接

最新入口补充（2026-11-28）：用户整体纠偏后的权威续作在WHOLE_MAP_REDESIGN.md。已停止逐32像素补片生产，转为完整地图与连续场景。特别注意最新发现的ROM布局256行与原版镜头240行回卷差异，不能沿用源布局Y直接绘图。单双人完整八关和结局输入已独立通过，旧“合作第八关未完成”已过时；美术整体仍未完成，无最终包。下文保留历史事实，冲突时以最新入口为准。

更新日期：2026-11-26。本文优先于 HANDOFF_PRODUCTION_2.md、FULL_GAME_HANDOFF.md、DELIVERY_STATUS.md 的历史进度。用户明确要求新开“魂斗罗2 HD｜八关完整版制作3”并直接继续制作；旧聊天停止修改，防止两个聊天同时改文件。

## 制作3新增事实（2026-11-26）

### 当前续作补充（优先于下方旧待办）

- **最新关键纠错**：NativeMetasprites.nativeOamOwnership原先把所有code1跳过，错误混淆敌人sprite_00空项和玩家player_sprite_00。bank-6.asm:2761确认玩家code1是5块OAM实际入场姿态，第八关78522截图看见原版人物，因审计也跳过code1而漏报。现只跳过非玩家code1，玩家按原版五块授权；已有玩家真生图无需新增。连续审计同样只排除非玩家code1。8状态1884错元组拒绝与OAM只读仍PASS。正在复查1/8关入口、主界面与CPU/framebuffer回归；最新连续报告加载在此纠错之前，因此仍需更新完整连续验收。旧“code1是不可见玩家”文档叙述不准确，不得继续沿用。
- 最新background复查单双313/327状态，总raw45309/49154（仅缺项样本求和），nonzero306/316。output/production-3-latest-largest-gaps截图：第三关29100中央堡垒机关仍原图；第八关78522右上蓝色饰面残留；第四关38707底部IRQ细带；第七关73417待看；第八关86466待看。第三关Boss诊断type75/state7，主体264tiles，核心未画，要核对原palette/CHR及IRQ。diagnose-continuous-bosses现在第5参数输入目录，最近报告被上述4状态覆盖。

- 最新331/342状态已恢复完成。latest-actor-recheck单双均PASS：第四关100/101/92..97的bound=false发生在帧末CHR切库后重新findArt，DMA当时selected素材有效且实际replaced=true/nativeVisible=false；不需要新生图。连续审计脚本现按selected+replaced跳过这些误报。latest-background-recheck单双正在对最新缺项复查（脚本新增第5参数输入目录、第6输出目录）；审计报告原rawFrames不受此精灵误报影响。

- 最新两套连续审计已实际结束：solo91844/coop91122均PASS-CONTINUOUS-PROGRESSION，102/101稳定只读检查全true；最新目录production-3-*-continuous-latest。原图帧4812/3614，缺项组331/342，均GAPS-REQUIRE-REVIEW。此轮发现第四关未在旧缺项基线出现的精灵CHR变体：100/101 palette3、92..97 palette0，待准确状态复核。recover-continuous-evidence-states.mjs现第3参数独立目录，正在独立从开机恢复latest全部缺项previous/state，不覆盖旧baseline。第五关新alpha首稿exec-c3d570e2仍有空洞渐层与缺失岩面，已拒绝未安装，stage-5-first.json有记录，无待恢复生图cell。

- 2026-11-27后续：第一关六个alpha缺损模块已安装。exec-c3018f02六格只接受cell0/5（ID39/3），jobs-b-partial.json明确排除1..4；整页alpha修订exec-aac6b6ff与fresh exec-d1282f25均仍有灰褐半透明孔洞，拒绝。另四块按单块真实重生：218=exec-33842d01、11=exec-818deb18、224=exec-03a6a928、228=exec-05cf7ae5，panel-218-job.json与panels-jobs.json保存prompt/路径。audit-scene-art-alpha最新版这六块仅224仍有1个深部透明采样，其他五块未检出；仍须接缝/小孔轮廓复核。部分单块生成增加了小孔/裂缝，不能将alpha统计等同最终美术接受。
- 第二/四关前述alpha修订复查未再检出内部漏空。主界面单双人开局移动卧倒跳仰射暂停切换重开全PASS；最新test-native-scene3236匹配与CPU/framebuffer/序列化PASS；build53模块PASS。九状态索引/全扫描一致PASS。第一关coop4500/5400/6300和第四关50636实战稳定只读，第一关6300云材质色块接缝明显，未解决。
- 最新连续审计已启动到独立目录，保留旧baseline与准确previous-state：audit-native-continuous-campaign.mjs新增第4参数输出目录。output/production-3-solo-continuous-latest和coop-continuous-latest正在运行，不能提前称PASS；运行加载资源早于之后的素材修订时仍应注明。第一关墙修订加载在启动前。第五关alpha漏空候选6个已提参考stage-5.png/json（20048,55,62,44,122,96），尚未生图；原版灰区为实体岩壁，现素材画成孤立石头导致空洞。

- 2026-11-27接续：第七关73383/73396大块原图确认为Boss头/核心被下边界裁切，旧palette检查误读取y238/239的另一IRQ色板。NativeBossFrames新增matchNativeBossPalette；只用完整可见tile识别部件，每个裁切tile仍逐实际扫描行核验CHR和使用palette后授权。NativeBossRenderer的动态部件mask也改为逐行核验，第二关18774的裁切炮座同步修复。check-continuous-boss-fixes现19实际状态PASS，七关分别1/2部件，wrongPartPaletteRejected、精灵/边框保护、稳定只读通过；dark-parts回归780tile/2部件PASS。最新build53模块PASS。
- 第七关紫卵囊实际另一个冠形态40000已真实生图exec-3165ae49-b844-4f33-90fe-12c8e2362338安装continuous-pod-v1.png；参考/作业output/production-3-continuous-materials-solo-stage-7/pod。其余4候选属于已修复Boss，不生成局部Boss贴片。
- 第二关连续collector13候选中前9个走廊边缘已生成安装continuous-corridor-v1.png，源exec-e82b63af-ca53-4a73-885d-9463db7226d1；初稿exec-ec40c015有多余竖框，已拒绝。最后4候选是坦克裁切部件，已由Boss修复。作业corridor-jobs.json。第二关92状态raw求和11598（此前31859），71仍非零。
- 最新单人421背景缺项状态复查：300仍raw，总43949；output/production-3-solo-continuous-background-recheck/report.json。第五关88状态43非零/5549；第六关75状态48非零/5531。大部分顶部y8切屏行，还有少量骨架边缘。仅旧连续缺项的准确previous-state+pad复查，不能当最新全流程视觉通过。
- 新增audit-scene-art-alpha.mjs/capture-alpha-review.mjs，检查发现原版实体内部被旧生成图漏画，raw0不代表画面完好。output/production-3-alpha-review三页对照。第二关30/26斜墙大灰面与第四关154/152/150上部绿墙已重新真实生图安装alpha-repair-v1.png，源exec-a8ce4e07-fa73-4dc0-a9a2-46b268b1d40c与exec-9ca13dc4-f417-49cb-a205-da8e0311bd32，jobs-a.json完整prompt。待实战和alpha复查。
- 第一关6格alpha修订已生成exec-c3018f02-2102-4407-b43a-6c45aa631733，但尚未登记或安装；图内黑洞看起来变为灰褐渐层，必须核实透明度/修订后再装，不当通过。参考stage-1.png/json和stage-1-pending.json。没有待恢复imagegen cell。最新性能场景层四点约9.18/2.81/5.52/2.12ms（包含冷启动与其他任务并行负载），render-profile.json。

- 最新延续：两模式全部八关过关渐暗已通过 `scripts/check-all-native-fades.mjs`，16项均PASS；每项80个sub4/5帧完整覆盖，稳定/只读/错CHR与palette拒绝通过。NativeFadeRenderer现在缓存原版sub2/3期间已核验的背景，最多16种；人物/HUD按当前OAM绘制后再按原版palette步进渐暗。第三关IRQ边界采用已缓存的完全相同CHR/fine-scroll/palette-slot行，来源的实际使用色板必须相同；不放宽未知行。NativeBackgroundObserver记录paletteSlots，NativePresentationObserver记录实际剩余原精灵nativeSpriteSamples，均只读。此项替代旧“只缓存整屏+OAM排序”的设计。
- OAM最终归属版本：单41组与双精灵缺项复查全部PASS；`test-native-oam-ownership.mjs`8个真实状态、共1884个错误元组逐字节拒绝，含两人重叠和79..96次OAM写入。最新 `test-native-scene.mjs`3236匹配与CPU/原始画面/序列化一致PASS。主界面单双人回归PASS；测试改为等待两人原版落地后检查，避免将开场实际invisible code1误判为美术缺失。`diagnose-coop-intro.mjs`记录P2晚于P1落地的真实状态。
- 第六关新增12个地面原版配色模块ID40000范围：indigo/purple/dark-red，真实生图 `exec-43733b09-85d5-4fd7-9ca0-775160b860b3.png`，已安装 `continuous-floor-variants-v1.png`；`build-continuous-floor-variants.mjs`与 `output/production-3-continuous-materials-solo-stage-6/floor-jobs.json`保存来源。原collector共65候选，不能全装，其中Boss出场已用整幅修复。另7个骨架配色模块ID41000..41006已生图 `exec-ecd6ec6b-c513-4b30-aa4b-08b283d82899.png`，安装 `continuous-bones-v1.png`；参考/作业在 `output/production-3-continuous-bone-materials`。第六关75个连续缺项状态目前48个仍有raw，总5531，较原样本139600减少；仍非零、仍可见旧地板渐隐接缝。
- 第六关Boss进场已解决：`stage-6-face` activeMinState2/sceneryFrames0，洞口在Jagger原生states2..6期间只授权frame3；`stage-6-entrance`按bank-8 `jagger_froid_tile_tbl`底到顶的14行范围重用已有完整生图，不生成动画/不写RAM。只在原state5用唯一CHR定位，最早两个非空下巴图块也能定位；正常Jagger主体从state6接管。安装入口 `install-native-jagger-entrance.mjs`。`check-continuous-boss-fixes.mjs`17实际状态全部稳定、只读、精灵/边框保护、错CHR拒绝；含第二关坦克进场18733/18755/18774/18822、六关59282/59291及60541..60589。native-boss-entrance-verification存图与报告。
- 第二关坦克未激活前的顶边HUD/场景IRQ跨切片导致旧scenery检查整幅拒绝，NativeBossRenderer现只要求完整可见内侧tile一致；边缘仍逐扫描行精确核验后授权，不覆盖未知行。开场两套exactBodyPalette还修复了“全空tile在错误palette下仍可建立mask”的问题，必须存在实际占用且CHR/palette同时匹配的tile。负例通过。最新开场14时序点全PASS，雷云313tile（此前320，已排除两个小云上半的接缝），所有稳定只读。
- 第五关连续缺项collector共61完整材质模块ID40000..40060，已全部真实生图安装。`output/production-3-continuous-materials-solo-stage-5/jobs-a.json`(page0/1)、jobs-b.json(page2/3)、jobs-corrections.json记录prompt与源。四主图依次exec-17e1ad0b-018b-4f9a-88eb-f6b29f31eb89、exec-c400bd0a-0f1b-468a-baa4-60d4d93e865e、exec-d72c6b94-8b68-4974-91be-a4e62069dbbd、exec-20e5a2ef-67cf-4f38-9efe-462a17da9c6d。page1 cell6漏炮口、page3 cell8/10/12裁切错误未装；4格由 `corrections.png/json`另生exec-d598c0ee-9440-44c4-99ef-3cfa6662ff46替换安装。corrected cell0是向左炮口，不能误称向右。当前正在跑第五关最新raw复查及实战截图；美术接缝未验收。
- 第七关新collector仅5候选：`output/production-3-continuous-materials-solo-stage-7`；first70531紫色物体、73383/73396骨架/灰绿区域，尚未生成/安装，先看实际截图与Boss状态决定是否整幅修复。`collect-continuous-material-modules.mjs`现支持参数6输入report、参数7独立输出目录；勿重跑覆盖已安装的ID索引。`recheck-continuous-background-gaps.mjs`可第4参数过滤stage，输出独立 `...-background-recheck-stage-N`。完整旧单/双连续报告仍是旧基线，最终须重跑最新。
- 本轮所有生图均已完成且落盘安装，无待恢复cell。最近build53模块通过（在最新palette空tile与scenery边界小改之前，最终要再构建）。没有最终ZIP，不得当最终交付；第五关之外剩余色变/边缘、各关接缝、全部Boss/自然UI、最新连续单双人渲染及一键包仍未完成。

- 最新连续基线已完成：solo 91844帧 PASS-CONTINUOUS-PROGRESSION，102次稳定只读检查全通过；coop 91122帧同样流程PASS，101次检查全通过。两份均明确GAPS-REQUIRE-REVIEW，不能叫美术通过。单人基线rawFrames7553、462组缺项；双人6102、455组缺项。基线加载早于本轮后续修复，须最终重跑。recover-continuous-evidence-states.mjs已独立从开机恢复全部两模式缺项的准确state和previous.state（单462、双455）；初版浅引用问题已修正，state-recovery.json保存范围。
- NativeFadeRenderer进一步修正双人HUD的原版OAM槽位循环：只有矩形互不重叠时按元组排序比较，重叠则保留顺序；忽略不可见Y244槽位改写。新版check-native-fade.mjs支持mode/stage/start/end参数，单人第一关89帧中80帧active，双人第一关88帧中80帧active，错误CHR/palette拒绝、只读稳定通过。要求所有sub4/5都active，旧只要求some(active)过弱已修正。其余关渐暗还需验证。脚本可能存在geometryDelta数组比较诊断噪声，不影响实际geometryMatch。
- 开场完整雷云两态已生图：exec-94df0d7e-ac0e-4cda-bc24-32fdb402c45e.png初稿绳索位置有偏差，另生exec-6882aefe-76f2-4497-8715-6e5ac60dc981.png移除绳索，整云安装bosses/stage-1-intro-storm；初稿只作为真实生成绳索的alpha裁片源，运行时固定原版x117、宽1像素绘制。capture-intro-storm.mjs、install-intro-storm.mjs、job/fix-job和public provenance完整保存。NativeBossRenderer新增图集整格、精确palette选帧与生成图overlay；BackgroundEffects可用裁片并修复多效果mask累计。14时序点稳定只读通过，正常/闪光实战已看。最新又把顶部两个小云从整云mask排除，避免与已有上半云接缝，待重截图；仍有其他旧云/墙模块材质接缝。
- 单人连续全部精灵缺项额外发现code9 palette0、code126 palette0；首次图exec-33f17d9e-e1ff-4414-af40-56453a2e7d53.png带白背景，已拒绝。修订exec-0ea3ad02-854b-459f-86c2-828cf7bda67a.png透明通过，effects/continuous-final-observed-v1.png已安装，总374映射。参考output/production-3-continuous-actors-solo-final，安装器现支持root/source/image参数。所有生图完成落盘，无待恢复cell。
- 新增visibleNativeOam只读诊断。check-continuous-actor-gaps.mjs从previous.state+准确下一帧重现所有缺项，逐一核对actor，真实OAM单块可见性；曾仅完整OAM匹配失败就当不可见，已纠正为逐块匹配，发现5个真爆炸残留。NativeMetasprites新增nativeOamOwnership，按原bank6 HUD/P1/P2/23..0顺序、每次槽位+49循环重建最后写入归属，所有完整写入元组必须与真实OAM一致；问题帧分别写79..96块产生64槽覆盖。NativePresentationObserver/Renderer只替换并裁切最后保留的8x16块，无RAM写入。单人41组精灵复查曾在fallback版全PASS；双人还发现两次重合玩家被旧贪心匹配抢槽，现改为完整元组验证通过时优先采用原版写入归属（非仅overflow fallback），正在重跑双人。最新改动后还需单人及主界面/重合回归和构建。之前一轮test-native-scene的3236 OAM/CPU/画面/序列化PASS。diagnose-oam-overwrite.mjs和oam-overwrite-diagnosis.json保存原写入证据，错误元组拒绝专项待补。
- recheck-continuous-background-gaps.mjs完成单421个背景缺项状态，排除需连续前帧的过关渐暗，389状态仍raw>0，共289611像素（诊断样本求和，不是完整游戏总量）。output/production-3-solo-continuous-background-recheck/report.json是最新修补入口。最大第二关18822：原坦克进入state2，旧Boss仅state>=3所以保留原图；manifest先加sceneryFrames[0]仍未覆盖，最新又加activeMinState2正在检查。第六关57437大片原图是已有CHR的深红palette[0,16316664,12899815,91]，并非未知形状，需真实生成材质配色变体，不能按原始raw全部盲生成。capture-continuous-states.mjs已截18822/57437/61138/77464，图可看。
- 当前最新构建曾53模块PASS；之后OAM优先归属及第二关activeMinState2刚改待构建。最终一键包未制作，仍未最终交付。


- 新一轮连续审计入口 scripts/audit-native-continuous-campaign.mjs，从开机逐帧输入、每帧1024x960绘制、每个可玩帧统计原CHR残留，每900帧检查稳定/只读。单人正在运行 output/production-3-solo-continuous/report.json；首次基线加载在本轮新直升机/精灵/渐暗修改之前，不能把它当最新美术通过。已发现开场直升机、瞬时精灵、配色/滚动边缘和过关渐暗遗漏，采样零残留不能代表连续通过。早期证据state的toJSON是浅引用，已修正为立即深拷贝；recover-continuous-evidence-states.mjs以同一电影独立从开机逐帧重建准确快照，state-recovery.json记录恢复范围，最终仍需恢复全部gap，包括超过200截图上限的点。不得使用未恢复的旧state认定对应帧。
- 开场直升机原版enemy98、四旋翼姿态，capture-intro-helicopter.mjs/build-intro-helicopter-sheet.mjs提取实际293/294/295/298帧原CHR参考，云按原图块族排除而非RGB。真实生图exec-6664c8e5-61c2-4f97-8c1a-15720391841d.png已安装public/hdpack/bosses/stage-1-intro，prompt provenance完整。NativeBossRenderer新增该完整机体、原palette核验和图集整格裁切。check-intro-helicopter.mjs十二时序点全部稳定/只读/精灵边框保护PASS，292..440向上离屏覆盖，480退出无匹配；仍须错误CHR/palette负例和全开场两模式验收。开场下方大片云与绳索仍原图。
- 连续审计发现的8个精灵code8 palette0、14 palette0/1、6 palette0/3、93/96/92 palette0已生图exec-f6f62818-c686-4374-b48b-6e34c85adbe0.png，安装effects/continuous-observed-v1.png，绑定共372。build-continuous-actor-references.mjs、install-continuous-actor-art.mjs和page-0-job.json记录来源。恢复正确state后8项CHR/nativeBounds全与生成参考一致。NativeHdRenderer新增同key多CHR variants防止最新配色bank覆盖旧bank；code94单双人四对象回归PASS。新8项实际OAM替换仍需复核。
- 最后4种8x8边缘已真实修订生成exec-b1aa8ec6-8a40-4a72-a3ac-3956cc59dc7e.png并安装material-edges/last-tiles-v1.png，安装器install-last-native-edge-tiles.mjs。仅裁外部alpha空白，保留内部透明。单人19/双人21旧残留点均raw0、稳定只读；双人全230有效采样也raw0。最新全9点索引/完整扫描像素一致PASS。单人全238样本及最新性能待重跑。
- NativeFadeRenderer刚接入原版levelRoutine4/sub3冻结场景与sub4/sub5渐暗；读取实际扫描线paletteIndices，只在原CHR/OAM完全相同且色板严格按原版减16演进时允许用缓存高清帧渐暗，无独立时钟和RAM写入。当前check-native-fade.mjs第一次FAIL：active0但稳定只读；正在定位geometry/palette，不能称通过。最新构建53模块PASS。无待恢复生图cell，所有本轮新图均已安装。最终ZIP仍未制作。


- 当前最新继续点：output/production-3-material-edges。capture-remaining-material-edges.mjs从单双人剩余39状态抽取58个真实32x8原CHR条，8页生图已全部返回。jobs-results.json记录初稿，jobs-revised.json记录2/3/6三页修订，jobs-approved-partial.json排除10个轮廓缺损格（page2:4/5/6，page3:0/1/3，page6:0/1/2/3），只安装48格。不要把被排除格当通过。alpha-audit.json是原CHR采样中心与生成alpha的诊断，不是精确轮廓验收。
- NativeSceneRenderer通过manifest.fragmentPages加载上述边缘材质，优先完整模块和已有canonical定义，不覆盖已有材质定义。新增左右8像素裁切仅复用完整已生成模块的原CHR精确裁片，仍逐行匹配CHR与使用palette。最新remaining抽样复查单人19点原图176，双人21点170：共同第三关33960/solo25603剩56；第六关67500/solo61200剩114；solo57600顶部剩6。其他原先有残留的点已零，但仍须最新全468有效点重查，不能称全关零残留。
- capture-last-native-edge-tiles.mjs已提取最后4种原CHR边缘参考，last-tiles.png/json位于material-edges，尚待生图/安装。三个点来自第3/6关，读取真实原版状态，未改RAM。无待恢复生图cell。
- 性能问题已实测定位并修复：原16,094裁片全表扫描使4个1024x960状态平均55/99/71/26ms；新增按原CHR+palette+形状的最少候选索引，SceneFragments也跳过全透明块并以较少候选原tile筛选。相同测试现约6.5/3.5/8.1/4.1ms（不含模拟器和显示调度、在新增8像素列裁片前测量）。profile-native-render.mjs与render-profile.json保存最新采样，后续新增裁片后要复核。check-material-index-parity.mjs跨8关9状态，索引与原全组扫描1024x960PNG逐字节相同、覆盖数同、稳定只读PASS；test-native-scene-fragments八关PASS。主界面1P/2P最新操作回归再次PASS。
- 独立缓存每个生成场景模块canvas，避免采样邻格；后续发现部分天空线实际烘焙在旧生成图内，不能只归因采样。已另生第一关environment-08-v3.png修除格框，并补回旧v2完全漏掉的ID132云彩（第4行第1格，原CHR143非零像素）。源exec-76e92958-c3e7-4e4f-8a4e-a61cb30e0863.png，public同名provenance保存prompt，manifest已指向v3；6300实战确认方框消失和云彩恢复。仍可见页间云色/墙面材质接缝，未最终美术通过。
- 第八关arena正常/毁坏四点回归全部PASS（7440像素、只读稳定、边框精灵保护、错CHR拒绝）；水平裁切五点最终PASS（错palette也严格拒绝），第三关两地形状态覆盖增加，38700增加只为空白所以已改为回归。最新build52模块PASS。最终ZIP未制作，仍不得作为最终交付。

- 新一轮单人原图审计79个完整模块残留，分离第七关Boss暗色头/核心10块后，69个场景模块已全部真实生图安装。参考由build-solo-residual-references.mjs保存到output/production-3-solo-residual-audit（ID30000起）；不可重跑覆盖现用索引。jobs-a.json安装1/5/6关三页，jobs-b.json安装7关一页与跨关boundary页，均包含原图/prompt/源PNG。build-solo-boundary-atlas.mjs的13格跨关页共用图，按各关JSON独立坐标读取。图集安装器现对缺失identity按CHR+palette哈希补齐；已重装两批，防止undefined身份把不同候选误当一致。
- 第七关solo78300头/核心原图是原版近黑调色板，已从真实状态读取并生成dark-parts-v1.png，源exec-fa038b64-b459-4304-b860-0a0d8c5fc390.png。NativeBossRenderer支持extraPartSheets，保持精确CHR+palette核验；check-stage-seven-dark-parts.mjs通过，2部件增加128块、780总块，稳定只读/遮挡保护/错CHR与调色板拒绝均PASS。普通战斗和进场/击败后五点scenery回归仍PASS。头/核心与身体整图接缝仍需改进，不能称最终美术验收。
- NativeSceneRenderer新增16像素左右半片裁切：只使用已生成完整模块、逐实际扫描行CHR与使用palette核验，解决第三关36000等横向半格错位；空白原CHR片不再采样图集，消除大部分天空细线。check-native-horizontal-crops.mjs五点（coop33960/36000/38700，solo54900/85500）检查只读/精灵边框保护/错误CHR和palette拒绝；曾要求每点都增加覆盖导致38700失败，实际该点新增只为空白，现要求两处第三关地形增加，其余为回归，不掩盖失败。
- 第三关堡垒原版末行在IRQ前重复两扫描行，manifest.repeatBottomRows=1复用整幅Boss最后8像素材质；每个实际扫描行仍精确CHR验证，不能盖住切换后的地面。38700截图已复核，需专项保护和最终全程像素报告。
- 第七关solo78300底边原版全黑palette也已另生floor-band-dark-v1.png，源exec-65722efa-4847-4987-af90-a2c6639982f9.png；dark-floor-job-pending.json和public provenance保存prompt，安装脚本install-stage-seven-dark-floor-band.mjs。NativeArenaBandRenderer支持同一整条定义的variants，仅唯一完整匹配才绘制；第八关正常/毁坏四点回归正在重跑。
- 以上新增生图全已安装，无待恢复cell。最新52模块构建PASS。单双人pixel-coverage正在按最新代码重跑；上一单人238有效点原图5742（尚未暗色floor和堡垒末行修复），所有单人可用但未替换精灵0，unknown0。严禁把原图统计当接缝/完整连续渲染验收。第一关混凝土和第三关草岩材质块接缝、部分远景矩形细线仍可见，最终包仍未制作。

- 单独生成的第二关20064/20065两格已安装；single-panels-jobs.json记录原图与prompt，不再等待cell67。
- NativeTileIdentity.ts按实际CHR使用的调色板索引核验材质，透明0和未使用条目不造成假歧义；test-native-material-palette.mjs已通过。SceneRenderer按清单次序装载修订，并统一可见CHR/颜色完全相同的模块资源。
- 第四关residual-1/2已由jobs-j.json安装，3/4/5由jobs-k.json安装。residual-3的cell6/7生成了错误箱框，明确排除未安装。第二次修订exec-d33ea5ef-4538-43fa-8854-25589518c9a4.png仍有原像素纹理和框，不安装；prompt在本聊天，需保存到拒绝记录。第四关完整模块残留由81降至13，此数字在新增第四关canonical半片前统计，仍需重查。
- 第五关residual-1/2/3共44个模块已安装，jobs-l.json保存完整生图来源与prompt。第五关材质/接缝和Boss状态仍需复核。
- 第四/五关新增已安装residual模块的canonical半片，仍逐行匹配原CHR与实际使用palette；只读保护/错误CHR拒绝需要扩展测试。部分原图黑带与页间接缝仍可见，不称美术完成。
- 修复NativeHdRenderer.findArt：调色板shared项存在但CHR不符时，现在继续核验native项。此前新solo code94项遮蔽coop另一CHR bank。check-native-bank-fallback.mjs在coop40500与solo41400共4个实际OAM对象通过，分别选native/shared正确素材，两个错误CHR都拒绝，稳定只读。
- 最新构建52模块通过；最新主界面单双人操作回归PASS。全关美术、Boss各阶段及最终包仍未完成。
- 第四/五关补入canonical后，完整32模块残留指标分别0；check-native-half-materials.mjs跨4/5/6关七个真实状态通过，稳定只读、精灵/边框保护和错CHR拒绝均成立。该指标不覆盖全部像素，实战仍有原图细边与接缝。
- 第七关Boss增加sceneryFrames[0]授权，解决激活前76500和击败后79122/79200仍原图。只在全部可见静态CHR一致时绘制，动态头/核心独立核验；check-boss-scenery.mjs五点PASS，进场510块、战斗/击败后780块，原状态不变、精灵边框保护、错CHR拒绝。第七关头/核心拼接仍需统一整图美术。
- 第七关residual-1/2由jobs-m.json安装。整幅Boss修复后不再生成旧residual-3..7全部Boss碎块，build-remaining-scene-references.mjs筛出仍缺33个原始ID，生成remaining-0/1/2，jobs-n-approved.json及jobs-n-fixed.json全部安装。初稿remaining-2有错误红藤/紫球，已替换纯绿单个物体；remaining-1额外紫球已移除。保留jobs-n-results.json记录拒绝源。切勿重跑remaining参考生成覆盖现用图集坐标。
- 第八关residual-1..4共57模块全部由jobs-o.json真实生图安装；第一关residual-2五格由stage1-last.json重新生图安装，源exec-66e682f7-2dbd-4cee-81a6-d91c95196735.png。材质透明/轮廓与页间接缝仍须全场景审查，不能称最终美术验收。
- NativeSceneFragments增加includeUnmatched可选参数，仅Renderer启用；硬件30行跨页后组成不同源模块的显示块可交由精确原CHR/palette裁片核验。默认函数行为保持，test-native-scene-fragments.mjs八关只读/错误CHR拒绝通过。
- NativeSceneRenderer的canonical扩展到8关，16像素不匹配时用精确8像素裁片，仍每个实际可见扫描行核验；优先最新已生成residual，再取其他已安装模块覆盖边界专用形状。此最新扩展仍需完整回归。七关69300下沿此前7种完整块残留集中在跨页后214行起，已经定位，不是缺7种新素材。
- scripts/diagnose-native-fragments.mjs可按stage/frame保存原CHR、候选与授权mask，69300诊断已保存。output/production-3-all-residual-recheck正在重查八关239状态，结果仅完整32块指标；当前12个重点视觉状态unknown0/稳定/只读，但截图可见4关边缘像素、8关顶部/右下像素与不同图集接缝，仍不能发布最终包。
- 八关完整32模块残留复查已完成，各关均0（output/production-3-all-residual-recheck/report.json）。此指标不包括细边，不能当最终验收。新增audit-native-pixel-coverage.mjs逐像素统计，双人230有效采样在第七关floor-band接入后仍合计14739个原CHR像素；主要第三关底边、第一关6300及零星边缘。单人238有效采样合计54355，发现此前双人未覆盖的配色和Boss闪烁状态，必须继续处理。
- SceneRenderer进一步按同一8扫描行内实际CHR/palette改变拆分验证，修复第四关45900的大部分下沿原像素；仍有少量转角残留。explain-fragment-crops.mjs可以从诊断JSON查每个8行裁片为何未命中。
- 第七关Boss底部1920像素原绿色地面新增整条真实生图floor-band-v1.png，源exec-29c085c0-5558-46ea-a49f-bb3880dfcb09.png；output/boss-references/stage-7/floor-band-job.json与public provenance保存prompt。NativeArenaBandRenderer支持7/8两关精确整条定义；双人重合78300/87300两人替换、稳定只读、精灵边框保护、错误CHR拒绝PASS；第八关87000/87300/87600/87900含毁坏再次PASS。
- 原版bank-6.asm的普通敌人OAM写入器对Y相加越界隐藏整块，不像玩家回绕。NativeMetasprites已按源码补充Y<0或>255跳过；NativeHdRenderer仅对确有原版裁块的敌人按剩余真实8x16矩形裁剪。解决10个顶部对象中的8个；另两个可能整组原生隐藏，要核对actorTiles为空。test-native-scene.mjs最新3236/3236 OAM匹配和CPU/画面/序列化一致均PASS，最新构建52模块通过。
- 当前单人重点截图已更新：1218第一关粉白色云层变体仍原图；54900第五关紫色山体/岩石仍原图；57344第六关边缘骷髅红眼状态残留；78300第七关Boss头/核心受击暗色闪烁仍原图。unknown绑定统计为0并不覆盖这些背景Boss/调色板状态。单人顶部对象旧报告还有6个，需按最新Y裁剪重查。
- 所有生图请求均已完成落盘，无待恢复cell。当前继续入口是单双人pixel-coverage报告与上述四个单人截图；美术接缝、Boss所有阶段、自然演出与最终一键包仍未全部完成，不发布最终包。

- 双人已从开机独立通过八关及完整结局：output/controller-validation/coop-eight-stages-fullcredits.fm2，91122帧；同名-lead-0.json为PASS-CONTROLLER-PROGRESSION。第八关清除零基87600，结局入口88070，最后备用生命[2,5]。单人稳定输入不变。
- 规划器改为累计原版$62滚动速度，其诊断里程附在检查点对象图，不写RAM；消除了第二踏压段固定世界基值造成的错误计分，已打通。旧失败输入备份coop-stage-8-gap-failed-96899.fm2。
- NativeHdRenderer加载时将各角色图集透明裁片独立缓存到canvas，解决87900爆炸首次绘制与重复绘制1690像素差；当前0像素差。
- NativeArenaBandRenderer跟随原版fineX，毁坏震动x=-1也能精确匹配128块；87900新增回归通过。NativeBossRenderer按实际扫描行核验CHR，修复IRQ切割底部半tile原像素接缝。八关现有Boss录制样本回归全通过，不能替代全部阶段覆盖。
- NativeMenuRenderer新增原版$80-$86驱动的高清标题演出；scripts/check-natural-ui.mjs从开机纯手柄走过自然死亡、GAME OVER、CONTINUE与重新进入游戏，output/natural-ui保存输入与截图。
- public/hdpack/scenes/boundary-fragments-v1.png为本聊天真实image_gen生成，reference/prompt/provenance均保存；第二关两片、第三关一片、第四关一片已按CHR/palette回退接入NativeSceneRenderer，scripts/check-boundary-fragments.mjs四个录制样本PASS。
- scripts/audit-recorded-scene-coverage.mjs核对89个旧录制样本：非空绑定缺失0，边界歧义仍需结合新增fallback及arena带剔除后核实。第一关横向边缘尚未解决。
- 正在运行scripts/audit-campaign-presentation.mjs，对双人完整输入按屏幕变化与900帧采样；output/production-3-coop-visual。这是完整纯输入重放中的状态采样、恢复后下一帧视觉诊断，不宣称连续渲染验收。
- 最终包仍未制作；全动作未知对象、剩余边缘、Boss全阶段视觉审计仍需完成。

## 制作3持续审计新增（2026-11-26）

- 当前仍未最终交付，不要发布最终包。239个双人全流程采样发现旧场景美术仍有大量配色/CHR/半模块残留。完整玩法通过不等于美术通过。
- 已新增3张真实生成角色页：public/hdpack/effects/combat-variants-v1.png、public/hdpack/enemies/observed-enemies-v1.png、observed-mutants-v1.png。参考、源码和prompt provenance均已落盘，当前360映射；包含手雷41..48、子弹5调色板0/1/3、俯视红士兵61..72、攀爬103、环97、第八关异形49..54及武器胶囊颜色变体。实际生成图在本聊天01a215bb-10e2-7351-a9bc-857ed0ccb282目录，不再是旧聊天目录。
- scripts/audit-campaign-presentation.mjs完成双人239点，output/production-3-coop-visual/report.json。scripts/recheck-campaign-presentation.mjs最新recheck.json：239点绑定未知0，9点无下一帧DMA不能当有效画面；该统计只看findArt，不能代表全部OAM真的替换。code1经bank-6表核对为sprite_00空项；结局BA/BB由EndingRenderer负责，排除统计。
- 实际检查发现双人重合时matchActorOam因完全相同tuple拒绝。已改为消耗完全相同条目一次，并传reserved，仍完整匹配元组；78300/87300两玩家替换均通过，output/coop-overlap-verification。
- 实际检查又发现compact小型sprite原版忽略flip/recoil，之前观察器错误加入flip导致弹丸仍像素。build-native-catalog.mjs新增compact标记、NativeMetasprites读取对应原版分支（Y减8借位影响X），NativeHdRenderer小型sprite不翻转。第七关78300中央弹丸已高清。需进一步覆盖其他compact状态。test-native-scene.mjs曾通过3236次OAM匹配和模拟器/画面不变（compact改动前，需重跑）。
- NativeBackgroundObserver增加同一硬件32像素块的屏幕外邻接tile只读上下文，NativeSceneFragments仅歧义时使用。check-native-edge-context.mjs在900/1800/2700/3600/4500五个真实状态通过，分别比无上下文多识别5/6/4/1/4片；不写RAM、不推测碰撞。
- 第二关新橄榄绿配色46模块已真实生成3页接入，public/hdpack/scenes/stage-2/palette-observed-{0,1,2}-v1.png，对应JSON、provenance和output/production-3-palette-audit/installed-stage-2.json保存。页面1（零基）经历实心格/真alpha纠正，最终原图exec-fee3187d-a19a-4dff-aa46-90e9c7bcc0bb.png，hole alpha0已查；页面0最终exec-0ed52462-6fa2-4290-af81-59f8d8fd04e1.png，页面2exec-7a524118-ca83-4aa2-b2d0-f5b7313ff203.png。
- NativeSceneRenderer增加两个已生成橄榄绿地板模块10000/10001的半片canonical crop，解决顶部/底部重复地板歧义；最新focused-recheck.json五点只读稳定通过，需要复看截图最终边缘。
- 初步场景未知统计output/production-3-palette-audit/report.json包含Boss等已经由其他层覆盖的模块，不能直接按全部生成。scripts/build-observed-palette-pages.mjs仅生成已知形状的配色页参考；已对第二关46个完成。第3/4/5关已知形状变色11/62/18还未生成。第6/7/8关shape unknown有Boss与半块组合，需排除后再做。
- 正在运行scripts/audit-residual-scene-pixels.mjs（会话38696）遍历同239状态，按各渲染层授权mask排除已经高清覆盖，再按CHR非零统计真实背景残留。结果将写output/production-3-residual-audit/report.json。这是下一步优先入口。不要把未知绑定0当美术全通过。
- 当前Vite5176会话51689；长采样已拦截/@vite/client避免代码编辑触发HMR重载；不用杀所有node。构建和主界面1P/2P最近通过，但compact与半片修改后最终回归待做。

## 目标与边界

## 制作3残留场景补齐记录（2026-11-26）

- 残留审计已完成，output/production-3-residual-audit/report.json记录239点排除场景/Boss/arena/effect授权mask后的原CHR残留。各关候选37/81/39/81/60/101/115/73，参考页3/6/3/6/4/7/8/5；仍须逐页判断，不能用统计替代视觉验收。
- jobs-a/b/c.json及jobs-d-recovered.json已安装：八关residual-0，第一/六关residual-1。第一关residual-2生成图exec-d0f7d970-16ab-44d5-aad6-ef471c81a132.png存在额外钢梁、裂缝和错误斜面，不安装。其他已安装页也仍需接缝及轮廓复核，尤其第一关云层和斜面材质不统一。
- NativeSceneRenderer按清单顺序应用资源修订，不再由异步解码先后决定同ID资源。install-residual-scene-art.mjs按完全相同CHR/palette合并别名并保存来源。
- 第六关透明地板修订exec-ab5b5a6f-f7f7-4acb-a2ab-307797e63c87.png仍有alpha渐隐，已对8个完整地板模块另生不透明4x2页floor-solid-v1.png覆盖；最终源exec-95376927-803e-49ee-83fc-1f247e6b575e.png，1774x887 RGB，alpha全255。prompt/provenance/安装脚本均落盘；不改变其余骨架透明部分。
- 第六关新增已生成模块20000..20031的明确canonical半片，在完整CHR/palette逐行匹配后使用。check-stage-six-half-materials.mjs三个真实状态PASS；63900/65700分别多14/18片，稳定只读、精灵/边框保护、错CHR拒绝均通过。中央原像素带已解决，两侧骨架眼窝仍有原图残留。
- check-observed-compact-sprites.mjs核查实际采样709个compact精灵，709/709完整OAM匹配；输出output/native-reference/compact-sprite-audit.json。共享compact绘制不再因原版忽略的垂直flip位拒绝，但样本未覆盖该位128，不能将其说成真实样本已覆盖。
- 发现Vite再次漏掉文件变更通知，曾提供修改前NativeSceneRenderer。重启后重新检查才通过。vite.config.ts新增500ms轮询监听；配置需确认服务重启后生效。当前服务5176，执行会话84739。构建51模块通过。
- 新增scripts/diagnose-stage-six-fragments.mjs可复现63900原版半块匹配，诊断保存在stage-6/fragment-diagnosis.json。scripts/recheck-palette-and-overlap.mjs第5参数可指定逗号分隔帧号。
- 第六关residual-2..6已生成检查并安装，jobs-e/f.json完整保存source/prompt；包含101个新增参考模块，canonical半片范围20000..20100。仍需全画面接缝与透明范围美术复核，不能视为最终美术通过。67500实战Boss附近仍有细小原像素连接和红地板材质差异。
- 第六关完整32x32残留统计复查从101种降至7种，七种位于62100的y56横带，扩展canonical后正在重查。output/production-3-residual-recheck/report.json仅第六关，不代表其他关为零。审计脚本新增第3参数选关、第4参数独立输出目录，避免覆盖原参考索引。
- 第三关residual-1/2已生成安装，jobs-g.json记录完整来源/prompt；没有待恢复生图cell。四点实际视觉回归在运行。当前Vite5176会话75231，轮询配置已生效。最新主界面1P/2P操作回归均PASS。
- 第六关扩展canonical到101个已生成模块后，采样完整32x32残留指标为0；这仅表示raw>64且完整32块的统计，不覆盖所有半片/细小Boss连接，也不认证美术接缝。half-material-verification三个样本PASS，多覆盖16/24/20片，仍保护精灵与边框并拒绝错CHR。最终包仍未制作。
- 第三关四点30600/33300/36000/38700视觉只读/稳定通过；output/production-3-stage3-residual-recheck完整模块指标0，但33300可见水面及树干重复纹理接缝，需美术统一。最新构建51模块通过，ROM SHA256仍一致。
- 单人全流程视觉采样已启动，output/production-3-solo-visual，使用稳定solo-eight-stages-fullcredits.fm2。此脚本仍是从开机输入重放中的状态采样，恢复后下一帧视觉诊断，不是连续渲染认证。
- 第二关residual-1/2生图cell44，residual-3/4/5生图cell46；prompt分别已存jobs-h-pending.json、jobs-i-pending.json，完成后需检查并登记安装。
- 上述第二关图片已收齐，residual-1/2/3/5已安装，jobs-h.json与jobs-i-approved.json记录。residual-4初稿漏掉橄榄绿地板，第一次修订只补了第二格，尚未安装；正在第二次修订cell60（stage2p4Fix2）。jobs-i-fixed.json暂为错误第一次修订，不要运行安装。参考原图第一行第一、二格下半都是橄榄绿。
- 单人视觉240点完成，2点无DMA，全部稳定只读；未知4种/6次：code14 palette3（1800）、11 palette0（13131/13500）、94 palette0（41400两个）、10 palette0（64800）。build-observed-actor-gaps.mjs solo生成参考，solo-job.json为首稿带白底投影，尚未安装，cell60的soloFix正在修正。targeted-fixes-pending.json保存两项准确prompt。
- compact绘制补上原版Y<8借位引起X减1，与OAM匹配保持一致。第二关canonical半片范围加入已安装20000..20080，未安装资源自动跳过；待新图和回归。第三关完整模块残留复查0，图像接缝依然待修。
- cell60两图已恢复到targeted-fixes-results.json。soloFix透明修正exec-32c7c1f3-0427-456b-a84c-b4281ce783d2.png已安装effects/solo-observed-v1.png，364映射；5个单人缺项状态复核全部unknown0且稳定只读。
- 第二关residual-4修订图exec-8ecb2456-c201-41f8-b68d-fba029c55b76.png只安装cell2..15，jobs-i-partial.json明确excludeCells[0,1]。放大原CHR参考发现先前“绿地板占下半格”判断错误，实际仅y50%..56.25%的薄条；两格单独原参考panel-20064/20065.png/json已生成，cell67正在逐张生图，single-panels-pending.json保存prompt。不安装两格错误形状。

## 目标与边界（原交接正文）

工程 F:\aiworkspace\codexworkspace\rea\FCHD\Contra\superc-hd，没有 Git 仓库，不创建 worktree。
继续完成最终八关完整版，不发布中间态试玩包，不以阶段成果结束制作，不每步询问。最终必须有统一真实生图的高清2.5D美术、八关各自的景深背景、全部原版玩法与完整单人/双人真实输入通关及结局验收、一键本地交付。所有文档不得添加时区标注。

先读本目录 AGENTS.md、本文；需要历史素材索引时再读 HANDOFF_PRODUCTION_2.md、FULL_GAME_HANDOFF.md。查看认可目标 public/art-direction/v2/stage1-unified.png；最新实战参考 output/stage-8-band-verification/frame-87600.png，第二关 output/native-environments-stage-2/stage-2.png，结局 output/ending-hd/credits-600.png。

保留原版规则、八关布局、AI、武器、跳跃碰撞、镜头及双人合作；第二、第六关俯视。正式入口 NativeSceneObserver / NativePresentationObserver / NativeHdRenderer。禁止回退 RGB 贴片或自制物理。未知对象保留原图；不可凭色彩推断碰撞。生图不得把人物弹丸HUD烘焙进场景。

用户没有其他 ROM，已完整重建原美版PRG并核验，不要再问。现用 public/roms/superc.nes SHA256：
c9cb2aab9363775d17e40880487394e019db1b4fae66ba92f0d95a3a690c6ee3
最新再次核验未变。完整128KB PRG SHA1精确匹配美版；CHR仍为本地修改版，不称整ROM原版转储。参考源码 references/nes-super-c，符号 output/rom-audit/reference-build/restored.dbg。

没有新最终ZIP。旧 output/releases/SuperC-HD-actor-preview.zip 只能作为历史试玩，不能改名交付。

## 已独立验证的流程

单人已完整八关并滚动完结局：
- output/controller-validation/solo-eight-stages-fullcredits.fm2，91844帧。
- 同名 -lead-0.json 为 PASS-CONTROLLER-PROGRESSION。
- 八关全部进入可玩、八次原版清除、GAME_COMPLETED=1、CREDITS_ROUTINE=4 后继续180帧。
- 较短 solo-eight-stages-ending.fm2 89400帧也独立通过，只含600帧结局。
- 最终关清除零基88135；原版结局入口88800。
- solo-stage-8-clear.fm2 88138帧保留；此前 solo-through-stage-6/7 等也保留。不要覆盖稳定输入。

双人已独立从开机重放前七关：
- coop-stage-7-clear.fm2，79137帧；对应 -lead-0.json 记录 stages/cleared 为1到7、modes为[2]。
- 报告 FAIL-NOT-ALL-STAGES 是正确的，因为尚未完成第八关与结局。
- 七关清除零基5835、28825、39150、50635、61099、68137、79121。
- 第五关自然死亡后生命变化保留；没有修改生命或RAM。
- 两人第七关清除时备用生命[2,4]，第八关自然入口后对齐时[2,4]。
- coop-stage-1..7-clear.fm2 均已保存。第4关首轮失败，经入口手柄对齐成功；第四关对齐前缀39997，最终清除50645。

验收入口 scripts/replay-controller-movie.mjs 从开机只读重放，严禁从搜索检查点/注入状态宣称真实通关。该报告只认证流程，不认证美术完整或两人全程存活。

## 双人第八关当前卡点与恢复

当前没有八关双人通关。最新规划失败到96899帧，不能当成功输入。

稳定的最佳继续前缀：
- output/controller-validation/coop-stage-8-first-stomper-clear.fm2
- 从开机取前84072帧：stage=7，screen=9，X_SCROLL=180，yscreen=1，两名玩家x均152、y均180、state均2、jump均0，备用生命[2,4]。
- 已穿过前半段并退出第一段踏压机关，前面是窄平台和第二段踏压机关。
- 原版截图/完整RAM：output/coop-stage-8-gap-native/frame-84072.png/json。
- 图中左边蓝色人物与RAM两名玩家重合有视觉疑问，不要未经核对断言蓝色就是P2；可能是敌人。正式读取仍以原版DMA/OAM与变量为依据。
- 当前 planned-coop-route.fm2/json 为从84072重搜、最终96899失败的路线，需先复制保存再启动会覆盖的搜索。
- coop-stage-8-aligned.fm2 79968帧可重搜全关。
- coop-stage-8-wall-attempt.fm2、coop-stage-8-wall-boss-attempt.fm2、coop-stage-8-gap-attempt.fm2 为失败历史；前缀有效但不能认证通关。

最新搜索器 scripts/plan-controller-route.mjs：
- 第5参数 coop，输出 planned-coop-route.fm2；单人仍输出 planned-route.fm2。
- 只发原版手柄；离线回滚仅用完整 machineCheckpoint，最终必须从开机重放。
- coop死判定两人任意死亡都会等两人复活；一名彻底退出即停止。这是规划限制，不是游戏规则。
- 俯视P2按与P1坐标差追赶，解决第二关共同镜头被落后P2卡住的问题。
- 每关入口 scripts/align-coop-entry.mjs 只用手柄站定P1、移动P2对齐，避免双人错位；plan-coop-campaign.mjs已经自动调用。
- 第八关co-op全段启用16帧步长、12层、宽10 beam。候选包括左右/跳/卧倒/仰射等，去重包含世界X而非只看玩家屏幕X。
- 第八关screen<9只执行方案前6步，保留96帧前瞻，已解决前半段落地就坠落的问题；screen>=9执行完整12步。
- 第八关墙体中Boss enemy type 0x47、state>=2 已加入Boss识别；此前漏识别导致screen5只跳不打。
- 机关進度读取0x79c+slot高字节、0x53c+slot低字节；原版在踏压段冻结X_SCREEN，普通相机值不代表进展。世界X当前以9*256为踏压基值，第二段可能需复核。
- 最新尝试：仅第八关侧视时P2横向根据dx追赶，P2低于P1且落地则跳。这未解决窄平台，且84072两人坐标本来相同，不要把该假设当结论。
- 最新失败表现：x≈2708、screen9、机关state2、x0/y32，反复原地跳/卧倒；向右方案常在落地后死亡。要分析平台、X_SCROLL=0初始化时机、完整两人输入和着陆点，不改ROM绕过。
- 原版 stomping_ceiling_routine_01/04 只在X_SCROLL==0初始化/退出，源码指出速度>1跳过0可能卡住；不要用RAM补丁修原游戏。

恢复示例（工作目录为工程）：
~~~powershell
npm run dev -- --host 127.0.0.1 --port 5176
node scripts/plan-controller-route.mjs output/controller-validation/coop-stage-8-first-stomper-clear.fm2 84072 400 coop
node scripts/replay-controller-movie.mjs output/controller-validation/coop-stage-7-clear.fm2
~~~

通过第八关原版levelRoutine4后：
~~~powershell
node scripts/extend-controller-transition.mjs INPUT_CLEAR.fm2 output/controller-validation/coop-eight-stages-fullcredits.fm2
node scripts/replay-controller-movie.mjs output/controller-validation/coop-eight-stages-fullcredits.fm2
~~~
extend已延续至完整字幕结束，不再只采600帧。最终报告还应明确核对两人实际参与、自然死亡和合作规则。

## 本轮美术与渲染完成事实

1. 八关场景清单现在103页：16、16、9、12、10、10、12、18。包含原85页、15页早期静态layout漏掉的166个动态/低频模块、2页第八关purple/teal变色、1页Boss战CHR场景。
2. build-missing-scene-references.mjs 提取漏项，install-missing-scene-art.mjs安装。全部非空已登记模块都有资源绑定；这不证明所有CHR/调色板/场景边缘都实际高清覆盖。
3. 第一关00到09页已v2透明修订；10到14原本已RGBA。第二关00到13全部真生图RGBA v2安装。最新清单所有八关页均RGBA。RGBA文件模式也不自动证明每个孔洞alpha正确。
4. 全部生成原图保留在 C:/Users/lxx/.codex/generated_images/01a211b7-5db5-7c20-864c-1860ede3c7a8。已安装素材都复制至public，不依赖默认生图目录。
5. 安装及完整prompt索引：
   - output/scene-missing/recovered-jobs.json：前三关4页恢复，prompt缺失如实记录。
   - output/scene-missing/production-jobs-b.json：第四至七关8页。
   - output/scene-missing/alpha-jobs-c.json：第一关01/05/06/07/08/09。
   - output/scene-missing/alpha-jobs-d.json：第一关00、第二关00/01/02。
   - output/scene-missing/alpha-jobs-e.json：第二关03..06。
   - output/scene-missing/alpha-jobs-f.json：第二关07..13。
   - 第一关02/03/04的v2在各自provenance与output/stage-1-alpha-*文件。
   - 第八关变色 output/scene-variants-art/install-jobs.json；不要安装blue推测变体，只有purple/teal权威。
6. NativeSceneRenderer现在在完整CHR/调色板已核实模块范围内绘制完整生成轮廓及景深，不再裁回原版不透明像素形状；保护原版精灵和边框。八关入口回归通过；第二关最新透明修订后入口也通过。仍有底部半模块歧义、接缝、色变、未知对象需实际审计。
7. 武器胶囊07增加palette1，特效shared共27，合并角色/敌人/效果清单318映射。入口特效回归通过；全动作仍需实战逐帧覆盖检查。

## 最终Boss、结局和UI

第八关Kimkoh：
- 原版主体screen22、CHR112/114。参考 scripts/build-kimkoh-reference.mjs。
- 额眼三态仍独立部件；原版面部小眼50/51变185/186，最初小部件贴上有矩形接缝。
- 现已改成完整闭眼/睁眼主体：body-0-v1.png、body-1-v1.png；manifest wholeFrames=true。第二主体仅修改面部小眼，全图衔接自然。面部小眼从dynamicRegions移除，由主体CHR两态评分选择；额眼仍动态。
- eyes-v2.png 3x2包含额眼三态及两个小眼旧部件，后者保留但当前不画。当前实际Boss检查应是288块、1部件，不再是旧2部件。
- 五个真实战斗背景检查 scripts/check-recorded-boss-render.mjs ... 8 通过，原版精灵/边框保护、错CHR拒绝、只读稳定成立。
- 最新图 output/stage-8-band-verification/frame-87600.png：无小眼矩形接缝。

Boss战场景：
- arena-v1.png 15模块，CHR108/110；恢复脚本 build-kimkoh-arena-reference.mjs、install-recovered-production-art.mjs。
- 底部半模块仍歧义，新增 NativeArenaBandRenderer：用真实战斗整条256x32支撑带参考 floor-band.json/png 生图，精确整带CHR和palette匹配才绘制，保护精灵/边框。位置从真实可见扫描行匹配，不提供碰撞。
- public/hdpack/bosses/stage-8/floor-band-v1.png 原图透明边界较大，运行时按alpha>=96裁切到原版范围；没有RGB抠色。
- 三个正常战斗样本87000/87300/87600的band检查通过，证据 output/stage-8-band-verification。
- 毁坏87900存档在步进一帧后band不命中且整屏重复render不稳定；原因尚未查明。测试最初包含此帧失败，现正常战斗测试仅三帧，不能称毁坏阶段通过。必须继续解决/确认真实连续游戏里是否存在，不能隐藏该缺项。
- output/stage-8-hd-eyes-final/frame-*.state.json 已保存真实输入捕获的状态，可快速只读视觉重放，避免每次重放整段。capture-movie-presentation.mjs现在自动保存这些state；它们是诊断，不是通关验收输入。
- NativeBossRenderer残骸仍用exactCHRs保守许可；第六关残骸误覆盖Jagger的问题此前已修正。

结局：
- 新 src/render/NativeEndingRenderer.ts，接入NativeHdRenderer。
- public/hdpack/ui/ending-landscape-v1.png、ending-helicopter-v1.png、ending-helicopter.json均已安装。
- 直升机两态、原版位置与sprite code 0x0508驱动，按nativeBounds绘制。
- 字幕依据美版源码bank-1的原始人员名单/行次，滚动取0x72*8+(0xf9&7)；最后原版CREDITS_ROUTINE>=3显示KONAMI。
- 六个真实结局状态的只读/稳定/经典区别检查通过，output/ending-hd，脚本check-native-ending-art.mjs。
- 原版末尾CHR为本地汉化标识，HD按美版PRG署名呈现；未修改原版流程和结束时机。
- 标题logo/菜单/AREA/GAMEOVER/CONTINUE通过NativeMenuRenderer；部分卡片仅模拟状态检查，自然失败与所有UI过渡还需完整验收；原版开场演出尚非全部高清。

## 最近回归与已修复临时错误

npm run build 最新51模块通过。
check-native-game.mjs 最新单双人开局、移动、卧倒、跳、仰射、暂停、切换、重开全部PASS，报告 output/native-reference/game-browser-verification.json。

曾误以为selected是Map，调用selected.clear导致开局TypeError；它本来就是WeakMap，不存在积累问题。已完整撤回该临时改动，当前canReplace不调用clear。
Vite旧变换缓存曾继续提供该错误代码，重启5176后诊断及完整回归通过。以后若文件与浏览器报错不符，先检查实际服务内容和重启，勿盲改玩法。
scripts/diagnose-native-boot.mjs可打印status、overlay、dataset及pageerror。普通favicon404不等于游戏脚本错误。

## 工具与进程恢复

交接检查未见本工程Vite/规划器仍运行；只剩其他项目与应用node进程。不要杀全部node。旧exec session在中断后不可用，重新检查并启动。

Playwright模块：
C:/Users/lxx/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs
Chrome：
C:/Program Files/Google/Chrome/Application/chrome.exe
Python：py -3.11。文件读写显式encoding=utf-8，避免默认GBK。
PowerShell脚本不要用反斜杠转义双引号，复杂修改用apply_patch或原生脚本文件。之前有py -c混合引号失败，别照抄失败命令。
生图继续用imagegen skill与内置image_gen，先查看本地参考，保存原图与prompt。不切换CLI，不用Python抠图。预览可显示透明像素的RGB底色，alpha是否有效应读实际A通道，不能只凭预览误判。
functions store重置会丢，已安装资源和job JSON是权威，不等待旧imagegen cell。本次全部生成请求均已完成并安装，没有待恢复生图。
不得自行启用多代理；当前会话没有适用的用户并行授权。

## 必须继续完成

- 双人第八关、完整结局、从开机独立验收；保留所有稳定前七关和单人八关输入。
- 全关实际视觉覆盖审计：CHR与调色板变体、部分模块边缘、歧义片段、接缝、角色全动作、敌人/弹丸/武器各态、Boss出场/毁坏/残骸，不能用103页或51模块构建代表完成。
- 正常战斗之外的87900毁坏稳定性问题。
- 第七关Boss头/核心接缝、其他Boss地形/阶段与开场演出、自然UI流程检查。
- 全部完成后才做一键最终本地包及验证；不要发布中间包、不要改名旧试玩。
