# 已审计源图指纹交接
日期：2026-12-04

候选：原始完整art-gate报告保留测量时sha256；当前320图片/999绑定逐文件重新计算，全部一致。verification/hd-kit/installed-audit-sources.json同时保留历史指纹、当前指纹、原始crop与nativeSize。

已安装：tools/hd-kit/verify-audit-sources.mjs。需本地原始output/art-gate/installed/report.json与inventory.json再生成；缺历史记录不能自行用当前哈希冒充。未修改任何图片或绑定，源图一致仅支持复用旧测量，不豁免缺失锚点、色调和地形证据。

候选：逐关--emitted报告按实际选择统计，可与本指纹清单联合复核源密度。其余实际选择补证继续运行。
