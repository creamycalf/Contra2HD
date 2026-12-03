# T1 运行时碰撞寻址交接
日期：2026-12-03

已安装：NativeCollisionReader只读DMA快照；collision-oracle在独立诊断CPU中执行原ROM bank-3 $bac0例程。6720组边界输入和原始单/双人第一关17108/8372点均零差异；npm run build通过。工具不写实际游戏RAM、不加载游戏存档。

候选：追踪覆盖全部静态差异。单人16点、双人15点是士兵生成器直接写入平台碰撞；单人28点、双人14点是Boss IRQ显示行落后碰撞行1像素。输出保留静态fail。精选证据在verification/hd-kit，完整追踪在output/masks/stage-1。

候选：T2可用运行时读取建立默认关闭原型；Boss相位区保留原图、塔楼不动。可见轮廓、斜坡接触、足底偏差与美术终验仍待核对。下一项见NEXT.md。
