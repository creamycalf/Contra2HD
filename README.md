# 魂斗罗Ⅱ HD · v1.0.0

[下载 Windows 与 Android 正式版](https://github.com/creamycalf/Contra2HD/releases/tag/v1.0.0)

八关高清画面，可切换 FC 原版和分屏对比。高清模式可选宽屏拉伸或原比例，少数动作和转场仍沿用原画面。重制摇滚音乐可切回原版音乐，保留原版音效。

## 玩法

- 剧情模式任选八关，自动记录关卡进度。设置中的每人 3、30 或 99 命及默认散弹枪仅对剧情模式新开局生效。
- 闯关模式从第 1 关开始，每人 3 命，全员阵亡后从头挑战。
- 单人可选比尔或兰斯，双人合作时 1P 为比尔，2P 为兰斯。

## 安装与操作

Windows 下载 PC ZIP，完整解压后双击 SuperC-HD.exe，保留同目录文件。F11 或 Alt + Enter 切换全屏。

安卓下载并打开 APK，按提示允许当前文件管理器安装未知来源应用，同签名旧版可直接覆盖。横屏操作，左侧控制方向，右侧 A 跳跃、B 射击。

| 玩家 | 移动 | 射击 | 跳跃 | 开始 | 选择 |
| --- | --- | --- | --- | --- | --- |
| 1P | 方向键或 WASD | J 或 Z | K 或 X | Enter | 左 Shift |
| 2P | TFGH | N | M | R | 右 Shift |

PC 支持双手柄和键盘手柄混用。方向键或左摇杆移动，A 跳跃，X 或 B 射击，Start 暂停，LB + RB 打开设置。数字键 1、2、3 分别切换高清、分屏对比、FC 原版。Esc 返回主菜单。

## 版权说明

本项目为个人爱好，非商用。原作版权归 Konami 所有，其他素材按各自许可使用。代码仓库不含 ROM、高清图片和音频素材。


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
