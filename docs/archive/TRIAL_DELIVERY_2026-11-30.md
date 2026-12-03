# 八关流程试玩交付

用户在制作5明确追加“这次直接完成8关整体游戏，最后给我一个试玩版”。本次允许提供试玩包，取代此前不发中间试玩包的限制。最终全美术目标仍未达成，不能把本包称为八关次世代美术完成版。

试玩：output/releases/SuperC-HD-eight-stage-trial-2026-11-30.zip。解压后双击START-GAME.cmd，包含本地Node运行时，不需要npm安装。随机本地端口，关闭服务窗口停止；新版连续场景默认开启，有开关和高清/分屏/原版三种显示。

实际归档883930536字节（约843 MiB），1087个条目，ZIP CRC完整性与相对路径检查PASS。SHA256：aefa899eb8c8b98f0ab4fc3d9316bdd115c7f8ab7b014c893a961b25761c624a；旁置.sha256.txt。

## 八关流程检查

check-eight-stage-trial.mjs：最新代码独立开机原输入，solo91844帧、coop91122帧，八关均经历游戏与过关状态、完整结局均超过180帧。高清抽样每60帧一次，单1530/双1518次，每900帧重复/只读；全部抽样通过。不是逐帧高清渲染或全部美术验收。证据output/trial-validation/{solo,coop}/report.json，无RAM改写和存档续播。

## 试玩包检查

smoke-eight-stage-package.mjs使用包内dist与服务：单/双人实际菜单开始、移动/射击输入、暂停恢复、连续场景开关、三画面模式和声音按钮均通过；脚本错误与缺失资源为0。声音按钮通过不代表音质或高清音乐验收。Node运行时与本机已使用的执行文件SHA256完全相同；本地服务与UI验证使用同一版本本机执行文件。完整文件清单在包内FILES-SHA256.json。

构建73模块PASS；test-native-scene原CPU/framebuffer/序列化与3236 OAM匹配PASS；八关depth-mask各90帧parity PASS。

## 未完成内容

第7/8关完整连续前景、玩家/敌人/Boss全部动作、实体alpha、自然环境动态、毁坏联动、部分配准与接缝仍需制作/验收。新Wadder只做七点实战技术抽样；第7关完整绿色卵壳身份尚未解决。第5关双人60283及第3/4/8关历史偶发重复渲染差异仍开放，抽样通过不消除历史失败。

音乐持续必做：https://www.youtube.com/watch?v=uSXcfiArtIA 。尚未下载/试听/截取/生产接入高清音乐，本包保留原版BGM与SFX。后续取得可听来源、核定段落/循环、保留音效混音、原事件切换/暂停/双人/结局验收；完整追踪MUSIC_HD_TRACKER.md。
