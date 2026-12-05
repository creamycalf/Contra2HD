窗口B审看：[REVIEW_SUMMARY_B](REVIEW_SUMMARY_B.md)
# 美术查看入口
日期：2026-12-04

制作标准：1080p，近景≥4.5，远中景≥2；候选全部默认关闭。图片仅保存在本机。整关完成、图像结构检查、最终流程验证分别判断。

| 关卡 | 当前进展 | 当前 / 新版对比 |
|---|---|---|
| 1 | 候选：五块补绘首轮10张，离线密度4.610~5.225、SSIM0.921~0.940、856结构采样≤0.25；实际边界仍有细线，否定本轮渲染接入，已撤下预览。塔楼线性校正保留 | [六组对比](../output/stage-1-batch-review-corrected/index.html)；[站立接缝](../output/stage-1-batch-review-corrected/solo-564-on.png) / [炮台摧毁](../output/stage-1-batch-review-corrected/coop-3285-on.png) |
| 2 | 候选：17屏近景首遍存稿，钴蓝→橄榄绿基地、暖象牙亮边/深色阴影；000~003已撤销灰调回退并按ROM遮罩修正，15屏完成边缘带编辑，004阈值≤1，005无墙界。已统一轻调饱和度/对比度；边界数字为墙层alpha测量，材质条纹/接缝/密度及整关覆盖留最后验，默认关闭 | [整关缩略](../assets/candidates/rom-foreground/stage-2/world-thumbnail.png) / [17屏](../assets/candidates/rom-foreground/stage-2/contact-sheet.png)；原版/现有/新版：[入口](../assets/candidates/rom-foreground/stage-2/screen-000-comparison.png) / [蓝绿](../assets/candidates/rom-foreground/stage-2/screen-004-comparison.png) / [墙界](../assets/candidates/rom-foreground/stage-2/screen-007-comparison.png) / [桥面](../assets/candidates/rom-foreground/stage-2/screen-012-comparison.png) |
| 3 | 制作中：原版浓绿丛林，明亮绿色草地与有色深绿暗部，近景暖色亮边；先做关键屏000，远中景沿用现有图 | [原版](../assets/candidates/rom-foreground/stage-3/screen-000-rom.png) / [现有](../output/fullscreen-art-bases-clean/stage-3/screen-000-base.png) / 新版待生成 |
| 4 | 未开始：本轮整关美术批量处理 | 待本轮产出 |
| 5 | 未开始：本轮整关美术批量处理 | 待本轮产出 |
| 6 | 未开始：本轮俯视地形批量处理，维持巢穴暗调 | 待本轮产出 |
| 7 | 未开始：本轮整关批量处理；Manooki4.641/4.609满足新密度，不因低于6返工 | 待本轮产出 |
| 8 | 未开始：本轮整关批量处理，维持巢穴暗调 | 待本轮产出 |

源哈希核对320图片/999绑定，按新门槛解除14个密度失败；另55个密度失败与361个缺尺寸项继续保留。没有整体art-gate通过项，原因仍包含锚点/色调/落脚证据。报告：verification/hd-kit/installed-audit-1080.json。预设preview=all尚未接入，当前使用alignment=v2&slope=v2或refine=v2单独查看。

入口离线候选：首轮2张，选a；[校准后](../assets/candidates/stage-1-entry-refine/detail-a.png)，SSIM0.916332/密度5.225，266既有图结构边缘最大0.25，边界色差/alpha变化0。新补绘尚未截整关最终帧；旧六帧不代表新增人物、固定敌人完好/摧毁检查已完成。角色光照协调也留待最终六帧逐张判断。

2026-12-05：第1关新增六帧含3组接缝、3组原版跳跃状态为0的人物，以及墙炮state4完好/state8摧毁；人物完整，脚底/光照仍以逐帧视觉为准。原版墙炮3处位置已推导，两处重绘范围保留独立对象范围。背景升清晰后人物亮度偏高，留到角色批量统一协调。alpha边缘插值与矩形所有权裁切接缝两次处理仍未通过，stage-1补绘及旧slope局部图previewEligible=false，PNG离线候选保留。当前正式场景本身也有IRQ分段及旧图模糊问题，不能用新局部纹理将其掩盖。下一项第2关。

