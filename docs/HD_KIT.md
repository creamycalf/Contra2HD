# hd-kit 使用说明

日期：2026-12-03

候选：工具正在验证，地形渲染暂不接入。当前限制见 BLOCKERS.md。

## 遮罩

在 superc-hd 根目录运行：

```powershell
node tools/hd-kit/extract-mask.mjs 1
node tools/hd-kit/extract-mask.mjs --all
node tools/hd-kit/landing-contours.mjs
node tools/hd-kit/validate-mask.mjs solo
node tools/hd-kit/test-native-collision.mjs
node tools/hd-kit/validate-mask.mjs solo --runtime --trace
node tools/hd-kit/validate-mask.mjs coop --runtime --trace
```

依赖本地 public/roms/superc.nes、public/hdpack/native/levels.json 和 output/native-reference/stage-N.state.json。
ROM哈希必须与levels.json匹配，入口状态的关卡编号必须正确。
输出 output/masks/stage-N/：原生collision-native.png、碰撞码collision-codes.bin、材质编号material-ids.bin、×6矢量collision-x6.svg、mask.json。
未知碰撞码为255，不能当空气。码4水与6~11坡面必须分开解释。
这些图是256行逻辑布局的碰撞码分区；尚不等于240行镜头坐标下可直接裁材质的连续地面。
landing-contours通过独立诊断CPU执行ROM例程，不修改实际运行游戏；输出原始阶梯落脚曲线，尚未合成为平滑地形轮廓。
运行核对当前明确失败，重复命令会返回非零，不应删除失败报告或改预期值使其通过。

--runtime核对DMA碰撞读取与独立原ROM CPU例程，保留staticStatus及静态差异。运行时pass只指寻址一致。--trace记录最后写入和显示相位，输出独立文件。单/双人静态差异为生成器覆写16/15点、显示相位28/14点。NativeCollisionReader处理一次8位ADC回绕，不能用任意次数的%240替代ROM。

## art-gate

```powershell
node tools/hd-kit/art-gate.mjs <spec.json> <output-directory>
py tools/hd-kit/audit-installed.py
node tools/hd-kit/art-gate.mjs output/art-gate/installed/inventory.json output/art-gate/installed --audit-only
node tools/hd-kit/test-art-gate.mjs
node tools/hd-kit/check-known-assets.mjs
```

默认缺证据或失败返回非零；--audit-only仅用于枚举审计，不用于安装。
Python用py，依赖Pillow/numpy。报告report.json包含全部绑定，comparison.png仅展示前96条。

输入示例：

```json
{"assets":[{"id":"concrete","image":"assets/candidates/stage-1-materials/round-2/concrete-weathered.png","nativeSize":[128,128],"tileable":true,"tilingAxes":"xy","toneRange":[60,190]}]}
```

- density：alpha≥96有效裁切除以nativeSize，门槛6；有mesh时同时用渲染三角形最弱奇异值，翻面拒绝。
- alpha：transparent=true检查透明余量、非空、边界污染；当前不能独立证明内部没有伪棋盘格，仍需人工看图。
- tiling：指定轴的RGBA对边RMS≤12；普通材质xy，边沿带x。它是自动筛选指标，视觉接缝仍需重复平铺检查。
- tone：alpha有效区域平均亮度必须在toneRange内；历史关卡未批准范围时不自动判通过。
- foot：requiresFoot=true必须提供独立footMask；仅适用于透明地面轮廓的同尺寸alpha比较，要求有效列一致、顶边偏差≤1原生像素。不能把整张不透明场景当可站立轮廓。
- anchors：requiresAnchors=true必须给出独立测量的pixel/native/scale/origin；投影误差≤1原生像素，比例必须有效。
- shape（可选）：nativeAspectTolerance指定有效alpha裁切与nativeSize的纵横比相对误差阈值。例如0.1表示10%；仅用于明确需要匹配整体轮廓比例的候选。缺参考不猜测，不取代锚点或内部形状检查。第2关激光的中心/密度通过而形状失败由此拒绝。

材质本身无需落脚或枪口锚点，最终合成地形和角色另做相应检查。不得复制图像自身作为落脚参考以证明正式素材通过。
检查结果是pass/fail/needs-evidence/not-applicable，项目状态仍只用已安装/候选/否定/未开始。

## 已知样本

旧41区地形否定；deck-v5密度虽高，缺少独立落脚与接缝证据，不可接受。
tower-v5的6.1875密度通过，但制作8记录8px几何问题；不能满足队列“整图合格”预期。此冲突已记BLOCKERS，不伪造通过。
check-known-assets依赖本地历史deck候选，其他测试无需该候选。

## 逐关底层碰撞读取
候选：`node tools/hd-kit/validate-runtime-stage.mjs 2 solo --trace`（双人用coop）。读取现有output/masks/stage-2与原始控制器输入，每120帧将DMA码/地址与隔离ROM CPU比较；静态差异单列保留。俯视玩家额外墙体/邻格规则及显示落脚均不在此检查范围。trace的lastWrite.pc是指令结束REG_PC，不是汇编起始地址。

## 旧测量来源
`node tools/hd-kit/verify-audit-sources.mjs`对比本地原始完整gate报告里的历史sha256与当前源图，输出verification/hd-kit/installed-audit-sources.json。只核对字节和保留原crop/nativeSize；原图一致不代表锚点、色调或地形验收通过。

1080p新标准：image-checks默认近景4.5，spec.sceneLayer为middle/far时2；不按图尺寸或颜色猜分层。art-gate16例含4个密度边界用例。reclassify-1080-density.mjs读取保留原始SHA256的本地历史报告，核对源字节后只重判密度，输出独立报告，不改写旧结果。
