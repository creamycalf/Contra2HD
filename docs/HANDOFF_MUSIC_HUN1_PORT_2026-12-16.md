# 魂2 · V2 全曲交接 · 2026-12-16

2026-12-17 已集成到八关高清版 M。项目根目录的 启动游戏.cmd 和 启动游戏-重制音乐V2.cmd 均加载 dist。便携包解压后运行 START-GAME.cmd。默认使用重制音乐，点击工具栏音乐按钮可切换至原版，两种模式都保留原版音效。下文首版及 V2 试听章节为历史记录。

- [完整原声带](../output/port/SuperC-Guitar-V2/index.html) 与 [含许可证的 ZIP](../output/port/SuperC-Guitar-V2.zip)
- [单人连续八关视频，含换曲章节](../output/port/SuperC-Guitar-V2-20261216.mp4)
- [设计、编号表和驱动首遍位置](DESIGN_MUSIC_HUN1_PORT_2026-12-16.md) · [成品样本位置和每曲测量](../public/hdpack/music/album-v2/manifest.json)
- [单人流程](../output/port/verify-v2-solo/report.json) · [双人第1关](../output/port/verify-v2-coop/report.json) · [切歌波形](../output/port/verify-v2-solo/waveform.json) · [暂停、死亡与设置](../output/port/ui-v2.json)

## 成品文件与循环

帧号从零开始，结束位置不包含在循环内。28 至 36 共 15 个编号，14 份 OGG，44.1 kHz 双声道。

|用途|编号|文件|起点帧|结束帧|
|---|---|---|---:|---:|
|1|28|28.ogg|132|3396|
|2|2B|2b.ogg|2022|3966|
|3|2A|2a.ogg|0|2688|
|4、7|29、2E|29.ogg|0|2800|
|5|2C|2c.ogg|1890|3696|
|6|2D|2d.ogg|2016|4032|
|8|2F|2f.ogg|2240|4480|
|Boss GREAT|30|30.ogg|1944|3096|
|Boss Ruined Base|31|31.ogg|81|1233|
|Boss Creature|32|32.ogg|1503|2963|
|过关|33|33.ogg|单次|232|
|最终过关|34|34.ogg|单次|335|
|Game Over|35|35.ogg|单次|203|
|结尾|36|36.ogg|单次|2881|

标题未观察到独立配乐。普通死亡用 25 音效。曲目、许可证及哈希均在 public/hdpack/music/album-v2。播放器在 src/emu/AlbumMusic.ts，NesCore.ts 接收原版混音与帧时间，src/main.ts 和 index.html 提供切换。旧版 RockMix 已退出播放和录制流程，旧网址参数不再生效。便携包只包含 album-v2 及其清单、授权文件。录制脚本通过 onMixedFrame 读取合成后的立体声。

## 验证

2026-12-17 已通过[高清版冷启动八关回放](../output/port/verify-v2-cold-integrated-M/report.json)和[便携包音乐切换及暂停测试](../output/port/ui-integrated-M.json)。测试包含旧网址参数，确认没有请求旧音库。

- 单人从开机按原有 solo-eight-stages-fullcredits.fm2 连续输入，91844 帧，八次过关、3044 帧结尾，7 次死亡，26 次实际回环。无读档或 RAM 辅助。第3关按 2A → 32 → 31 切歌，第6关按 2D → 32 → 停曲 → 30 切歌。第8关 86010 帧进入 30，88113 停曲，88324 最终过关，88802 进入结尾，91683 停曲。各关 Boss 停曲至过关间保留驱动空档。
- 27 次非空曲目切入均有已解码音频。逐次取初始化下一帧起一秒混合 PCM 与对应原音轨重采样对照，最低相关系数 0.7675。26 次回环也逐一与目标循环点波形比对，最小相关系数 0.7384，见[回环核对](../output/port/verify-v2-solo/loop-waveform.json)。混音峰值 0.763，无削波。视频为原版画面放大到 768×720、30 fps，AAC 48 kHz，与视频同长 1530.733 秒，28 个章节。未录制高清美术或主界面另加的环境雷声。
- 双人用 coop 手柄记录从开机至第2关，6720 帧，第1关循环、Boss、停曲、过关及第2关进入均记录。未验证双人其余关。
- 录像为预解码全曲的回放。录像后补了切关释放上一关缓冲及清单迟到时的预取。最终构建另测了首页启动、设置切换，播放器另测了原生暂停、三次死亡和 Game Over，以及 15 个编号的结束边界。首次加速按需测试中，等到过关才加载会导致第2至5关首帧尚未解码。改成进关时提前加载下一关，保留共享短曲，进入新关后释放旧关。最终从零缓存重新连续跑完 91844 帧，27 次起曲的切入帧均已解码，所有换曲、死亡、回环、过关和结尾记录均与预解码录像一致。见[按需加载验证](../output/port/verify-v2-cold-ahead/report.json)。单独死亡测试的三次 25 均保留 28 曲，1838 帧触发 35。浏览器离线试听页逐项播放通过。
- 文件逐一解码，无非有限值，真峰介于 −1.83 与 −1.51 dBTP，回环相邻样本最大差 0.00501 以内。按原版时值分段核对声部指针、鼓触发及音高事件。32 存在跳帧，部分曲有变拍，检查以驱动帧为准。未做全曲逐小节人耳审听，未对所有原声音效做逐样本独听。高音吉他和鼓采样映射仍需主观试听。

## 制作命令

在 superc-hd 运行。环境与初始导出见下文。使用现有 stage1.py，旧 adapt.py 仅导出到 legacy-adapter 供对照。已有第1关 V2 与 checked.json 时可直接从 batch.py 开始。初次制作请先按下文生成第一版、checked.json、manifest.json 和第1关 V2。

~~~powershell
$p="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe"
$pw="C:/Users/lxx/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs"
& $p tools/port/batch.py
& $p tools/port/pack.py
& $p tools/port/listen_album.py
node tools/port/test_album.mjs $pw
npm run build -- --outDir output/music-v2-20261216 --emptyOutDir false
node scripts/serve-build.mjs --music-v2 --port=5199
~~~

服务启动后另开终端并沿用上面的变量，运行 node tools/port/ui.mjs $pw。按需验证命令为 node tools/port/run.mjs $pw cold -ahead，需先有预解码录像的 report.json 作基准。录像工具为 node tools/port/run.mjs $pw solo 和同命令的 coop 模式，最后依次运行 Python 脚本 tools/port/verify_video.py 和 tools/port/check_loops.py。重录前在脚本中指定新的版本目录及文件名，编码器禁止覆盖已有视频。输出目录为 output/port/verify-v2-solo、verify-v2-coop 和 output/port。原声带打包由 listen_album.py 完成，包含离线页、OGG、清单及许可证。

---

# 魂2第1关音乐试听交接 · 2026-12-16

第 3 步试听存档。曲目表及各首起止帧见 [设计文档](DESIGN_MUSIC_HUN1_PORT_2026-12-16.md)。本节记录首版，当前交付见文首。

## 试听与测量

打开 [试听页](../output/port/listen.html)，按 A、B、C 同位置换曲。A 为独立 JSNES 音源驱动直出，无雷声或游戏音效。B、C 从 OGG 解码后按各自循环点补足一分钟。三段仅施加常量增益，44.1 kHz 双声道 PCM16，各 2646000 帧。Chrome 实测从 53 秒播放并依次切换 A、C、B，三段时长均为 60 秒，进度连续。

|完整音轨|LUFS-I|真峰 dBTP|样本峰 dBFS|低频 %|中频 %|高频 %|试听 LUFS-I|
|---|---:|---:|---:|---:|---:|---:|---:|
|魂2 原版|−21.82|−7.48|−7.49|78.85|19.07|2.08|−18.00|
|魂2 重制|−15.00|−1.68|−1.69|82.63|16.06|1.31|−18.00|
|魂1 重制|−14.30|−1.72|−1.74|80.12|19.23|0.65|−18.00|

FFmpeg loudnorm 测输入积分响度与真峰。Welch 每窗 8192 点，两声道功率合计，按 20–250、250–4000、4000–20000 Hz 分带归一。新版比魂1低 0.70 LU，低频多 2.51、中频少 3.17、高频多 0.66 个百分点。保持原分轨目标与母带处理，听感待确认。

成品 2496060 样本帧，循环回 97020，解码无非有限值，接缝最大相邻样本差 0.00261，魂1 为 0.00290。未做人耳无爆音验收。沿用主音及和声 −1.8 dB、左右节奏 −3 dB、贝斯 0 dB、鼓 +1.3 再 +1.2 dB、回卷尾音 −0.5 dB 和 8 ms 防爆音斜坡。

## 文件与复现

在 superc-hd 运行。依赖 Node、已安装的 jsnes、系统 FFmpeg、Python 3.12，魂1目录按 setup.py 相对路径只读使用。setup 首次按魂1清单取回并校验箱头和箱体。adapt.py 已生成移植后的三个 Python 文件，仅重新移植上游时才需运行。游戏未接入，试听无需 npm run build。

~~~powershell
$p="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe"
& $p -m pip install --target output/port/python scipy==1.18.1 numba==0.68.1 tinysoundfont==0.3.7 imageio-ffmpeg==0.8.2
& $p tools/port/setup.py
node tools/port/trace.mjs
& $p tools/port/score.py
& $p tools/port/stage1.py
& $p tools/port/compare.py
& $p tools/port/check.py
node tools/port/test.mjs C:/Users/lxx/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs
~~~

output/port 下有 stage1.ogg、manifest.json、三段 WAV、listen.html、report.json、drums.json、bars.json、boot.json、codes.json、checked.json、score-28 至 score-36，以及以十进制编号命名的逐帧记录。许可证含 Emilyguitar 和 BigRustyDrums CC0、GeneralUser GS、Chameleon GPL 与箱体来源，amp-provenance.json 记录模型和 IR 哈希。音频只留本地。

11 首循环曲稳定两遍逐帧比较全部一致。首遍与回环有差异的编号为 28、2B、2C、2D、2F、32，其中 2F 脉冲 1 有 242 帧差异。第1关试听使用首遍，保留一轮长度，未另做第二遍尾音变体。本阶段其余曲目没有渲染，未做全曲人工逐小节校听、游戏切歌、八关连打、双人或录像。

## 电吉他主旋律 V2 · 2026-12-16

[四曲试听](../output/port/guitar-v2/listen.html) 默认 B 新版，A 魂2原版，C 上一版，D 魂1。仅调整第1关。两路旋律吉他向中央收拢。相对首版，常规段第一路 +1.5 dB、第二路 +11 dB，34.2–47 秒第一路 +4.5 dB、第二路 +4 dB，切换前四帧渐变。鼓 −2 dB、贝斯 −1.5 dB，节奏吉他分轨目标不变。沿用魂1母带，尾音跟随各轨增益。
成品 −14.55 LUFS、−1.67 dBTP，低中高频 77.33%、21.60%、1.07%。60 秒试听 −18.00 LUFS，回环样本差 0.00500。后续全曲采用这一方向。
复现时沿用前述环境和首版输出，运行 stage1.py --guitar-v2，再运行 guitar_v2.py，复制 tools/port/guitar-v2.html 到 output/port/guitar-v2/listen.html。使用现有 stage1.py，旧 adapt.py 仅生成首版代码。

