# 待看效果
日期：2026-12-03
- 候选：制作8历史八关同帧评审，output/production-8/scene-review。重点脚底接触、连接、光照；原始图与1536×1440图对照。
- 否定：第二塔楼 storey-v1，verification/production-8/withdrawal.json；不重新安装。

## T2 第1关材质
- 候选：output/art-gate/stage-1-materials-round-1/comparison.png 和 output/art-gate/stage-1-materials-round-2/comparison.png；看混凝土细节、红钢颜色和边沿带质感，图中已标检查结果。
- 候选：通过组为第二轮concrete-weathered、edge-band与两种钢材；原图在assets/candidates/stage-1-materials，未接入游戏。
- 否定：第二轮concrete-fine纵向接缝RMS13.149超12；不选用。所有候选无滤镜或插值增密度。
- 候选：运行时地面开关对照在output/terrain-runtime-review-final，solo/coop各2600、2721、2800、3000的-on/-off.png；录屏为各自3000-3180.webm。保持默认关闭。
- 否定：重点看solo-2600-on.png左下至右上的旧斜坡宽条，仍有重影；塔楼未改。原型的坡线已按ROM跨单元轮廓修正，尚未通过整关美术与脚底终验。

## T3 尖刺闪光
- 候选：内置image_gen一轮四张，完整提示词及来源为assets/candidates/stage-1-flash/provenance.json；原图保存public/hdpack/candidates/flash/flash-1..4.png。
- 候选：flash-2通过，密度26.125；对比图output/art-gate/stage-1-flash/comparison.png。其余三张中心锚点偏差超1，否定，不接入。
- 候选：?effects=v2开启flash-2，默认关闭。实战对照output/stage-1-flash-review/solo-754..757-on/off.png、coop-1095..1098-on/off.png。看中心、尖刺边缘和亮度；效果尺寸及计时沿用原版。

## T3 环境
- 候选：output/stage-1-environment的14组*-hd/native/depth/ownership.png。重点看坡面重影、天空重复、塔楼平台和角色接触；洋红色代表旧场景碰撞外覆盖，不是可删除区域。
- 否定：旧远景实际显示密度不足6，verification/hd-kit/depth-runtime-density.json列出实际值及同纵横比最低原图尺寸。
- 候选：隔离背景亮度及保留原生像素保护见stage-1-environment.json；色调与整关锚点仍待审。

## 第2关
- 候选：output/art-gate/stage-2-materials/comparison.png；四种材质通过，原图在assets/candidates/stage-2-materials；完整提示词provenance.json。
- 候选：output/stage-2-environment的solo/coop-*-hd.png与*-depthOff.png；当前路线横向相机累计为0，图片相同。看俯视设施风格、背景暗部及坦克/炮塔接触；不添加地平线。
- 候选：独立渲染横向偏移诊断verification/hd-kit/stage-2-depth-lock.json，开关默认关闭。

## 第2关角色与效果
- 否定：output/art-gate/stage-2-effects/comparison.png与stage-2-effects-round-2/comparison.png。看两端杆和火花位置：两轮电极均锚点失败；激光中心检查通过但形状比例失败，不接入。
- 候选：完整提示词与原图assets/candidates/stage-2-effects/provenance.json及round-2/provenance.json；内置image_gen两轮，正式素材保留。

## 第3关
- 候选：output/stage-3-environment的14组同帧原图/高清/背景，及output/stage-3-dynamics/wind/wind-active.png、water/water-active.png。看树林地面接触、水岸、角色遮挡；动态暂停/恢复证据verification/hd-kit/stage-3-dynamics.json。
- 候选：output/art-gate/stage-3-materials/comparison.png及stage-3-materials-round-2/comparison.png；选首轮water、第二轮soil/rock/moss，密度9.797。
- 否定：第二轮edge接缝失败，其他首轮失败原因见六项检查；提示词与来源assets/candidates/stage-3-materials/provenance.json和round-2/provenance.json，内置image_gen，原图仅本地。

## 第4关
- 候选：output/stage-4-environment/solo-review.png和coop-review.png，32组沿途截图；重点看电梯落脚、竖井接缝、旋转炮遮挡、暗部亮度。
- 候选：output/stage-4-industrial/active.png及pauseFirst.png；当前电弧/蒸汽保护、暂停结果见verification/hd-kit/stage-4-industrial.json。
- 候选：output/art-gate/stage-4-materials/comparison.png，3项复用材质通过，无新增生图。8种原生对象和旧远景密度问题仍未解决。

## 第5关
- 候选：output/stage-5-environment/solo-review.png与coop-review.png，共29组相机区段截图；重点看悬崖台阶、落脚、伸缩机关、屋顶连接与Boss前。
- 候选：output/art-gate/stage-5-materials/comparison.png，复用岩石/苔藓/灰钢/红钢，无新增生图。角色/装饰实测清单verification/hd-kit/stage-5-*。

## 第6关
- 候选：output/stage-6-environment/solo-review.png及coop-review.png，共23组俯视图；看嘴坑锚点、骨面接触与巢穴暗部，无横向视差/地平线。
- 候选：output/art-gate/stage-6-materials/comparison.png及stage-6-materials-round-2/comparison.png；选shell/bone/green与brick-red/muted-coral/desaturated-rose。
- 否定：首轮tissue过暗，第二轮warm-ochre-red接缝超限，不再生成。完整提示词与来源assets/candidates/stage-6-materials两份provenance.json，内置image_gen，原图仅本地。

## 第4关原图补证
- 候选：output/stage-4-unbound/code-100-frame-39585.png等8张原图；精确匹配首次未绑定帧。旧支持图案差异与实际签名verification/hd-kit/stage-4-unbound-patterns.json，不按代码强绑。

## 第7关
- 候选：output/stage-7-environment/solo-review.png和coop-review.png，共26组；看下降段轮廓、巢穴暗部、破坏后空洞和怪物接触。
- 候选：4种复用材质output/art-gate/stage-7-materials/comparison.png；当前脉动暂停证据verification/hd-kit/stage-7-pause.json。
- 否定：output/art-gate/stage-7-manooki/comparison.png及stage-7-manooki-round-2/comparison.png，两轮轮廓带失败，不接入。完整提示词与来源assets/candidates/stage-7-manooki两份provenance.json，内置image_gen，原图仅本地。

## 第8关
- 候选：output/stage-8-environment-resume/solo-review.png与coop-review.png，共32组；终点原生结局180帧、完成标记和独立核心一致。原环境目录缺最终报告，不用其替代重跑证据。
- 否定：solo-81600-hd.png仍可见旧整图平台/骨架明显低清；当前整体美术未终验。
- 候选：output/art-gate/stage-8-materials/comparison.png，4种紫色材质首轮全通过；完整提示词/来源assets/candidates/stage-8-materials/provenance.json，内置image_gen，图片仅本地。

## 第4关原图结论纠正
- 否定：前述“8种可见未绑定”判定；帧末图案银行与渲染时不同。实际--emitted原始单双人可见原图缺项均0，verification/hd-kit/stage-4-runtime-art-emitted.json。
- 候选：原图素材无需新增替身；旧图与报告仅作帧末IRQ诊断。

## 实际绑定方法修正
- 候选：verification/hd-kit/emitted-art-summary.json汇总逐关实际选择，原始单双人可见未绑定均0，整体美术仍未终验。
- 否定：旧第4关“8种可见缺图”结论；IRQ银行切换导致帧末查询误判，实际选择报告优先。其余关卡实际绑定数与旧资格记录一致。
- 候选：已保留所有失败素材及完整提示词；第2关效果、第7关Manooki已达两轮上限，不第三轮。

## T2 独立支撑
- 候选：?supports=v2默认关闭；output/stage-1-supports-review的solo/coop-2600/2721/2800/3000-on/off.png。重点看双X钢梁、脚座、底梁与上层交界。coop2600被遮住无可见变化，其余7组贡献非零。
- 候选：output/art-gate/stage-1-supports-current/comparison.png和stage-1-supports-round-2/comparison.png，第二轮b/c/d通过当前4柱脚标记检查，选d预览；上沿被旧裁切截去6像素，旧上层8px问题仍在。
- 否定：最初非零CHR占用率不能等同实体结构，原初stage-1-supports/report.json仅历史诊断。完整提示词/来源assets/candidates/stage-1-supports/provenance.json及round-2/provenance.json；内置image_gen、原图仅本地。

## T2 支撑最终结论（优先于局部预览）
- 否定：output/art-gate/stage-1-supports-full/comparison.png，第二轮4张完整脚X/交点/底梁锚点均失败。之前的3张pass只覆盖局部柱脚Y，不能据此安装。
- 已安装：预览撤下，supports=v2回退正式图；output/stage-1-supports-withdrawn的8组on/off图相同，贡献0，报告verification/hd-kit/stage-1-supports-withdrawn.json。
- 候选：原两轮图、提示词和历史实战预览仍保留本地；不第三轮，不覆盖正式v5。

## 2026-12-04 第1关塔楼局部校正
候选：?hd=v2&alignment=v2；terrain不启用。对比楼底和支撑顶接合，红梁局部弯折需看。
当前已安装：../output/stage-1-alignment-review/solo-2721-off.png
处理后：../output/stage-1-alignment-review/solo-2721-on.png
其余单双人2600/2721/2800/3000同目录；坡道仍待校正。

## 2026-12-04 第2关程序电极与激光
候选：?hd=v2&plasma=v2；查看原框内电极分簇、暖色激光。
当前已安装：../output/stage-2-plasma-review/solo-18900-off.png
处理后：../output/stage-2-plasma-review/solo-18900-on.png
激光：../output/stage-2-plasma-review/coop-26189-{off,on}.png；全姿态同目录。

## 第1关坡道局部候选
当前已安装：../output/stage-1-alignment-review/solo-2600-off.png
处理后：../output/stage-1-alignment-review/solo-2600-on.png
热图：../output/stage-1-contact-review/solo-2600-heatmap.png
候选：保留精绘，坡顶局部弯曲仍在修正；18组保护/只读/稳定检查通过。

## 第1关局部重绘候选
当前已安装：../output/stage-1-slope-review/solo-2600-off.png
处理后：../output/stage-1-slope-review/solo-2600-on.png
开关?hd=v2&alignment=v2&slope=v2；观察坡沿贴脚、细节过渡和建筑保护边界，仍为候选。
第二轮1254×1254，实测密度7.421、350列坡沿误差≤0.109；18组技术检查通过。完整提示词assets/candidates/stage-1-slope-local/provenance-round-2.json，内置imagegen编辑。
