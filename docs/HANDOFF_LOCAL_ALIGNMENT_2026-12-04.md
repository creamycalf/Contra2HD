# 第1关塔楼交接
日期：2026-12-04

候选：alignment=v2，沿用正式v5整图，楼底440→432，支撑顶440→432、柱脚512固定。只在worldY408..456单源绘制；带外原采样。首轮画布重采样越带，已改为绘制时裁带。

8组1536×1440开关图在output/stage-1-alignment-review；越带/精灵/边框写入0，稳定/只读/独立核心一致。单双人到第2关终点一致，verification/hd-kit/stage-1-alignment-runtime.json。构图与红梁局部弯折待看，坡道未完成。

下一项：坡道偏差热图与局部校正；程序电极/激光已开工。正式图片保留，不推送。

## 坡道局部带接续
候选：ascent-a及upper-continuous的已测坡段按原版连续斜线局部纵向校正，半带32原生像素，容纳最大16.5像素误差；带外保留原采样。18组固定帧通过保护/稳定/只读/原始终点检查。output/stage-1-alignment-review与verification/hd-kit/stage-1-alignment-runtime.json。
候选：热图output/stage-1-contact-review；配准锚线测量报告verification/hd-kit/stage-1-contact-offsets.json，正补实际alpha边缘；坡顶局部弯曲尚需修正。入口地面、上层凹槽及整关质量未终验。

## 真实边缘追踪结论
否定：透明度自动追踪误选建筑孔洞，出现凸齿，2800帧112~116越界像素。已撤回，恢复连续锚线版本；原18组截图正在按当前代码刷新。候选：192×192坡顶局部重绘进行中，内置imagegen编辑，原图与ROM线参考在assets/candidates/stage-1-slope-local。
