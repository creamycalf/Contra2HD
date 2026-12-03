# T3 角色绑定与闪光候选交接
日期：2026-12-03

候选：逐帧原始单双人第1关实际选中89/107个绑定，合并122个，仅code15尖刺爆炸密度5.375不足。sprite-00为空图，单独计数，不能列成缺美术。完整报告verification/hd-kit/stage-1-runtime-art.json，脚本scripts/audit-stage-one-runtime-art.mjs。

候选：用内置image_gen一轮生成四张单帧闪光替代选择，不做独立动画。完整提示词、原路径见assets/candidates/stage-1-flash/provenance.json，原图已复制进public/hdpack/candidates/flash。flash-2密度26.125、透明余量、亮度、独立测量核心中心均通过；其余三张锚点超限，否定。测量脚本tools/hd-kit/measure-flash.py，报告flash-measurements.json、stage-1-flash-gate.json。

候选：effects=v2默认关闭，原CHR模式、边界、计时不变。单双人分别754..757、1095..1098帧八组开关截图，实际命中候选，渲染稳定只读；第一关终点与独立原始输入基线一致。build通过，媒体output/stage-1-flash-review，报告verification/hd-kit/stage-1-flash-runtime.json。

未开始：整关装饰锚点、背景光照终验；T2重影未解决，下一步先补独立分层证据，不直接重试整关覆盖。当前未推送远端，正式素材未覆盖。
