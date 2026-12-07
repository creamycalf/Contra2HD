窗口B审看：[REVIEW_SUMMARY_B](REVIEW_SUMMARY_B.md)
# 美术查看入口
日期：2026-12-04

制作标准：1080p，近景≥4.5，远中景≥2；候选全部默认关闭。图片仅保存在本机。整关完成、图像结构检查、最终流程验证分别判断。

| 关卡 | 当前进展 | 当前 / 新版对比 |
|---|---|---|
| 1 | AUDIT22整关母图候选：连续晚霞一整层，建筑源RGB/近景落脚材质保留，楼体下方缺画区补侧墙；竖向开场从同一母图裁出，排除旧独立天空补块。自查：长图已看，最终实机由B一次复拍；新远景密度如实记清单，非最终画质验收。踩坑清单已核对 | [整关母图](../assets/candidates/rom-foreground/stage-1/audit22-world-final-thumb.jpg) / [16:9世界框](../assets/candidates/rom-foreground/stage-1/audit22-world-16x9-frames-thumb.jpg) |
| 2 | AUDIT17：17屏现代金属整屏静态试玩交付，清单不再排除精确墙界待修屏；自查：世界长图蓝/绿区按原版过渡，材质/磨损/体积基调一致，源图全不透明，无明显纯黑孔/黑边。墙界/深坑细缝试玩后再修；坦克Boss由B独立接入，实机待验。踩坑清单已核对 | [试玩长图](../assets/candidates/rom-foreground/stage-2/audit17-world-thumbnail.jpg) / [17屏](../assets/candidates/rom-foreground/stage-2/audit17-contact-sheet.jpg) |
| 3 | AUDIT22整关母图候选：单一实体归属无重影，左端同一棕榈林接续，右端统一连续远景；桥侧壁/地面/天花板原像素保护。自查：整关与四个离线16:9框已看；最终游戏复拍待B，原前段棕榈重复纹样和新远景清晰度仍为后续改进项。踩坑清单已核对 | [整关母图](../assets/candidates/rom-foreground/stage-3/audit22-world-final-thumb.jpg) / [离线16:9位置](../assets/candidates/rom-foreground/stage-3/audit22-offline-focus-thumb.jpg) |
| 4 | 20/20屏两项必检通过；004假横架已删，013~015细线原生保留（局部密度1），017四块台面按ROM参考独立平移/等比缩放，格栅误入近景已剔除。全关3源像素羽化、16补画/最大12视差；世界长图画法/亮度/金属材质基本一致。清单stageReady=true，候选默认关闭，交B试玩，未安装。踩坑清单已核对 | [20屏分层表](../assets/candidates/rom-foreground/stage-4/contact-sheet.jpg) / [世界长图](../assets/candidates/rom-foreground/stage-4/world-thumbnail.jpg) / [017对照](../assets/candidates/rom-foreground/stage-4/screen-017-platforms-aligned-review-thumb.jpg) |
| 5 | 21/21屏两项必须检查通过；浓绿苔岩、蓝紫深处与翠绿钢箱，体积/冷暖方向保持。已处理AUDIT10：020只留原版左下地面。自查：问题为跨屏色差/接缝待末轮；005~007原版细线局部密度1已记录；踩坑清单：已核对 | [世界坐标缩略](../assets/candidates/rom-foreground/stage-5/world-thumbnail.jpg) / [21屏分层表](../assets/candidates/rom-foreground/stage-5/contact-sheet.jpg) / [020对照](../assets/candidates/rom-foreground/stage-5/screen-020-audit10-comparison-thumb.jpg) |
| 6 | 未开始：本轮俯视地形批量处理，维持巢穴暗调 | 待本轮产出 |
| 7 | 未开始：本轮整关批量处理；Manooki4.641/4.609满足新密度，不因低于6返工 | 待本轮产出 |
| 8 | 未开始：本轮整关批量处理，维持巢穴暗调 | 待本轮产出 |

源哈希核对320图片/999绑定，按新门槛解除14个密度失败；另55个密度失败与361个缺尺寸项继续保留。没有整体art-gate通过项，原因仍包含锚点/色调/落脚证据。报告：verification/hd-kit/installed-audit-1080.json。预设preview=all尚未接入，当前使用alignment=v2&slope=v2或refine=v2单独查看。

入口离线候选：首轮2张，选a；[校准后](../assets/candidates/stage-1-entry-refine/detail-a.png)，SSIM0.916332/密度5.225，266既有图结构边缘最大0.25，边界色差/alpha变化0。新补绘尚未截整关最终帧；旧六帧不代表新增人物、固定敌人完好/摧毁检查已完成。角色光照协调也留待最终六帧逐张判断。

2026-12-05：第1关新增六帧含3组接缝、3组原版跳跃状态为0的人物，以及墙炮state4完好/state8摧毁；人物完整，脚底/光照仍以逐帧视觉为准。原版墙炮3处位置已推导，两处重绘范围保留独立对象范围。背景升清晰后人物亮度偏高，留到角色批量统一协调。alpha边缘插值与矩形所有权裁切接缝两次处理仍未通过，stage-1补绘及旧slope局部图previewEligible=false，PNG离线候选保留。当前正式场景本身也有IRQ分段及旧图模糊问题，不能用新局部纹理将其掩盖。下一项第2关。


AUDIT18/19 A局部编辑交付：第1关002左缘地砖/墙面，世界落脚864不变；第3关017仅左上非实体远景雾光衔接016，桥/岸保持原图。[002实际采用前后](../assets/candidates/rom-foreground/stage-1/screen-002-audit19-final-review-thumb.jpg) / [017实际采用前后](../assets/candidates/rom-foreground/stage-3/screen-017-audit19-final-review-thumb.jpg)。最新源在各关integration-manifest；同位置16:9原尺寸实拍待B写入REVIEW_SUMMARY_B，未把局部缩略当作实机通过。

AUDIT21 A交付：1关000/001/017、3关000/025同图两侧各40像素扩画，中心原像素保留；1关002/017采用世界对齐左屏材质局部接缝修补；3关017原版为桥侧壁，已换湿润钢梁/凹面板，顶沿与落脚线保留。[实际采用8项](../assets/candidates/rom-foreground/stage-1/audit21-delivery-thumb.jpg)。源图及世界rect见两关wide-extensions-audit21.json，实体源见integration-manifest；本地审看无新增纯黑洞，16:9复拍/运行结论待B，非最终验收。

AUDIT22后续离线检查：第4关金属基调相近，竖向亮度分段和底部转向覆盖边界待统一；第7关蓝组织/红黄骨轨至深青段明暗突变、重复纹样明显；第8关坡道/竖向段紫色亮度分段，路线外灰区未做实机通过结论。[4长图](../assets/candidates/rom-foreground/stage-4/audit22-world-thumb.jpg) / [7只读长图](../assets/candidates/rom-foreground/stage-4/audit22-stage7-world-check-thumb.jpg) / [8只读长图](../assets/candidates/rom-foreground/stage-4/audit22-stage8-world-check-thumb.jpg)。具体记录audit22-followup-review.json，7/8由B修改，A未写B素材。

AUDIT22第4关后续：已在同一世界图上对竖向接缝的32原生像素邻域统一色温/明暗（单通道≤6%），位置/轮廓不动，[色调候选](../assets/candidates/rom-foreground/stage-4/audit22-world-tone-thumb.jpg)。world-delivery-audit22.json限定只裁已有屏rect，外部灰色未画区不作为交付场景，也不影响现有已接新图；非全世界覆盖验收。

AUDIT22第1关最终更新：revision=audit22-continuous-sky-facade-final；原未知楼体下方统一为连续立面，未采用自动填画产生的水面/额外台阶；4个坑背墙用同一立面补成凹槽，平台顶沿及坑底原像素恢复。[最终四位置离线16:9](../assets/candidates/rom-foreground/stage-1/audit22-offline-focus-thumb.jpg)。第3关母图已交，4已覆盖路线色调候选、7/8只读检查均已交；B安装/构建与最终游戏复拍尚未替代为A结论。

AUDIT23第1关：母图1249墙体与8737坑背墙/右柱按邻接建筑材质重画，轮廓2原生像素带保护；单一世界天空橙黄降低并向紫红统一。[四位置离线16:9](../assets/candidates/rom-foreground/stage-1/audit23-offline-focus-thumb.jpg)。revision=audit23-stage1-material-sky-unified，B导入/复拍待做。

AUDIT23第3关：在同一世界母图上，把桥下方形水口接成有深度的湿岩河道并跨过旧图下边界，近景/桥岸外扩2原生像素保护，落脚不变。[25885离线16:9](../assets/candidates/rom-foreground/stage-3/audit23-watermouth-offline16x9-thumb.jpg)。revision=audit23-stage3-watermouth-continuous，B导入/复拍待做。
