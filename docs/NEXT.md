# 下一步
日期：2026-12-03
已安装：T1只读碰撞寻址，6720边界例及单人17108/双人8372点与原ROM一致。
候选：T2 terrain=v2默认关闭；单双人固定帧/录屏及第1关终点核对通过，视觉重影否定。
候选：T3逐帧追踪122个实际角色/弹丸绑定，仅code15密度5.375失败。
候选：闪光一轮四张，flash-2通过六项检查（密度26.125）；其他三张锚点失败，否定。
候选：effects=v2默认关闭；单双人8组实战开关截图实际命中候选，稳定只读，终点一致。
素材及提示词：public/hdpack/candidates/flash、assets/candidates/stage-1-flash/provenance.json。
媒体：output/terrain-runtime-review-final、output/stage-1-flash-review；报告verification/hd-kit。
下一项：补旧地形/装饰像素所有权证据，解决T2重影；同时核对T3背景光照和装饰锚点。
阻塞：T2两轮视觉失败，不能再整屏覆盖；塔楼v5历史8px不豁免，未知对象保留原图。
未开始：钢材/边沿带合成、整关美术终验、第2~8关；宽屏等待魂1已安装。
不重复生成现有材质，不默认开启新效果，不推送远端。
队列：docs/CODEX_全天任务_魂2_2026-12-03.md；评审docs/REVIEW_QUEUE.md。
