窗口B审看：[REVIEW_SUMMARY_B](REVIEW_SUMMARY_B.md)
# 美术查看入口
日期：2026-12-04

制作标准：1080p，近景≥4.5，远中景≥2；候选全部默认关闭。图片仅保存在本机。整关完成、图像结构检查、最终流程验证分别判断。

| 关卡 | 当前进展 | 当前 / 新版对比 |
|---|---|---|
| 1 | 暖金暮光、冷蓝混凝土、深红钢构；18屏首轮齐，14屏两项必检通过；013小柱已删，003/012/016/017坑底待修。006/008假梁已删；接入清单排除4屏，整关尚不就绪 | [005关键缩略](../assets/candidates/rom-foreground/stage-1/key-reference.jpg) / [005落脚线](../assets/candidates/rom-foreground/stage-1/screen-005-support-line-thumb.jpg) |
| 2 | AUDIT9/10末轮：17屏各自原图材质编辑及不透明RGBA已存；蓝/绿钢板有体积、接缝、磨损、污渍和变化光照，015/016平涂区已补结构。000独立墙界检查max8/p955未通过；004/005连续地板必检通过；其余分割有投影/装饰缝类别歧义，暂不用于改墙形，边界/深坑待复核，不接入。坦克Boss本体仍由B另做。踩坑清单已核对 | [17屏材质表](../assets/candidates/rom-foreground/stage-2/material-unified-contact-thumb.jpg) / [000墙界差异](../assets/candidates/rom-foreground/stage-2/screen-000-material-boundary-review-thumb.jpg) |
| 3 | AUDIT16：008样稿已展示；000~015各自原图统一暗绿/雾气/侧上光（重复屏复用），009~013暗水、树影倒映和湿岸已齐；叶片与16像素叶后固定层已存，000~013复合表已审。019~025统一020褐灰岩并通过必检；本轮统一稿19/26地形必检通过；009~013窄前岸、016短桥、018岩台待修，整关不接入。踩坑清单已核对 | [008样稿](../assets/candidates/rom-foreground/stage-3/audit16-unified-sample-thumb.jpg) / [前半关统一表](../assets/candidates/rom-foreground/stage-3/audit16-front-unified-contact-thumb.jpg) / [岩石统一表](../assets/candidates/rom-foreground/stage-3/audit16-rock-unified-contact-thumb.jpg) / [叶片复合表](../assets/candidates/rom-foreground/stage-3/audit16-fixed-reconstructed-contact-thumb.jpg) |
| 4 | 20/20屏两项必检通过；004假横架已删，013~015细线原生保留（局部密度1），017四块台面按ROM参考独立平移/等比缩放，格栅误入近景已剔除。全关3源像素羽化、16补画/最大12视差；世界长图画法/亮度/金属材质基本一致。清单stageReady=true，候选默认关闭，交B试玩，未安装。踩坑清单已核对 | [20屏分层表](../assets/candidates/rom-foreground/stage-4/contact-sheet.jpg) / [世界长图](../assets/candidates/rom-foreground/stage-4/world-thumbnail.jpg) / [017对照](../assets/candidates/rom-foreground/stage-4/screen-017-platforms-aligned-review-thumb.jpg) |
| 5 | 21/21屏两项必须检查通过；浓绿苔岩、蓝紫深处与翠绿钢箱，体积/冷暖方向保持。已处理AUDIT10：020只留原版左下地面。自查：问题为跨屏色差/接缝待末轮；005~007原版细线局部密度1已记录；踩坑清单：已核对 | [世界坐标缩略](../assets/candidates/rom-foreground/stage-5/world-thumbnail.jpg) / [21屏分层表](../assets/candidates/rom-foreground/stage-5/contact-sheet.jpg) / [020对照](../assets/candidates/rom-foreground/stage-5/screen-020-audit10-comparison-thumb.jpg) |
| 6 | 未开始：本轮俯视地形批量处理，维持巢穴暗调 | 待本轮产出 |
| 7 | 未开始：本轮整关批量处理；Manooki4.641/4.609满足新密度，不因低于6返工 | 待本轮产出 |
| 8 | 未开始：本轮整关批量处理，维持巢穴暗调 | 待本轮产出 |

源哈希核对320图片/999绑定，按新门槛解除14个密度失败；另55个密度失败与361个缺尺寸项继续保留。没有整体art-gate通过项，原因仍包含锚点/色调/落脚证据。报告：verification/hd-kit/installed-audit-1080.json。预设preview=all尚未接入，当前使用alignment=v2&slope=v2或refine=v2单独查看。

入口离线候选：首轮2张，选a；[校准后](../assets/candidates/stage-1-entry-refine/detail-a.png)，SSIM0.916332/密度5.225，266既有图结构边缘最大0.25，边界色差/alpha变化0。新补绘尚未截整关最终帧；旧六帧不代表新增人物、固定敌人完好/摧毁检查已完成。角色光照协调也留待最终六帧逐张判断。

2026-12-05：第1关新增六帧含3组接缝、3组原版跳跃状态为0的人物，以及墙炮state4完好/state8摧毁；人物完整，脚底/光照仍以逐帧视觉为准。原版墙炮3处位置已推导，两处重绘范围保留独立对象范围。背景升清晰后人物亮度偏高，留到角色批量统一协调。alpha边缘插值与矩形所有权裁切接缝两次处理仍未通过，stage-1补绘及旧slope局部图previewEligible=false，PNG离线候选保留。当前正式场景本身也有IRQ分段及旧图模糊问题，不能用新局部纹理将其掩盖。下一项第2关。

