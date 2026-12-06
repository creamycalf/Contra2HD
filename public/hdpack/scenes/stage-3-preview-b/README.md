# 逐屏美术接入数据（窗口B）

每关保存一个JSON，窗口A可放在自己负责的stage-N目录下的integration-b.json，B负责复制到public/hdpack/scenes/stage-N-preview-b并接入。不要改B的渲染代码或启动服务器。

格式与本目录manifest.json相同：stage为关号，enabled固定false，coordinateSpace固定native-camera，screens按屏号排序。每项包含id、rect:{x,y,w,h}、near与far（部署URL）、source（工程原图路径）、sourceFrame（原版输入回放帧）。可另提供nearSource/farSource工程路径供B复制；图片仅本地不提交Git。

横版近远景必须来自同一张完整画稿。当前隐藏区域补画未完成时parallaxRatio=0且maxParallaxNativePixels=0；补画完成才可提高，最多0.25且16原生像素。不要伪称已补画。

rect原样沿用screen-NNN.json的世界坐标；不使用网格、透视或逐列变形。重叠屏按世界坐标重叠区中点分界。单张贴图不超过4096。俯视关整屏一张，可提供fullSource，B另处理不分层分支。

示例：{"stage":3,"enabled":false,"coordinateSpace":"native-camera","parallaxRatio":0,"maxParallaxNativePixels":0,"screens":[{"id":"screen-000","rect":{"x":8,"y":8,"w":240,"h":224},"near":"/hdpack/scenes/stage-3-preview-b/screen-000-near.png","far":"/hdpack/scenes/stage-3-preview-b/screen-000-far.png","source":"assets/candidates/rom-foreground/stage-3/screen-000-full.png","sourceFrame":21345}]}

AUDIT16新增接入门槛：每关先按世界坐标拼整关长图，B人工审看画法、亮度、地面材质一致性，并填写styleReview:{status:"passed",worldMap:"长图路径",thumbnail:"缩略图路径"}才可试玩。缺省needs-review或rejected均保留旧图；不一致交回A统一。审查脚本可显式allowUnreviewedForAudit检查问题，但不能据此把关卡记为已接入。水遮罩URL可按screen-NNN-water-mask.png提供，原版水区白色且岸边不动。
