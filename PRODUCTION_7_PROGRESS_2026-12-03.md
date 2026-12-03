# 制作7实际进展

日期：2026-12-03

已接管同一工程，未使用Git、worktree或子代理。音乐延期，其余继续；当前仍没有通过整体美术终验的新最终包或最新完整实录。玩法、碰撞、地图、相机、敌人、武器和计时未修改。

## 最新正常单人、双人完整流程检查

`node scripts/check-production-seven-campaign.mjs <Playwright模块路径>`已执行，正式已安装资源检查PASS。报告：`output/production-7/campaign/verification.json`；全部src、hdpack和ROM的前后SHA256快照为同目录sources-before/after.json，两者一致。包含制作6最后安装的Boss2/3/4/5/8、第6关房间和第8关房间资源，未路由塔楼候选。

| 项目 | 单人 | 双人 |
| --- | --- | --- |
| 原始开机输入推进帧 | 91844 | 91122 |
| 原始八关进入/清关 | 8/8 | 8/8 |
| 结局帧 | 3044 | 3052 |
| 每60帧渲染抽样 | 1530 | 1518 |
| 每900帧重复渲染/只读检查 | 102次通过 | 101次通过 |
| 浏览器pageerror | 0 | 0 |

没有RAM选关、99命辅助或存档注入。此证据是全部模拟帧推进、256x240渲染抽样和重复渲染/只读检查，不是逐帧美术验收、高密屏验收或视频。历史旧报告保留。原campaign脚本已修正：稳定性检查失败时整体状态和进程必须失败，不能仅依据八关流程标PASS；增加独立输出目录和URL参数。

## 最新构建99命选关16组合检查

`npm run build`81模块通过。`node scripts/check-production-seven-built-trial.mjs <Playwright模块路径>`真实启动dist本地服务器，用实际UI依次进入单/双人各8关，所有16组合原备用命+当前生命均为99；报告`output/production-7/built-trial/ui-report.json`为PASS，控制台、请求失败和HTTP错误均0。

强化smoke脚本后发现favicon.ico三次404，16组合本身已通过但总体判FAIL；首份有完整详情的失败报告保留为first-failure-missing-favicon.json。更早一次失败只存在工具输出，不能声称保存了其文件报告。index.html已引用现有title-logo-v1.png作为浏览器图标，重建、重跑后通过。此修改不影响正常流程所测渲染器和素材。

这是最新dist检查，不是新的ZIP安装包验证，也不是正常99命无辅助通关；99命选关与上节正常输入严格分开。脚本finally关闭其自己启动的服务。

## 空气恢复身份负例检查

新增`scripts/check-empty-backdrop-identity.mjs`，仅加载未安装候选restoreEmptyBackdrop区，用正常开机输入推进至2721/2722/2723帧。每帧有6941个真实恢复像素；重复渲染稳定，精灵、边框、非backgroundEmpty背景损伤均0，模拟只读。

每帧分别破坏CHR索引、CHR图案、色板槽、色板内容，四类负例各改变0字节，PASS。报告`output/production-7/tower-identity/verification.json`。首次目标2721/2800/3000中后两帧空气区域已离屏，没有正向像素，测试如实失败；保留first-failure-offscreen-targets.json，改用三帧均真实在屏的相邻样本，未将离屏零计数算通过。

第2721帧残片位置约原生(60,25)、(64,87)，相机(2047,336)。对应CHR30、27，原图为非空装饰效果，不是纯背景空像素。旧连续大图在这些位置覆盖成灰色，受backgroundEmpty保护的新空气候选不能清理。不能据此扩大按颜色擦除或取消原身份保护；需要重做连续场景及相邻区域的正确材质/装饰归属。

## 八关逐三角形源密度审计

新增`scripts/lib/scene-density.mjs`与`scripts/audit-scene-local-density.mjs`。复用实际renderer的源点Delaunay三角划分，计算源UV相对于原生目标坐标的雅可比矩阵，以最小奇异值衡量最弱方向源像素密度，覆盖剪切和非均匀变形；不是只计算全图宽高比。含等比、旋转、剪切与退化三角形检查。

正式world清单41条区域审计：`output/production-7/resolution/local-density.json`。全网格保守计算，不扣透明边缘或裁切区，因此结果是保守生产筛查，不能据最小值直接声称全部可见像素同样低密度。例：第一关upper-continuous全图最小约0.940，局部约0.586；第四关shaft-lower-middle全图约3.359，局部约0.590；第五关cliff-entry部分严重剪切三角形最弱约0.112。所有41条均未通过严格全网格1440门槛，后续需按可见材质、裁切和连续区实际画面进一步定位，不能沿用旧平均值PASS。

可用`--require-changed-density=6`强制候选中新增/改动的材质区通过局部门槛，未达标返回非零并保存density-gate.json；恢复背景专用条目不作为材质生产成果。它是独立检查入口，尚未接入全部历史安装器，不能称所有安装路径已被强制拦截。

## 新塔楼美术生产与实战候选

使用内置image_gen生成原创混凝土/红钢架连续美术，源图、原参考、完整提示词及候选清单均在`output/production-7/tower/`，未加入正式world清单。

| 候选 | PNG真实尺寸 | 整图平均最低密度 | 全网格局部最低 | 状态 |
| --- | --- | --- | --- | --- |
| tower-full-v2.png | 1161x1354 | 6.045 | 1.715 | 候选未安装 |
| tower-upper-v3.png | 1340x1174 | 6.979 | 1.440 | 候选未安装 |
| tower-upper-v4-rejected.png | 1341x1173 | 未登记配准 | 未审计 | 明显亮色边缘污染，否定未安装 |

局部低值尤其集中在屋顶透明边缘与配准剪切区，不能用平均密度消项。完整与上段两图请求尺寸分别1536x1792、1600x1400，工具实际输出如表；没有插值放大冒充。

`prepare-production-seven-tower.mjs`生成合成候选。真实正常开机输入2721/2800/3000帧三点已运行，稳定、只读、精灵/边框和wrongProp负例PASS，前两点53760、最后42240像素。报告`output/production-7/tower/gameplay/verification.json`；逐层截图与原图均保留。1440局部门槛如实FAIL并保留density-gate.json。

已人工查看2721截图：清晰度提高，但注册后钢柱仍弯曲，左侧旧地面明显模糊、接缝仍在，灰碎片未完全解决。不能安装为完成版本，也不能把三点技术PASS算整关终验。下一步要以足够留白和原几何比例生产连贯上层/支撑/地面，配准时增加结构约束，解决邻段材质密度，继续第1/7/8关及其他各关整体重制。

## 仍开放的完整交付工作

后续继续实施：第一关tower-storey-v5与tower-supports-v5已正式安装，PNG真实1729x910及1774x887，配准后局部最小约6.188及12.319，严格1440门槛通过。新密度与单/双人各三帧身份隔离检查、正常开机四点实战截图均通过。已查看2600/2721/2800/3000，2721的旧灰残片消失、钢柱笔直；相邻旧地面仍模糊，整关视觉不合格。安装记录与原清单备份位于output/production-7/continuous/installation.json及manifest-before-install.json。

安装后又独立完成正常单人91844帧、双人91122帧八关及结局，1530/1518渲染抽样、102/101稳定/只读检查通过，src/hdpack/ROM前后哈希一致；最新报告为output/production-7/campaign-tower-v5/verification.json。此前campaign目录仍保留为安装前证据。此项不是完整视频或逐帧美术终验。

新deck-v5及west-transition-v5均实际生成并达到保守局部门槛，地面2172x724、坡道1049x1499；但跨段截图出现重影和矩形新旧边界，仍是未安装候选，不随上层/钢架安装。提示词与实际候选在output/production-7/continuous/。第二座塔楼原结构与第一座不同，参考筛查约94.8%相似不能授权直接复用，未复制新上层/钢架至第二座。

逐动作alpha有效裁切审计已执行，见output/production-7/resolution/actor-density.json：379个声明绑定、32图源，没有空白帧；1P/2P各61动作中各2个卧射姿态不足1440；67个enemy声明均达到源裁切密度6；shared有3项、native有7项不足6，其中shared两激光有运行时解析覆盖，图集测量不能代表其实际显示密度。此项不是全部动作视觉验收。新卧射四格图1254x1254已生成，output/production-7/prone/prone-four-v2.png，尚未安装或实战验收。原始输入已找到六个对应code22/23出现帧，见observed-frames.json。

用户追加真正宽屏战斗问题：已完成原窗口边界源码定位和单/双人各12000帧原始输入观测，新增独立世界坐标/覆盖域/扫掠碰撞基础及16:9/16:10测试，尚未接入原游戏敌人/Boss/子弹模拟，不能称已解决。实施边界及后续见WIDESCREEN_COMBAT_2026-12-03.md。

用户已授权提交Contra2HD仓库。Git main的9db20059a26218d2b1180ee4f7b94cc2c780a0b8已真实推送，479个唯一LFS对象约957MB已上传，远端main SHA一致，下载正式塔楼PNG的SHA256一致，remote-verification.json为PASS。1168个提交中的源码/正式素材与塔楼安装后回归快照hash一致；本地LFS fsck通过。output大部分历史文件、ROM、依赖、构建目录和凭据均排除。Git是开发进度存档，不是最终美术交付版。

用户随后要求交接并新开“魂斗罗2 HD｜八关完整版制作8”；最新接管入口HANDOFF_PRODUCTION_8.md，制作7在交接启动后停止修改。该交接明确了候选卧射断点、真正宽屏未接入、旧16组合报告版本与最新正常通关证据范围。

八关连续区高清密度与视觉统一、人物/敌人全动作与旧Boss部件、全弹种和环境动态、完整出入场/破坏/跨段视觉终验、手机非交互侧扩展、最新完整实录、最终可用包及真实包启动验证仍未完成。此次没有创建或更名旧ZIP作为最终版。

高清音乐延期，现有音乐音效保留；历史参考https://www.youtube.com/watch?v=uSXcfiArtIA 。恢复时继续核对原创或授权音轨、循环与原音效混音、暂停/事件切换和双人/全结局验收；不阻塞其余工作。
