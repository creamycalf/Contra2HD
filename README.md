# Contra2HD

基于原版NES模拟的八关高清美术重制工程。当前为开发版本，尚未达到最终美术交付标准。

## 本地运行

需要Node.js、npm和Git。高清图片与音频仅在本地维护，不再提交Git或Git LFS。克隆后初始化参考子模块与依赖：

```powershell
git submodule update --init --recursive
npm ci
```

运行前需从自己的素材备份恢复图片和音频至原相对路径（主要为`public/hdpack/`、`public/assets/`和`public/art-direction/`）；仓库保留源码、资源清单和来源说明，单独克隆不含完整运行素材。现有本地工程的素材无需移动或删除。

仓库不包含原版ROM。将本地使用的Super C ROM放到`public/roms/superc.nes`；当前高清映射只适用于工程已验证版本，指纹见`src/emu/NativeSceneReader.ts`。

```powershell
npm run build
npm start
```

开发调试使用`npm run dev`。生产启动使用本地HTTP服务，不要直接双击dist/index.html。Windows可在构建后运行“启动游戏.cmd”。

## 当前状态

- 原版256x240逻辑视区及游戏规则继续由原ROM控制。支持高清、原版、分屏对比。
- 试玩辅助支持单/双人、八关选择、99命；不是无敌或锁命。
- 最新正式素材包含第一关塔楼上层/钢架v5。安装后正常单人91844帧、双人91122帧均完成八关和结局，渲染抽样及只读检查通过；这不代表全部美术已终验。
- 场景源密度、连续区接缝、部分人物/敌人/效果动作、环境动态等仍在整改。最新完整实录和最终交付包尚未完成。
- 真正16:9/16:10宽屏战斗尚未接入。已确认原ROM的敌人激活与弹丸回收受原窗口限制，新增世界坐标基础和测试；不能将其表述为已实现宽屏。详见[宽屏工作记录](WIDESCREEN_COMBAT_2026-12-03.md)。
- 高清音乐延期，保留现有音乐音效。历史参考：https://www.youtube.com/watch?v=uSXcfiArtIA 。

## 验证与证据

```powershell
npm run build
node scripts/test-wide-combat-domain.mjs
node scripts/audit-native-combat-bounds.mjs
py scripts/audit-actor-source-density.py
```

浏览器检查脚本需要将Playwright模块绝对路径作为参数，并使用本机Chrome；现有脚本默认Windows Chrome位置。完整正常输入与99命试玩测试独立记录。关键报告、资源来源和检查边界见`verification/production-7/`。原始单/双人控制器输入保留在`output/controller-validation/`。

历史截图、候选素材、诊断存档和大量生成输出保留在原本地工程，没有全部上传；部分历史诊断脚本需要这些文件。当前运行资源均在public目录，未通过验收的坡道、地面和新卧射候选未安装为正式素材。

最新详细进展见[制作7进展](PRODUCTION_7_PROGRESS_2026-12-03.md)。参考反汇编保留于`references/nes-super-c/`，上游说明随源码保留。勿把历史完成声明、绑定统计或构建成功当作最终艺术验收。
