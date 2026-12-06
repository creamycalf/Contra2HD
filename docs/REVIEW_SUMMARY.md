窗口B审看：[REVIEW_SUMMARY_B](REVIEW_SUMMARY_B.md)
# 美术查看入口
日期：2026-12-04

制作标准：1080p，近景≥4.5，远中景≥2；候选全部默认关闭。图片仅保存在本机。整关完成、图像结构检查、最终流程验证分别判断。

| 关卡 | 当前进展 | 当前 / 新版对比 |
|---|---|---|
| 1 | 候选：五块补绘首轮10张，离线密度4.610~5.225、SSIM0.921~0.940、856结构采样≤0.25；实际边界仍有细线，否定本轮渲染接入，已撤下预览。塔楼线性校正保留 | [六组对比](../output/stage-1-batch-review-corrected/index.html)；[站立接缝](../output/stage-1-batch-review-corrected/solo-564-on.png) / [炮台摧毁](../output/stage-1-batch-review-corrected/coop-3285-on.png) |
| 2 | 17屏空洞/不透明复查通过，已处理AUDIT第1条；011/012补深坑，015/016补上沿深处，004恢复既有RGB不透明。自查：未整体通过，几何/固定对象证据及部分配色仍缺；拼接纹理重复、跨屏细线留待末轮统一 | [整关缩略](../assets/candidates/rom-foreground/stage-2/world-thumbnail.png) / [17屏](../assets/candidates/rom-foreground/stage-2/contact-sheet.png) / [011三联](../assets/candidates/rom-foreground/stage-2/screen-011-delivery-comparison.png) / [012三联](../assets/candidates/rom-foreground/stage-2/screen-012-delivery-comparison.png) |
| 3 | 明亮浓绿丛林、暖金亮边、深蓝绿阴影；26屏整屏稿齐，重复屏已复用。自查：问题：草地线高低、重复棕榈及拆层补画，必需项待修；踩坑清单：已核对 | [整关缩略](../assets/candidates/rom-foreground/stage-3/contact-sheet.jpg) / [001三联](../assets/candidates/rom-foreground/stage-3/screen-001-delivery-comparison.png) |
| 4 | 翠绿金属、钴蓝机械、暖金亮边；20屏整屏齐，019复用018。自查：平台厚度、背景梁柱干扰、拆层待修；踩坑清单：已核对 | [整关缩略](../assets/candidates/rom-foreground/stage-4/contact-sheet.jpg) / [000三联](../assets/candidates/rom-foreground/stage-4/screen-000-delivery-comparison.png) |
| 5 | 21屏整屏稿齐；17/21屏两项必须检查通过；剩008/013/015/019。已处理AUDIT10：020仅原版左下地面，其余暗远景；不新增假平台。自查：其余4屏待修；005~007原版未确认细线保留，局部密度1已记录；材质方向保持 | [020原版/修正/视差缩略](../assets/candidates/rom-foreground/stage-5/screen-020-audit10-comparison-thumb.jpg) / [014分层](../assets/candidates/rom-foreground/stage-5/screen-014-layer-review-thumb.jpg) / [整关缩略](../assets/candidates/rom-foreground/stage-5/contact-sheet.jpg) |
| 6 | 未开始：本轮俯视地形批量处理，维持巢穴暗调 | 待本轮产出 |
| 7 | 未开始：本轮整关批量处理；Manooki4.641/4.609满足新密度，不因低于6返工 | 待本轮产出 |
| 8 | 未开始：本轮整关批量处理，维持巢穴暗调 | 待本轮产出 |

源哈希核对320图片/999绑定，按新门槛解除14个密度失败；另55个密度失败与361个缺尺寸项继续保留。没有整体art-gate通过项，原因仍包含锚点/色调/落脚证据。报告：verification/hd-kit/installed-audit-1080.json。预设preview=all尚未接入，当前使用alignment=v2&slope=v2或refine=v2单独查看。

入口离线候选：首轮2张，选a；[校准后](../assets/candidates/stage-1-entry-refine/detail-a.png)，SSIM0.916332/密度5.225，266既有图结构边缘最大0.25，边界色差/alpha变化0。新补绘尚未截整关最终帧；旧六帧不代表新增人物、固定敌人完好/摧毁检查已完成。角色光照协调也留待最终六帧逐张判断。

2026-12-05：第1关新增六帧含3组接缝、3组原版跳跃状态为0的人物，以及墙炮state4完好/state8摧毁；人物完整，脚底/光照仍以逐帧视觉为准。原版墙炮3处位置已推导，两处重绘范围保留独立对象范围。背景升清晰后人物亮度偏高，留到角色批量统一协调。alpha边缘插值与矩形所有权裁切接缝两次处理仍未通过，stage-1补绘及旧slope局部图previewEligible=false，PNG离线候选保留。当前正式场景本身也有IRQ分段及旧图模糊问题，不能用新局部纹理将其掩盖。下一项第2关。

