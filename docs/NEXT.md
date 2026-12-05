# 窗口A进度
日期：2026-12-06
第2、3关按规格第二、三节执行（已重读23:10修订）。
公共脚本已提交：check-foreground-delivery.mjs、split-foreground-layers.mjs；2/6关禁止--fix-alpha。
检查：node scripts/check-foreground-delivery.mjs <关> [screen-NNN]；非零退出表示未全部通过。
拆层：node scripts/split-foreground-layers.mjs <screen.json> <整屏.png> <原生地形mask.png> [远景局部补画.png]。
拆层先输出白色16像素补画带；图像模型编辑后再次运行才记录补画完成；须核对遮罩，不能将装饰树当落脚面。
俯视关deliveryEvidence.depthInpaintWorldRects标注深坑，depthReview绑定候选哈希；阴影不计空洞。
第2关17屏恢复不透明选择并复查；011/012仅纯黑空洞遮罩补画深处，桥面外像素锁定。
已处理AUDIT第1条：17屏空洞/不透明复查通过；011/012补深坑，015/016补上沿深处，004恢复既有RGB不透明。
第2关整体仍有geometry/fixedObjects证据缺项及部分palette失败，全部默认关闭；不得称整屏已交付。
第3关基调：明亮浓绿丛林，暖金亮边，深蓝绿阴影；000整屏已生成、拆层、补画16像素并离线合成审看。
第3关000轮廓mask为暂定平地范围，未完成原版轮廓验收，deliveryPassed=false。
第3关001~004批次并发返回未保留屏号映射；本地exec图片及batch-001-004-provenance.json保留，禁止盲选。
第3关005~008整屏已落盘并逐屏提交（005风格需补绘）；009~016整屏生成中，屏号映射已存。
后续仍为第3→4→5→1关整屏含远景，不另做旧远景。
源码/清单具体路径提交；图片仅本地；未启动游戏或服务器。
Git post-commit的LFS shell遇系统对象访问错误，但提交已入HEAD；确认log后不重复提交。
