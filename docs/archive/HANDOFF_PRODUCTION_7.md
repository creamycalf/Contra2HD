# 魂斗罗2 HD｜八关完整版制作7

日期：2026-12-03

用户最新指令：写交接文档，新开“魂斗罗2 HD｜八关完整版制作7”，继续八关整体修改。制作6写完本交接后停止修改工程；制作7接手同一目录。当前没有最终交付包，也没有覆盖最新全部修改的完整通关实录，不能标注美术完成版。

## 工作目录与授权

工程：`F:/aiworkspace/codexworkspace/rea/FCHD/Contra/superc-hd`。在本地Contra项目内，不使用Git或worktree，没有子代理授权。所有新建或更新文档均不添加时区标注。

用户已明确授权：音乐先不管，其余继续直到可交付。不要只重复计划、询问是否继续或发布中间包代替完整交付。新聊天直接实施、实际运行和视觉核验，保持进展交流。音乐延期而非完成，当前音乐及音效保留。

建议先读AGENTS.md本文最新入口、本文、PRODUCTION_6_PROGRESS_2026-12-02.md、RESOLUTION_AND_MOBILE_ART_2026-12-02.md，再查PRODUCTION_6_DELIVERY_PROGRESS_2026-12-01.md、REVIEW_ACTIONS_2026-11-30.md与WHOLE_MAP_REDESIGN.md。HANDOFF_PRODUCTION_6.md及更早交接保留历史身份，遇到旧完成声明以实际代码、清单和新证据为准。

## 不变原则与八关整体方向

原ROM的游戏系统、规则、地图布局、碰撞、斜坡、镜头、敌人行为、武器规则、跳跃轨迹、受击破坏、流程和计时保持不变；只改美术和显示。人物、敌人、Boss、场景、炮弹、爆炸、道具、菜单等按原关卡主题与辨识特征进行高清2.5D化。第二、六关为俯视，不沿用历史错误视角。未知来源保留原图，禁止凭颜色、包围盒猜地形或抠除原图。

亮度不能全游戏一律提白：第一关是明亮室外军事基地；第二关应强调金属设施、机械和武器；树林夜景保留夜色，以月光、主光及局部反射分出人物、地形与远景；第五关逐步受侵蚀，第六至八关进入恐怖怪物巢穴。恐怖通过体积、组织结构、材质和局部光营造，仍应看清脚下、人物和攻击。第七关允许绿色可破坏地形采用直角、棱角骨质/甲壳外观，原实际坡面、平台与破坏范围不能变。

用户反对小块拼贴与接缝。先统一整关光向、材质和配色，再生产足够高清的连续区段及独立动态部件，不能把整屏画直接当可玩关卡，不能将HUD、人物或弹丸烘焙进场景。新增美术、角色、场景、Boss、特效采用独立原创设计；原版及其他第三方内容用于分析、工程定位和历史验证，不将旧提示词里的复刻描述当作新增生产要求。

一代本地`F:/aiworkspace/codexworkspace/rea/FCHD/Contra/ContraHD-PC-v068-99Lives.zip`仅为亮度分层及辨识度参考。实际摘录在`output/review-2026-11-30/contra1-reference/`，旧交接已记其版本和画面来源，不代表已运行验证一代安装包。

## 最高优先级：实际分辨率不合格

用户要求提前考虑手机16:9/16:10及高清屏，不能交付后仍模糊。已完成源图审计`output/production-6/resolution/scene-audit.json`，存在实质不足：第1关上段1744x902覆盖1856x960原生像素，最小约0.94；第8关东西段约1.03；第7关入口约1.38，下段约1.74；第6关中段约2.56。其他连续区域也需逐条审查，不能因以前配准PASS而跳过。

原生逻辑画面256x240，比例16:15。游戏区域物理高度1080要求至少4.5源像素/原生像素，1440要求6，2160要求9；变形网格还须核验局部密度。角色和部件按每个动作alpha有效区域计算，不能用图集总尺寸代替。源图生成工具实际常输出约1.57MP，提示词写4K不等于实际4K，必须读取PNG真实尺寸。

改进方式是连续高密度分段、共享结构与重叠边缘，统一光照后实际跨区运行检查；不能插值放大冒充新增细节，也不要回到逐32像素补丁拼贴。`NativeWorldSceneRenderer`的registrationTriangles已按图源与原生比例保持高分辨率，不存在简单的“先全图降到原生尺寸”结论，修改前先读真实实现。

显示端已加入`src/render/NativeRenderResolution.ts`，main按实际CSS尺寸与DPR选原生整数倍内部画布，最小2倍、最大12倍，ResizeObserver及resize触发更新。`check-render-density.mjs`测试DPR2三个横屏尺寸的真实主程序及暂停帧，runtime-check.json PASS；其他DPR与4K尺寸选择有单元检查。此项不能补回源素材缺失细节，也不代表手机版已完成。

后续宽屏保留原逻辑视区与比例，侧边可独立制作非交互远景和触控区，不拉伸、不裁掉原画面、不提前显示敌人和平台、不改变相机和碰撞。当前尚未实现手机满屏侧扩展及手机版交付。

## 当前断点：第一关高清连续局部仍是候选

本次最后工作是验证真实密度的塔楼/红钢架/平台连续区，尚未安装到正式world清单。

- 源图：`C:/Users/lxx/.codex/generated_images/01a22c1c-ea79-7de0-a4a1-176054be403f/exec-c6e40414-cdc0-4099-85c3-4f479e230214.png`。
- 工程图：`public/hdpack/scenes/world/stage-1-tower-density-v1.png`，实际1095x1437，覆盖原地图x2112、y352、192x224，最小5.703125源像素/原生像素，达到1080高度门槛，仍低于严格1440高度门槛6。
- 原参考：`output/production-6/resolution/panels/stage1-tower-native.png`，从原工程base-upper-native.png的384,352,192,224裁取；base地图世界起点x1728。美术是重新生成，参考裁图不是最终美术。
- `scripts/prepare-stage-one-density-panel.mjs`登记12个配准地标，屋顶相对y8、门廊y80、下层平台y160。早期提示词的152不是最终原图平台坐标，不能照旧回改。
- 候选清单：`output/production-6/resolution/panels/candidate.json`；来源密度：同目录provenance.json。
- 运行：`node scripts/check-scene-density-panel.mjs <Playwright模块绝对路径>`。脚本自启Vite5189，正常原始输入从开机到2721/2800/3000帧，仅路由候选清单，带layers截图，最后关服务。
- 当前`gameplay/verification.json`为TECHNICAL-CHECKS-PASS-ART-REVIEW-REQUIRED。2721/2800有232定位行53760像素，3000有184行42240像素；稳定、只读、精灵/边框损伤0、拒绝来源0，错prop拒绝PASS。

最初候选出现旧模糊塔楼向左错位的重影。当前渲染器新增可选blendRight和restoreEmptyBackdrop：后者仍需精确原行列/CHR/色板授权，只恢复原`presentation.backgroundEmpty`且非精灵的已知空图样本，不按RGB猜空气。新增候选`stage-1-tower-density-air`将相同配准区域裁到x2080,y352,w48,h160，清理旧前景覆盖到原非碰撞空气的部分。生产清单尚未引用这些候选选项。

最新frame-2721.png已人工查看：大块左侧旧塔影基本消失，但约截图x240/y100、x256/y350仍有小灰碎片，左下旧地面与新图清晰度也有明显落差。**当前不合格，不要直接安装或宣称整体清晰度修好。** 应进一步定位实际旧层来源和边界，维持源身份保护，不扩大为按颜色删地形。该新空气恢复路径还未专门加入错CHR、错色板负例，现有候选报告的wrongProp不能代替；补验并保留首失败、同帧修前修后图。早期重影截图曾被同名重跑覆盖，不宣称已有完整修前图。

最新TypeScript生产构建81模块PASS。构建成功不等于候选安装或视觉验收。

## 制作6已经实际安装的主要变化

下面表示接入现状，不表示全部终验。详细来源、候选否定稿及诊断样本数见两份PRODUCTION_6进展文档。

| 范围 | 实际安装与边界 |
| --- | --- |
| 第1关 | 暖光入口远景v2及后半连续基地前景已安装，源exec-72df7304。现有大段源密度不足；上述塔楼新图仍为候选。 |
| 第7关 | 入口y0..1568、咽喉1504..2192、下段2112..3360连续区已安装，暗橄榄角状甲壳/灰骨/暗红组织。浅白throat-bright-v3是用户否定稿，禁止作为正式方向。所有连续区仍要按密度重审。 |
| 第8关 | x768..2304及2240..3776连续前景已安装，灰骨/暗红组织与入口衔接，但实际密度约1.03，未达高清验收。动态口器独立。 |
| 第6关中段 | full-middle-v3已安装，x0,y1376,w256,h848，底部64像素衔接。源exec-cc75f028；旧窄中段v2未安装。 |
| 第6关口穴 | four-states-v1已安装，完整64x64原CHR/色板足迹，原敌人5d和bank8地址锚点约束，26种实际足迹及1清除态；46组动态地面来源仅按本地精确身份恢复。第一次32像素误锚候选已否定，rejected-first保留。 |
| 第6关Boss房间 | NativeNestArena连续骨壁地面v2，源exec-758cfbda。原IRQ15/相机模式2、原扫描身份约束，排除动态112x112本体区。嘴部切换改用相同房间背景，消除了下颚矩形旧背景缺口。 |
| 第8关Boss房间 | floor-band-v2、ceiling-continuous-v1、floor-cap-v1已安装。NativeArenaBandRenderer支持独立平面，原32列CHR/色板/细滚动保护。顶棚行8..31，上沿为实际IRQ13行195..200的细行2..7，非假造平台高度。 |
| 人物可读性 | NativeCombatLighting对1P/2P及小兵有限单调提亮，alpha保留。这只是可读性修正，不是全人物动作重新绘制完成。 |
| 激光和水 | NativeLaserArt使用原代码21..24与精确CHR/色板2保护的四向玩家解析光束；NativeSceneWater方向性水纹跟随原暂停时钟，池塘暂停/恢复有实际检查。 |
| 效果图集 | effects02..11-v3、combat-variants-v2及effects12..1a-v2已安装到actors/effects两份清单。包含弹丸、8榴弹姿态、M/S/L/F/R道具、爆炸烟环消散和四向光束图集，运行时精确解析激光保留。清单除bitmap路径外，与本轮前备份逐字段一致，未改CHR、色板、动作码、边界或后坐力。 |

Boss实际版本：第2关body-0-v2/seats-v2，第3关fortress-hull-v3/fortress-cores-v2，第4关chandelier-v3/arms-v3，第5关whole-five-states-v3/three-port-states-v3，第6关jagger两嘴态v2/eyes-v2，第7关body-0-v2/parts-v2，第8关body-0/1-v2/eyes-v3。第1关仍为此前六本体和部件，不能写八Boss本轮全部重画完成。第7关额外黑色破坏、紫色OAM部件仍有旧独立素材。

第4关安装器同时将NativeChandelierArena静态轨道加载由v2改v3，这一静态路径变动发生在候选截图验证后，尚需当前完整流程复查。不要随便重跑安装器覆盖原备份。第8关本体的面部眼态与额眼独立渲染，不能把图集中未实际命中的部件算覆盖。

## 已修工程问题及证据边界

- 第7关完整卵壳漏图已补10种完整16x16足迹；破坏产卵器6e/6f/70到37来自原bank4表，不按颜色删除。完整/受损/毁坏按确切模块与CHR/色板绘制。
- 第7关65505帧闪回为DMA滚动165而PPU扫描共识168。NativeDisplayedScroll仅IRQ0在200行压倒共识下容许±3，第6关仍限原±1及门IRQ0e/0f。65504/5/6三点修前修后和负例保留。第7关16192帧逐帧检查只见77709正常过关退出大变化。
- 第8关踏压原IRQ06实际PPUADDR相位已校正；NativeStompingScanlines还要求原关卡、敌人49、水平滚动、至少32行扫描尾段共识。86种来源独立stomp scope；错实体/IRQ/phase/水平/CHR拒绝。原86000帧219样本与45行专项负例PASS，但不能据此替代所有双人位置和结束切换美术验收。
- 第6关历史6954帧报告必须区分：旧stage6-temporal-door-fixed是制作5；本轮stage6-mouth-temporal覆盖已安装中段与口穴，只有55250入场大变化，55981/57457闪回未再现。**这次逐帧报告早于新Boss房间，不代表新房间逐帧通过。**
- 新第6关房间单双人各180帧原始输入诊断、各9次隔离检查PASS，错CHR/色板/phase/IRQ、精灵/边框、动态本体侵入0及只读稳定均通过。口穴单双人各四诊断中，双人四点未观察到真实开口，不能写双人四态验收。
- 第8关房间三点（含第7关原地板回归）PASS。第8关顶棚5760、地板8880像素含上沿1440，错CHR/色板/相位、无最终Boss、精灵/边框、只读稳定通过；截图旧亮紫上沿消失。完整出入场/破坏过渡仍未终验。
- 新Boss局部诊断在`output/production-6/final-art/bossN-validation/`；每组许多样本是过渡/非本体状态，不把诊断数量当动作覆盖。第2关11诊断4本体，第3关11诊断6本体，第4关12诊断5本体，第5关9诊断2本体，第6关14诊断2本体，第8关11诊断2本体。
- effects-v3-review十点41效果实例通过稳定/只读；effects-combined-review/bindings-verification.json证明清单身份规则未改；test-combat-readability最近8诊断及代码21..24四向激光PASS。这不是所有敌弹变体和所有爆炸姿态视觉验收。

## 正常流程、绑定审计与99命试玩必须分开

`scripts/check-production-six-campaign.mjs`最近一轮正常单人91844帧、双人91122帧，从原开机输入完成八关及结局，未选关、未99命、未注入存档；1530/1518个60帧渲染样本，900帧间隔重复渲染/只读PASS，浏览器错误0。它包含第6关房间/口穴及效果，但**早于新增第2/3/4/5/8关Boss和最终房间**。对应`campaign-mouth-effects-source-hashes.json`，较旧`latest-campaign-source-hashes.json`仅历史。最新全部资源仍需完整正常回归、源哈希、实录和人工审查。

`scripts/audit-all-actor-bindings.mjs`逐帧按原硬件OAM归属审计正常单/双人完整输入：单人519026、双人637357次屏幕范围内提交实例都有高清替换，归属冲突0，940/1160种对象色板绑定，八关及结局3043/3051均确认。报告在`actor-full-audit/solo`和`coop`。这是绑定与提交审计，不保证每像素可见、全部艺术品质或背景Boss覆盖。首版只计剩余原图导致零计数的错误报告保留为rejected-zero-counter.json；后来修正并强制正数，不把旧零计数当PASS。

原模拟`test-native-scene.mjs`已有900输入/1300开机CPU帧缓冲序列化一致、2400诊断重合成像素一致、3236 OAM精确匹配PASS。最新原滚动6/7和踏压45行负例回归通过。只读技术一致性不等于美术全部合格。

用户授权试玩辅助：开局98备用命+当前1命=99，所有关任选，单双人可用，非无敌/锁命。原始规则与正常输入回归另外保留。此前dist真实UI单/双人八关16组合PASS，但早于后续Boss/房间/DPR变动，最新发布前应再验。禁止把99命试玩/诊断存档成果写成正常原始通关。

## 仍需完成，不能跳过

1. 按原关主题重审八关连续场景，优先解决已确认低密度、前后景边界、原图穿帮、脚底接触和跨区光照；第一关高清候选残片先定位，再推广足够密度的连续生产。第1/7/8及其纵横跨段是重点，第2—5也必须主动通查。
2. 全人物和敌人全部实际动作的材质、剪影、alpha、枪口、受光及有效分辨率；不能以绑定审计替代艺术终验。Boss完整出场/攻击/受损/破坏/离场和旧独立部件需逐项审查。
3. 玩家与敌方全部弹种、朝向、命中、爆炸、道具、密集战斗和单双人辨识度；保证原显示范围、时机和碰撞不变。
4. 主动设计并验证八关合适的环境动态。现有树冠/池水不等于全游戏叶片、水流、瀑布、雨、蒸汽、冷凝、生物组织等已完成。动态跟随原暂停时钟，检查遮挡、视差、暂停恢复，避免全屏统一闪动。
5. 当前完整正常单双人回归、关键跨界逐帧、全动作和高密屏实际截图；保留首失败及相同输入同帧对比，报告注明资产版本和未覆盖范围。
6. 更新标题/菜单/界面、资源清单与用户说明，确认缺图、路径、许可来源和离线启动；最终构建真实启动及99命16组合；录制最新完整八关与结局视频，制作并验证最终可用包。当前无最终新ZIP，不要靠更名旧包交付。

旧`output/releases/SuperC-HD-99Lives-AllStages-2026-11-30.zip`和`output/videos/SuperC-HD-eight-stages-full-run-final.mp4`（25分30.7秒）是制作5历史基线，早于本交接大量修订，保留而非冒称最新版。

## 运行入口与注意事项

- PowerShell；默认node可用，实际路径`E:/companysoft/nodejs/node.exe`。构建`npm run build`，本次最后81模块PASS。
- Playwright：`C:/Users/lxx/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs`；Chrome：`C:/Program Files/Google/Chrome/Application/chrome.exe`。
- 先读脚本process.argv再执行。`check-scene-density-panel.mjs`、`check-render-density.mjs`自启5189并finally关闭，顺序运行避免端口冲突；其他脚本可能需要指定现存URL和模块路径。
- 不信旧sessionId或服务仍活着；检查具体进程命令/端口，不终止无关node。output和dist避免触发Vite无限重载。
- 主要代码：NativeWorldSceneRenderer、NativeDisplayedScroll、NativeStompingScanlines、NativeNestFracture、NativeWorldPropRenderer、NativeNestArena、NativeArenaBandRenderer、NativeChandelierArena、NativeCombatLighting、NativeLaserArt、NativeRenderResolution及main。
- 常用核验：check-whole-scene-candidate、check-production-six-campaign、audit-all-actor-bindings、check-nest-arena、check-final-arena-bands、check-boss-two-v2至check-boss-eight-v2/v3、test-combat-readability、test-displayed-stage-six-scroll、test-displayed-stage-seven-scroll、test-stomping-scanline-evidence。
- 候选源、图集清底失败稿、错误报告和未安装资产不能算正式内容。所有新增成果区分生成、加载、接入、技术PASS、人工视觉验收和正常完整流程验收。

## 音乐延期持续记录

历史参考：https://www.youtube.com/watch?v=uSXcfiArtIA 。高清音乐未完成，原配乐和音效保留；按用户最新指令不阻塞本次其他内容可交付。恢复时核对合法可听来源，原创或授权音轨，段落、循环、保留音效混音及暂停/事件切换/双人/全结局验收。详细历史见MUSIC_HD_TRACKER.md。后续交接继续保留此链接、状态与下一步。

制作7接手后先产生实际可验证的改进，不再以写计划结束；完成上述终验后再生成最终可交付包。
