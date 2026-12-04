# 支撑完整锚点与撤下交接
日期：2026-12-04

否定：第二轮4张支撑虽b/c/d通过柱脚顶部Y，补齐柱脚X、双X交点和底梁顶部/底部后全部失败。d柱脚最大X差1.412、第二交点X差1.514、底梁顶部差1.318，超过1原生像素。stage-1-supports-full.json与landmarks-round-2-full.json优先于局部gate。

已安装：候选manifest标记fullGeometryAccepted=false；加载器只允许完整几何验收为true的候选。supports=v2现回退正式图。原始单双人8组撤下检查贡献像素0、开关图一致、只读/稳定/独立终点状态一致，verification/hd-kit/stage-1-supports-withdrawn.json；npm run build通过。

候选：两轮原图、提示词及历史预览图保留本地；旧正式v5与玩家数据未覆盖。原局部预览报告是历史证据，不能称当前仍启用或完整结构通过。原生CHR占用率仍仅诊断，不用于实体轮廓。

未开始：精确修正支撑几何、上层8px与坡道分层、远景真实密度提升。生成已达两轮上限，不做第三轮。下一次先制作独立可复核的完整结构锚点/分层遮罩，再恢复渲染合成，不能沿用局部gate安装。
