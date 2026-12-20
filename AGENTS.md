# 魂斗罗2（Super C）HD重制 — 当前规则

## ★ 当前唯一规格（2026-12-05 22:30，优先于本文件及所有任务文件的冲突条目）
- **唯一规格文件**：F:/aiworkspace/codexworkspace/rea/FCHD/Contra/docs/魂2_唯一规格_2026-12-05.md。两天任务文件只作历史参考。本文件下文的“美术流水线”“工作方式”等旧条目与唯一规格冲突时，以唯一规格为准（例如：不再以现有整图为基准、不再用SSIM约束风格、不再每卡写设计/交接文档）。
- **用户只说“继续”时**：读本文件、docs/NEXT.md和唯一规格；用git status检查改到一半的文件，能完成的提交，不能完成的回退；然后从NEXT.md的位置接着连续做，不用询问，不因上下文长度停下。
- 用户两天不在。必须停下来问的情况只有：改变玩法、删除或覆盖正式素材/玩家数据、推送远端、打正式包。
- **不要以汇报来结束回合**：完成一项（提交、更新NEXT.md）后，直接开始下一项。全部做完、额度用完，或遇到上面的必须询问情况时，才结束回合。
- 清晰度按1080p：近景≥4.5，远中景≥2。

## 目标
全部美术替换为以原版为参考的次世代高清2.5D；瀑布、水流、树叶需动态。
先读本文件、STATUS.md、docs/NEXT.md；历史 docs/archive/ 默认不读。

## 硬性边界
- 地图、碰撞、斜坡、敌人AI、武器、伤害、计时、流程由原版ROM决定。
- 宽屏方案1已授权：只改视野、敌人激活/回收边界和相机，子弹保持原射程，见 docs/WIDESCREEN_RULES.md。
- 第2、6关俯视，不做横向视差或地平线。
- 未知对象保留原图；不按颜色猜碰撞，不用装饰冒充平台。
- 99命及选关仅限已授权试玩辅助；正式流程验证不写RAM、不加载存档。
- 保留玩家数据和正式素材；不推送远端，除非用户明确授权本次推送。
- 2026-12-03 用户要求高清素材不再提交Git。正式/候选/参考图片及音频均仅保留本地，遵守.gitignore；不得git add -f绕过，不恢复图片/音频LFS跟踪。源码、资源清单、来源说明和文本证据继续提交。取消跟踪使用git rm --cached，禁止删除本地素材；历史清理或远端推送须另有明确指令。

## 美术流水线
- 地形以已安装整图精绘为基准；ROM碰撞遮罩只用于测量和校准落脚线（平铺材质替换路线已否定）。
- 装饰/地标=透明图+底部锚点；整图精绘须用放大遮罩参考并检查落脚。
- 动态用着色器/粒子，不逐帧生图，不遮挡判定区域。
- 素材入库前跑 node tools/hd-kit/art-gate.mjs；近景有效密度≥4.5（远中景≥2），落脚误差≤1原生像素。
- 每轮生图4~8张、最多两轮；两轮失败写 docs/BLOCKERS.md，跳过依赖卡继续。
- 生图无返回先查是否落盘，不从头重做。候选对比放 docs/REVIEW_QUEUE.md。
- 新视觉用默认关闭的开关；用户查看不阻塞后续卡。

## 禁止清单
- 整关一次性生图直接当可玩地面；32像素零散贴片。
- 网格扭曲配准地面（旧41区逐关替换）。
- 滤镜、插值、程序化人形冒充高清；用整图平均密度掩盖局部不足。
- 浅白巢穴 throat-bright；旧 SuperC25DEngine 近似引擎。
- 横向拉伸、裁剪、镜像、幽灵实体冒充真正宽屏。
- 以编译、绑定数、模拟测试或历史通关报告代替当前美术验收。
- 第二塔楼 storey-v1 已撤下，禁止用旧 installation 报告重新安装。

## 目录与入口
- src/main.ts：唯一主入口；src/emu：ROM、原生观测、世界定位。
- src/render/NativeHdRenderer.ts：正式渲染；NativeWorldSceneRenderer.ts：连续场景。
- public/hdpack：正式素材；actors/manifest.json：角色；scenes/world/manifest.json：场景。
- scenes/depth/manifest.json：背景；bosses/stage-*/manifest.json：Boss；props：装饰。
- public/roms/superc.nes：本地ROM，不提交。references/nes-super-c：固定上游子模块。
- tools/hd-kit：新版遮罩与art-gate工具；scripts：已有捕获、审计和回归。
- output：本地大体积证据不提交；verification：精选可复核证据。

## 常用命令
- npm run dev / npm run build / npm start。
- 单关候选截图：node scripts/check-scene-candidate-local.mjs <Playwright> 1 2600,2721,2800,3000 <candidate.json> <新输出目录> --layers（双人加 --coop）。
- 发布前八关：node scripts/check-production-seven-campaign.mjs <Playwright> --output=<新输出目录>。
- py scripts/audit-actor-source-density.py；node scripts/audit-scene-local-density.mjs。
- Python 用 py；Playwright=C:/Users/lxx/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs。
- Chrome=C:/Program Files/Google/Chrome/Application/chrome.exe；脚本端口5189不要并行争用。

## 工作方式
- 今天按队列连续执行，优先于手册“一卡一对话”。不询问是否继续。
- 每卡先写 docs/DESIGN_*，完工写 docs/HANDOFF_*、更新 STATUS.md 和 docs/NEXT.md（≤30行），本地git提交后下一卡。
- 同一问题两次失败记 BLOCKERS，转下一张不依赖它的卡；不虚报完成。
- 改美术跑单关快速检查，改程序跑该关流程；完整八关回归仅发布前。
- 状态仅用 已安装 / 候选 / 否定 / 未开始；安装与质量结论分别记录。
- 不按版本号复制文件；git管理版本。不建worktree，不使用子代理。
- 所有新建或更新文档均不添加时区标注。
- 音乐延期，保留原音乐音效；参考 https://www.youtube.com/watch?v=uSXcfiArtIA 。恢复时核对授权、循环、音效混音及双人/结局。

## 工作区游戏测试窗口偏好

自动启动游戏、模拟器或测试工具时，默认最小化或隐藏运行，不抢焦点，不全屏，不弹出游戏界面。优先使用隐藏窗口或无头模式。性能测试需关闭测试窗口的后台节流，检查采样是否有效。仅用户明确要求展示时才显示测试窗口。用户手动启动游戏不受影响。
