# 当前状态
日期：2026-12-03

当前计划：docs/CODEX_全天任务_魂2_2026-12-03.md；下一卡见 docs/NEXT.md。
状态表示接入事实，质量与验收独立记录；当前没有整关美术终验。

| 关卡 | 地形 | 背景 | 装饰 | 敌人 | Boss | 动态 | 宽屏 |
|---|---|---|---|---|---|---|---|
| 1 | 已安装：scenes/world（旧地形否定） | 已安装：scenes/depth | 已安装：props | 已安装：actors、enemies | 已安装：bosses/stage-1 | 已安装：环境渲染器；覆盖待审 | 未开始 |
| 2 | 已安装：scenes/world（旧地形否定） | 已安装：scenes/depth | 已安装：props | 已安装：actors、enemies | 已安装：bosses/stage-2 | 已安装：环境渲染器；覆盖待审 | 未开始 |
| 3 | 已安装：scenes/world（旧地形否定） | 已安装：scenes/depth | 已安装：props | 已安装：actors、enemies | 已安装：bosses/stage-3 | 已安装：环境渲染器；覆盖待审 | 未开始 |
| 4 | 已安装：scenes/world（旧地形否定） | 已安装：scenes/depth | 已安装：props | 已安装：actors、enemies | 已安装：bosses/stage-4 | 已安装：环境渲染器；覆盖待审 | 未开始 |
| 5 | 已安装：scenes/world（旧地形否定） | 已安装：scenes/depth | 已安装：props | 已安装：actors、enemies | 已安装：bosses/stage-5 | 已安装：环境渲染器；覆盖待审 | 未开始 |
| 6 | 已安装：scenes/world（旧地形否定） | 已安装：scenes/depth | 已安装：props | 已安装：actors、enemies | 已安装：bosses/stage-6 | 已安装：环境渲染器；覆盖待审 | 未开始 |
| 7 | 已安装：scenes/world（旧地形否定） | 已安装：scenes/depth | 已安装：props | 已安装：actors、enemies | 已安装：bosses/stage-7 | 已安装：环境渲染器；覆盖待审 | 未开始 |
| 8 | 已安装：scenes/world（旧地形否定） | 已安装：scenes/depth | 已安装：props | 已安装：actors、enemies | 已安装：bosses/stage-8 | 已安装：环境渲染器；覆盖待审 | 未开始 |

路径均相对 public/hdpack。正式逐关场景清单：
- 第1关：stage-1-entry, stage-1-ascent-a, stage-1-upper-continuous, stage-1-tower-storey-v5, stage-1-tower-supports-v5
- 第2关：stage-2-entry, stage-2-transition, stage-2-olive-lower, stage-2-olive-middle, stage-2-bridge, stage-2-gate, stage-2-gate-open, stage-2-upper-arena
- 第3关：stage-3-entry, stage-3-forest-continuation, stage-3-water-west, stage-3-water-east, stage-3-cliff-west, stage-3-cliff-east
- 第4关：stage-4-shaft, stage-4-entry-corridor, stage-4-shaft-lower-middle, stage-4-shaft-middle, stage-4-shaft-upper, stage-4-shaft-exit
- 第5关：stage-5-cliff-entry, stage-5-cliff-middle, stage-5-cliff-upper, stage-5-roof-west, stage-5-roof-east
- 第6关：stage-6-entry, stage-6-lower-continuation, stage-6-blue-continuous, stage-6-full-middle
- 第7关：stage-7-entry-continuous, stage-7-throat-angular, stage-7-lower-continuous, stage-7-entry-continuous-destroyed-spawn, stage-7-throat-angular-destroyed-spawn, stage-7-lower-continuous-destroyed-spawn
- 第8关：stage-8-entry-continuous, stage-8-west-continuous, stage-8-east-continuous

## 当前质量与证据
- 已安装：卧射 players-prone-four-v2，四动作密度≥11.867；verification/production-8/installation.json、preparation.json。
- 否定：第二塔楼 storey-v1 已撤下，图留作证据；verification/production-8/withdrawal.json。
- 已安装：第一塔楼 storey/supports-v5，密度通过但平台几何仍有8px历史问题，不能称美术通过。
- 否定：旧41区扭曲地形；deck-v5 有重影和接缝，未安装。
- 候选：T1将对全部正式清单做art-gate审计；目前不宣称其余素材全通过。
- 已安装：原音乐音效；高清音乐未开始（延期）。
- 候选：正常八关技术证据 verification/production-7/campaign.json 早于卧射；制作8旧回归含撤下塔楼，不能代表当前资源。

## 任务卡
- 已安装：第0步补齐提交 21ecb2b，卧射保留、第二塔楼未接入。
- 已安装：T0 文档整理。
- 未开始：T1 hd-kit、T2 地形原型、T3 第一关收尾、第2~8关。
