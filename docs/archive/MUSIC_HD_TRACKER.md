# 音乐高清化持续追踪

2026-11-29：用户要求新聊天“魂斗罗2 HD｜八关完整版制作5”接管，完整入口HANDOFF_PRODUCTION_5.md。音乐参考 https://www.youtube.com/watch?v=uSXcfiArtIA 继续持续必做；仍未下载/试听/截取/接入，原事件与900帧副输出只读实验不等于音乐完成。下一步仍为取得可听来源、曲段/循环点、保留原音效的正式输出所有权与混音、实际暂停/切关/双人和八关结局验收。制作5及其后每次交接必须保留到实际完成。

日期：2026-11-28
状态：未完成；已采集原版单双人全流程音乐事件，参考视频获取被人机验证拦截，尚未下载、试听、截取或接入高清配乐。

## 制作4实际推进（2026-11-28）

- 新增scripts/capture-native-music-events.mjs，独立从开机重放solo91844帧与coop91122帧。只读原SOUND_CODE($010a..$010f)、SOUND_FLAGS($0116..$011b)、PAUSE_STATE_01($016c)，两模式各45次序列化只读核对通过。
- output/music-hd/native-events-solo.json记录83次音乐/流程状态变化；coop记录82次。两者均观察到14个BGM曲号：28..34及36。35 Game Over未在本通关输入中触发；标题/AREA是否静默、死亡/Continue/真实START仍须专项验证，不能冒称完整事件验收。
- 源码bank-c.asm明确：28第1关、2b第2关、2a第3关、29第4关、2c第5关、2d第6关、2e第7关、2f第8关。29与2e指向同一组曲谱，曲号仍须分别追踪。Boss30/31/32由实际原事件决定，不按关号硬猜。33过关、34最终过关、35Game Over、36结局。
- 六个逻辑槽不等于六个独立硬件声道：0/4共用pulse1，3/5共用noise，3还使用DMC。slot4会抢占slot0；SOUND_FLAGS bit0区分命令类型。混合APU直接mute不可用。下一步须在原寄存器写入时识别实际所有者，或用独立输出混音器读取原通道采样；不得改变原APU寄存器/计时、CPU与ROM。
- 已用py -3.11安装yt-dlp并尝试公开视频信息提取；YouTube返回“Sign in to confirm you’re not a bot”。没有读取浏览器cookies、下载媒体或声称已试听。web读取同样限流。参考仍是https://www.youtube.com/watch?v=uSXcfiArtIA ，AC版本不可自动映射NES八关。
- 后续：取得可播放来源并试听/标注片段与循环点；完成保留原音效的输出分离、真实暂停/恢复与切换；再接入曲目并验收。当前事件采集通过不等于高清音乐完成。
- 输出分离实验已实际推进：scripts/probe-native-sfx-output.mjs在JSNES onAudioSample回调读取原积分通道值，按原六槽所有者计算独立副输出，不改原APU/CPU/ROM。独立900帧baseline与实验的原混合音频逐采样哈希一致、CPU/PPU序列化一致，sfx-output-parity.json为PASS。对照WAV已保存original-output-probe.wav与sfx-output-probe.wav。实验尚未试听、未生产接入；noise回调丢失低4位积分精度、所有权跨采样边界/滤波尾音仍待解决，不能称音效分离已验收。

## 用户要求与持续交接规则

用户提供音乐参考并要求研究能否截取。**从制作4开始，每次后续交接文档必须保留本音乐事项、链接、当前进度与下一步，直到音乐高清化完成并实际验收。不能在场景交接中遗漏，也不能仅完成下载就标记完成。**

- 用户原链接：https://www.youtube.com/watch?v=uSXcfiArtIA&list=RDuSXcfiArtIA&start_radio=1
- 单视频：https://www.youtube.com/watch?v=uSXcfiArtIA
- 官方公开oEmbed元数据于2026-11-28读取成功：标题“[BGM] [AC] スーパー魂斗羅 エイリアンの逆襲 [Super Contra]”；上传者user6681；频道https://www.youtube.com/@user6681。
- 页面web读取被限流，搜索ID无结果；随后通过YouTube公开oEmbed确认以上元数据。没有试听，不编造时长、曲目列表、音质、循环点或授权信息。
- 标题标注AC，属于街机版参考，不能直接假定等同NES八关逐关配乐。

## 下一步实际工作

1. 获取可用的音频来源/公开元数据并试听，确认内容、曲目边界、是否夹杂音效/口播、音质与完整性；研究用户要求的截取方式，保存原始来源、准确片段范围与处理记录。
2. 对照原版NES音乐事件与八关、Boss、标题、AREA、死亡、Continue、过关及结局，建立明确映射。不能只将整段视频从头循环。
3. 制作可循环的高清音轨，检查首尾相位/节拍、淡入淡出、响度、爆音和长时间循环；不把普通转码称为高清化。
4. 原版ROM模拟继续不变，音乐切换由原事件只读驱动；保留枪声、爆炸、受击等音效。当前NesCore.ts把JSNES onAudioSample的已混合双声道送入ring buffer；直接mute全APU会连音效消失，禁止这样冒充完成。需研究原sound driver音乐/SFX来源和无模拟改写的混音方案。
5. 实测暂停/恢复、切关、死亡复活、双人、音量/静音、原版/高清切换、重开、完整结局与循环无缝，完成后才标记音乐高清化完成。

## 当前项目状态

输出实验最新修订已补足noise积分精度：在原sample函数前只读保存精确积分并立即调用原函数，900帧独立baseline再次确认原音频逐采样与CPU/PPU状态一致。先前“低4位丢失”是首轮实验限制，已由此只读tap解决；所有者跨采样边界、听感与生产接入仍未完成。

生产入口src/emu/NesCore.ts使用44100采样AudioContext、ScriptProcessorNode和8192双声道缓冲，没有已接入的高清BGM系统。src/game/SoundFx.ts属于其他旧实现，不能因它存在就称生产音效已高清化。本事项与完整八关场景/动作重制并行列为最终交付必需工作。

