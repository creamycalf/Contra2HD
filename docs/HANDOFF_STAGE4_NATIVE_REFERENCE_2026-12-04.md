# 第4关实际选择纠正交接
日期：2026-12-04

已安装：实际绑定审计增加--emitted，读取PPU合成时presentation.replaced与renderer.selected的同一对象记录；未替换对象必须有实际visibleNativeOam才计入原图缺项。

候选：原始单双人第4关实际合并116绑定，单人80/双人111，原图可见未绑定均0，仅code15源闪光密度失败。verification/hd-kit/stage-4-runtime-art-emitted.json。此前8种缺项的结论否定：帧末CHR已被IRQ切为空白，实际OAM发出非零样本，渲染时已选中素材。

否定：以帧末findArt失败等同实际可见缺图。旧报告保留；其图案差异只描述帧末银行。第1~8关旧runtime-art报告都属于帧末资格查询，后续真正替换前按--emitted补证，不据此新造替身。

候选：原生透明参考尝试因帧末全空无法导出，改为记录实际OAM发光槽位和空参考原因，不补画。未生图、未改正式绑定、未修改游戏规则。继续T1运行时遮罩向后续关卡补证。
