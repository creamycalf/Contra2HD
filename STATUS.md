# 当前状态
日期：2026-12-04

当前计划：docs/CODEX_全天任务_魂2_2026-12-03.md；下一卡见 docs/NEXT.md。
状态表示接入事实，质量与验收独立记录；当前没有整关美术终验。

Git素材策略：图片/音频仅本地保留，不再提交。508张图片已取消跟踪并逐文件核对SHA256一致，源码/清单继续管理；未推送或改写远端历史。见docs/HANDOFF_GIT_ASSET_POLICY_2026-12-03.md。

| 关卡 | 地形 | 背景 | 装饰 | 敌人 | Boss | 动态 | 宽屏 |
|---|---|---|---|---|---|---|---|
| 1 | 已安装：scenes/world（旧地形否定） | 已安装：scenes/depth | 已安装：props | 已安装：actors、enemies | 已安装：bosses/stage-1 | 已安装：环境渲染器；覆盖待审 | 未开始 |
| 2 | 已安装：scenes/world（旧地形否定） | 已安装：scenes/depth | 已安装：props | 已安装：actors、enemies | 已安装：bosses/stage-2 | 已安装：环境渲染器；覆盖待审 | 未开始 |
| 3 | 已安装：scenes/world（旧地形否定） | 已安装：scenes/depth | 已安装：props | 已安装：actors、enemies | 已安装：bosses/stage-3 | 已安装：环境渲染器；覆盖待审 | 未开始 |
| 4 | 已安装：scenes/world（旧地形否定） | 已安装：scenes/depth | 已安装：props | 已安装：actors、enemies | 已安装：bosses/stage-4 | 已安装：环境渲染器；覆盖待审 | 未开始 |
| 5 | 已安装：scenes/world（旧地形否定） | 已安装：scenes/depth | 已安装：props | 已安装：actors、enemies | 已安装：bosses/stage-5 | 已安装：环境渲染器；覆盖待审 | 未开始 |
| 6 | 已安装：scenes/world（旧地形否定） | 已安装：scenes/depth | 已安装：props | 已安装：actors、enemies | 已安装：bosses/stage-6 | 已安装：环境渲染器；覆盖待审 | 未开始 |
| 7 | 已安装：scenes/world（旧地形否定） | 已安装：scenes/depth | 已安装：props | 已安装：actors、enemies | 已安装：bosses/stage-7 | 已安装：环境渲染器；覆盖待审 | 未开始 |
| 8 | 已安装：scenes/world（旧地形否定） | 已安装：scenes/depth | 已安装：props | 已安装：actors、enemies | 已安装：bosses/stage-8 | 已安装：环境渲染器；覆盖待审 | 未开始 |

路径均相对 public/hdpack。正式逐关场景清单：
- 第1关：stage-1-entry, stage-1-ascent-a, stage-1-upper-continuous, stage-1-tower-storey-v5, stage-1-tower-supports-v5
- 第2关：stage-2-entry, stage-2-transition, stage-2-olive-lower, stage-2-olive-middle, stage-2-bridge, stage-2-gate, stage-2-gate-open, stage-2-upper-arena
- 第3关：stage-3-entry, stage-3-forest-continuation, stage-3-water-west, stage-3-water-east, stage-3-cliff-west, stage-3-cliff-east
- 第4关：stage-4-shaft, stage-4-entry-corridor, stage-4-shaft-lower-middle, stage-4-shaft-middle, stage-4-shaft-upper, stage-4-shaft-exit
- 第5关：stage-5-cliff-entry, stage-5-cliff-middle, stage-5-cliff-upper, stage-5-roof-west, stage-5-roof-east
- 第6关：stage-6-entry, stage-6-lower-continuation, stage-6-blue-continuous, stage-6-full-middle
- 第7关：stage-7-entry-continuous, stage-7-throat-angular, stage-7-lower-continuous, stage-7-entry-continuous-destroyed-spawn, stage-7-throat-angular-destroyed-spawn, stage-7-lower-continuous-destroyed-spawn
- 第8关：stage-8-entry-continuous, stage-8-west-continuous, stage-8-east-continuous

## 当前质量与证据
- 已安装：卧射 players-prone-four-v2，四动作密度≥11.867；verification/production-8/installation.json、preparation.json。
- 否定：第二塔楼 storey-v1 已撤下，图留作证据；verification/production-8/withdrawal.json。
- 已安装：第一塔楼 storey/supports-v5，密度通过但平台几何仍有8px历史问题，不能称美术通过。
- 否定：旧41区扭曲地形；deck-v5 有重影和接缝，未安装。
- 候选：T1将对全部正式清单做art-gate审计；目前不宣称其余素材全通过。
- 已安装：原音乐音效；高清音乐未开始（延期）。
- 候选：正常八关技术证据 verification/production-7/campaign.json 早于卧射；制作8旧回归含撤下塔楼，不能代表当前资源。

## 任务卡
- 已安装：第0步补齐提交 21ecb2b，卧射保留、第二塔楼未接入。
- 已安装：T0 文档整理。
- 候选：T1 工具已建立，静态遮罩核对失败，尚未满足完成标准。
- 候选：T2 材质两轮8张，4张检查通过，渲染原型受T1阻塞。
- 未开始：T3 第一关收尾、第2~8关。

## T1 当前审计
- 已安装：tools/hd-kit/art-gate.mjs，六项检查与9例正反例测试通过；npm run build通过。
- 候选：33份manifest、999图片绑定、320图片审计；71绑定失败，928缺证据，0整体通过。逐绑定原因见 verification/hd-kit/installed-audit.json。未知尺寸、落脚、锚点、关卡色调范围均不默认为通过。
- 否定：旧41区地形密度或证据不达标，仍维持正式文件不覆盖。tower-v5上层密度6.1875通过，但8px几何历史问题未解决，不能写整体合格。
- 候选：八关原生碰撞编码、材质ID、×6 SVG在 output/masks/stage-N/；这是256行ROM逻辑布局，尚未作为可站立渲染遮罩。
- 候选：直接执行原ROM $f850 落脚例程，获取16种X偏移、碰撞码1~11的曲线；verification/hd-kit/landing-contours.json。
- 否定：第1关静态遮罩运行核对两次失败，分别52/12068、44/12068差异；见 docs/BLOCKERS.md。T2接入依赖此问题，先准备独立材质候选。

## T2 材质候选
- 候选：assets/candidates/stage-1-materials/steel.png，以及round-2/concrete-weathered.png、edge-band.png、steel-alternate.png，检查通过，尚未安装。真实尺寸均1254×1254，计划平铺周期128原生像素时密度9.797；运行时实际周期还须核对。
- 否定：首轮两张混凝土和边沿带、第二轮细混凝土，接缝RMS超12，不再生成第三轮。
- 候选：提示词、来源、实际尺寸见素材目录provenance.json、prompts-round-1.json与round-2/provenance.json；内置image_gen生成。
- 未开始：terrain=v2渲染接入、2600/2721/2800/3000单双人截图、录屏、开关开/关流程检查；受T1阻塞，不将材质通过写成地面完成。

## 最后核对
- 候选：递归追踪260份JSON，仍为999绑定/320图片，审计结论与初次一致；verification/hd-kit/inventory-summary.json。
- 已安装：已知样本检查脚本，deck-v5未接受、旧地形密度失败、tower-v5密度通过但完整验收缺证据；verification/hd-kit/known-assets.json。
- 候选：工具接口及限制见docs/HD_KIT.md，不能把alpha边界检测称为内部伪棋盘格完整检测。

## T1 运行时寻址接续
- 已安装：只读 NativeCollisionReader，6720组边界输入与独立原ROM CPU例程一致；verification/hd-kit/native-collision-oracle.json。
- 候选：原始开机输入第1关单人17108点、双人8372点，运行时读取与原ROM例程零差异。证据为verification/hd-kit/validation-{solo,coop}-runtime.json。
- 否定：静态遮罩仍有单人44、双人29差异；全部归因于士兵生成器覆写（16/15点）和Boss显示/碰撞1像素相位（28/14点）。保留旧失败报告。
- 候选：运行时读取可供T2原型使用；显示轮廓、脚底与斜坡待验证。Boss相位区保留原图，tower-v5不动。

## T2 运行时原型接续
- 候选：NativeTerrainRenderer已接入?terrain=v2，默认关闭，复用混凝土；128原生像素周期，密度9.797，公开候选文件art-gate通过。正式素材未覆盖。
- 候选：2600/2721/2800/3000单双人开关截图、3000..3180录屏在output/terrain-runtime-review-final；稳定且渲染只读。第1关终点与独立原始输入基线一致。
- 否定：首轮负坡面截断已修复；次轮仍残留旧场景坡面宽条和重影，脚底偏差0未通过。按两次失败规则记BLOCKERS，不默认开启。
- 未开始：钢材/边沿带合成、旧地形所有权分离及整关终验；T3敌人和弹丸审计可独立继续。

## T3 角色/弹丸独立子项
- 候选：原始单双人第1关逐帧追踪实际返回的美术对象，单人89、双人107、合并122绑定；仅code15尖刺爆炸密度5.375失败。空sprite-00单列计数，实际可见帧无未绑定项；只覆盖两条实测路线。
- 候选：内置image_gen首轮四张闪光，实际均1254×1254。flash-2六项检查通过，密度26.125；其余三张锚点失败，否定。来源及完整提示词在assets/candidates/stage-1-flash/provenance.json。
- 候选：effects=v2默认关闭，仅追加flash-2原CHR绑定，32×30显示框与ROM计时不变。单双人各4帧确实选中新素材，稳定只读，第1关终点与独立基线一致；verification/hd-kit/stage-1-flash-runtime.json。
- 未开始：T3整关背景/装饰锚点与亮度终验；T2地形重影仍阻塞整关质量，不写第1关完成。

## T2 像素所有权接续
- 已安装：逐关环境证据脚本scripts/audit-stage-environment.mjs。
- 候选：第1关单双人各7组固定帧原图/高清/覆盖/背景，output/stage-1-environment；精选verification/hd-kit/stage-1-environment.json。只读、稳定和第1关终点状态一致。
- 否定：用碰撞外区域作为删除遮罩。solo-2600旧场景碰撞外覆盖35041像素，混有建筑和旧坡边；继续保留未知装饰和塔楼，不进行整屏清除。

## T3 环境核对接续
- 候选：第1关14组隔离背景，保留原生精灵/非空地形/边框写入0，实测亮度130.97~139.97；未定义色调合格范围。
- 否定：现有远景按真实cover/overscan后的密度，第一关3.952、第2/6关3.810，其余3.333；verification/hd-kit/depth-runtime-density.json。
- 候选：每30帧抽查第一关未绘制独立worldProps；整图塔楼不具备独立底部锚点证据。默认关闭的地形与闪光开关保留。

## 第2关独立子项
- 候选：depth=v2默认关闭，俯视背景横向固定；原始单双人第2关终点一致，14组保护/稳定/只读检查通过，verification/hd-kit/stage-2-environment.json。
- 候选：额外渲染累计±4096横向居中诊断通过，verification/hd-kit/stage-2-depth-lock.json；路线本身横向累计0。
- 候选：4张材质均1254×1254、密度9.797，通过现有六项配置；assets/candidates/stage-2-materials，未接入正式图。
- 候选：实测坦克/炮塔并集9姿态密度7.266~7.844，底部锚点待独立参考。第2关远景密度3.810、地形分层和整关美术未通过。

## 第2关角色与弹丸
- 候选：逐帧单双人合并115绑定，源图8项低密度；verification/hd-kit/stage-2-runtime-art.json。
- 否定：电极两轮共10张锚点失败，第二轮偏差2.03~6.04；激光两张六项检查虽通过但比例明显偏离原框，不接入。
- 候选：13张生图原图及提示词assets/candidates/stage-2-effects，精选测量verification/hd-kit/stage-2-effects*；现有解析激光保持，未覆盖正式图。

## 第3关独立环境子项
- 候选：单双人14组环境图只读/稳定/保护通过，原始终点33447/39816帧到第4关，独立核心一致；verification/hd-kit/stage-3-environment.json。
- 候选：现有树叶/水流单人当前检查通过，暂停300帧冻结/恢复，verification/hd-kit/stage-3-dynamics.json；整关美术未终验。
- 候选：两轮8张材质，water及第二轮soil/rock/moss通过，真实密度9.797，assets/candidates/stage-3-materials。
- 否定：第二轮边沿横接缝RMS13.837>12，不再生成；旧整图分层和远景3.333密度仍阻塞地面/整关终验。

## 第3关角色审计
- 候选：原始单双人逐帧125个实际绑定，无可见未绑定项；低密度仅code15闪光及code21/22源激光，verification/hd-kit/stage-3-runtime-art.json。
- 候选：闪光可用现有effects=v2默认关闭候选；激光实际解析显示，复用第2关失败记录，不重生成。

## 第4关独立子项
- 候选：32组相机区段图只读/稳定/保护通过，原始单双人终点47301/51301到第5关、独立核心一致；verification/hd-kit/stage-4-environment.json。
- 候选：工业动态当前实战/暂停300帧冻结/恢复通过，verification/hd-kit/stage-4-industrial.json。
- 候选：116角色绑定，仅code15源闪光密度失败；8种当前无法绑定（rack turret100/101、spinning bubbles92~97）保留原图，未强绑。
- 候选：3种复用材质art-gate通过，密度9.797；炮台4姿态与可塌顶棚源密度通过，底部锚点待审。旧远景3.333/地形分层/整关终验未通过。

## 第5关独立子项
- 候选：29组相机区段图只读/稳定/背景保护通过，原始单双人终点55100/61767到第6关，独立核心一致；verification/hd-kit/stage-5-environment.json。
- 候选：角色合并113实际绑定，无可见未绑定项；仅code15源闪光低密度5.375，verification/hd-kit/stage-5-runtime-art.json。
- 候选：实测悬崖机关/地炮/屋顶炮并集22姿态，密度6.711~13.871；4种复用材质密度9.797通过。独立锚点、地形分层与旧远景3.333仍待补。

## art-gate形状补充
- 已安装：显式nativeAspectTolerance可选shape检查；现有9例工具测试通过，第2关两轮13张重审全部失败，激光比例错误不再留下gate通过歧义。
- 候选：shape仅比较有效裁切纵横比，内部结构、锚点和视觉仍独立检查；docs/HD_KIT.md。

## 第6关独立子项
- 候选：23组俯视区段图只读/稳定/保护通过，原始单双人终点62053/68803到第7关，独立核心一致；verification/hd-kit/stage-6-environment.json。
- 候选：75实际角色绑定，无可见未绑定项，仅code15源闪光低密度；嘴坑3姿态源密度8.292~8.563，锚点未终验。
- 候选：depth=v2默认关闭；横向居中诊断与生物背景单人暂停300帧冻结/恢复通过，verification/hd-kit/stage-6-depth-lock.json、stage-6-pause.json。
- 候选：两轮材质6通过，密度9.797，assets/candidates/stage-6-materials；2否定。旧地形分层和远景3.810仍阻塞整关终验。

## 第4关未绑定补证
- 候选：精确首次未绑定帧采样复现8种；100/101各3个CHR不匹配、94/95各1个不匹配、92/93/96/97无native绑定。verification/hd-kit/stage-4-unbound-patterns.json及output/stage-4-unbound。
- 已安装：独立原始输入精确帧采样工具；未安装新素材。较早可匹配相位不能替代首次未绑定帧证据。

## 第7关独立子项
- 候选：26组区段图只读/稳定/保护通过，原始单双人终点78372/79787到第8关，独立核心一致；verification/hd-kit/stage-7-environment.json。
- 候选：124实际角色绑定，无可见未绑定；低密度5项（旧闪光、源激光、Manooki144/145）。当前脉动背景暂停300帧冻结/恢复通过。
- 候选：4种复用材质通过、密度9.797；本路线未绘制独立worldProps，整图装饰锚点仍待核对。
- 否定：Manooki两轮8张轮廓带失败，第二轮1.62~4.06>1原生像素，保留正式图不接入；旧地形分层与远景3.333继续阻塞整关终验。

## 第8关独立子项
- 候选：32组区段图保护/稳定/只读通过，原始单双人结局180帧在88980/88250到达、完成标记1且独立核心一致；verification/hd-kit/stage-8-environment.json，媒体output/stage-8-environment-resume。
- 候选：118角色绑定，无可见未绑定项；低密度仅旧闪光/源激光。Wadder实测13姿态密度12.688~13.469，锚点待核对；当前脉动背景暂停300帧冻结/恢复通过。
- 候选：4张紫色材质首轮通过，密度9.797，assets/candidates/stage-8-materials仅本地；旧整图低清/地形分层及远景3.333仍阻塞终验。
- 已安装：结局终点/输入与ROM哈希/逐样本日志工具；art-gate12例测试和npm run build通过。

## 宽屏前置核对
- 候选：2026-12-04只读魂1STATUS.md，宽屏仍为候选，fullWorldSimulation=false。
- 未开始：魂2宽屏按队列跳过，未改相机/敌人边界/射程；继续独立资源修复。

## 实际绑定结论纠正（优先于前述帧末记录）
- 否定：把帧末findArt查询当作实际渲染选择。IRQ切银行使第4关8种对象帧末全空，但扫描线确有非零OAM，旧“8种可见缺图”结论不成立。
- 候选：第4关--emitted原始单双人合并116实际绑定，可见未绑定0，仅旧闪光低密度；verification/hd-kit/stage-4-runtime-art-emitted.json。
- 已安装：实际选择/可见OAM审计模式。前述各关帧末绑定统计保留作候选资格记录；正式替换前需实际选择补证，不把帧末资格或数量当美术验收。

## T1 第2关只读碰撞补证
- 候选：原始单双人46046点与独立ROM get_bg_collision零差异，终点到第3关；verification/hd-kit/stage-2-*-collision-runtime.json。
- 否定：静态直接合成，初测与写入追踪仍890/721差异，trace完整保存。仅源列匹配不足以证明动态16×16单元所有权，俯视邻格/墙体语义另验。
- 已安装：逐关底层读取与最后写入追踪工具；不改游戏RAM/流程，静态失败不豁免。

## 第7关实际选择补证
- 候选：--emitted合并124绑定，单双人实际可见未绑定0，Manooki144/145确实选中原低密度素材，前述两轮否定继续有效；verification/hd-kit/stage-7-runtime-art-emitted.json。
- 候选：未发出原生OAM的143/19样本单列排除；最终解析激光与源图密度仍分开记录。

## 原始审计源图核对
- 候选：历史测量320图片/999绑定的sha256与当前本地字节全部一致，verification/hd-kit/installed-audit-sources.json含历史crop/nativeSize；不是用当前哈希冒充历史。
- 已安装：verify-audit-sources工具；指纹一致仅支持复用源密度，缺失锚点/色调/地形证据仍不通过。

## 逐关实际选择最终补证
- 候选：第1~8关--emitted分别122/115/125/116/113/75/124/118实际绑定，单双人可见未绑定均0；verification/hd-kit/emitted-art-summary.json与各stage-N-runtime-art-emitted.json。
- 候选：低密度源绑定分别1/8/3/1/1/1/5/3，源激光最终解析显示另记；第4关旧缺图误判取消，其余资格数量一致，整体锚点/美术仍未终验。
- 已安装：实际选择审计方法优先于历史帧末资格报告。历史320源图/999绑定当前哈希全一致，支持复核源测量。

## T2 独立塔楼参考
- 候选：第一上层原生参考2136/360/152/72（底432）与支撑2144/432/144/80（底512）；上层256动态未匹配像素另排除，支撑11520像素全部源匹配。output/stage-1-landmark-reference及verification/hd-kit/stage-1-landmark-reference.json。
- 已安装：独立参考元数据，不改正式v5；x6为原版诊断放大，不是高清素材。整段坡面所有权与落脚终验仍待解决。

## T2 动态身份补证
- 候选：原始单人逐帧361格中39格身份变化，均在第一塔楼上层；支撑本路线稳定。verification/hd-kit/stage-1-landmark-variation.json。
- 否定：source-index known等同静态建筑；上层仍含火焰，暂不生图。仅支撑具备独立构图参考，正式v5保持。

## T2 独立支撑候选
- 否定：两轮8张，第二轮b/c/d仅柱脚Y通过；补全脚X/双X交点/底梁锚点后全部失败，d仍有1.412/1.514/1.318像素偏差。verification/hd-kit/stage-1-supports-full.json。
- 已安装：候选撤下保护fullGeometryAccepted=false，supports=v2回退正式图；单双人8组贡献0、图像一致、只读/稳定/终点一致，stage-1-supports-withdrawn.json；编译通过。
- 候选：所有原图/提示词及历史预览保留，仅本地；正式v5未覆盖，不第三轮。上层8px、坡道分层及整体美术仍未终验。

## 2026-12-04 塔楼局部校正
- 候选：alignment=v2默认关闭，楼底和支撑顶由440校到432，柱脚512固定；正式v5保留。
- 候选：8组固定帧开关图在output/stage-1-alignment-review；越带/精灵/边框变化0，稳定/只读/单双人到第2关独立终点一致。verification/hd-kit/stage-1-alignment-runtime.json。
- 否定：terrain=v2与全部材质替换路线；远中景密度改为≥3，旧3.333~3.952密度阻塞取消。
- 未开始：坡道偏差热图及局部校正终验。第1关整体候选，程序电极激光接续制作。

## 2026-12-04 程序电光与远景门槛
- 候选：plasma=v2默认关闭，电极84..88、激光21/22/23实际选中；11组稳定/只读/独立核心通过，单双人第3关终点21192/29489。verification/hd-kit/stage-2-plasma-runtime.json。
- 候选：远中景按≥3复核，八关3.333~3.952通过密度项，原图保留；verification/hd-kit/depth-runtime-density.json。
- 候选：第1关坡道实时落脚线与整图锚线热图正在测量，尚未整体完成。

## 2026-12-04 坡道局部候选
候选：alignment=v2已加入ascent-a和upper-continuous已测坡段，半带32像素，最大16.5像素位移；18组保护/只读/稳定及原始单双人终点通过。局部坡顶仍有弯曲，实际alpha边缘测量接续，未记整关完成。

## 坡道接续纠正
否定：实际alpha自动追踪误选内部建筑边缘，出现凸齿与112~116滤波越界像素，已撤回。候选：连续锚线位移版本保留；坡顶局部重绘编辑中，assets/candidates/stage-1-slope-local，正式图不变。

## 第1关局部重绘接续
候选：slope=v2默认关闭，160×160原生小块，两轮内置imagegen编辑后保留第二轮1254×1254；对齐密度7.421，350列空旷坡沿误差≤0.109。18组保护/只读/稳定及原始单双人终点通过。建筑保护边界与坡顶接合仍在修正，整关未终验。

