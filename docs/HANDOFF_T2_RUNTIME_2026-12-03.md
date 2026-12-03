# T2 运行时地面原型交接
日期：2026-12-03

候选：terrain=v2默认关闭，NativeTerrainRenderer按只读ROM碰撞裁切已有材质，周期128，密度9.797；通过候选文件art-gate和build。塔楼、IRQ与未识别平台保留。负斜坡越过16px单元的部分已补齐。

候选：scripts/check-terrain-candidate.mjs从原始开机控制器路线捕获单双人2600/2721/2800/3000开关截图和3000..3180视频。固定帧渲染稳定且不写模拟器，第一关通往第二关终点与独立模拟器一致。报告在verification/hd-kit/terrain-runtime-{solo,coop}.json，素材门槛报告terrain-runtime-material.json；完整媒体在output/terrain-runtime-review-final。

否定：两轮截图检查后仍有旧地形残留重影，不能写T2完成或脚底偏差0。下一步先分离旧地形与装饰像素所有权；按两次失败规则先做独立T3角色/弹丸绑定审计。钢材、边沿带和完整连续流程验收未开始，不以技术检查代替美术。
