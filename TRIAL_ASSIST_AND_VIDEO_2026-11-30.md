# 99命、八关选关与通关实录

用户本次明确要求99命和所有关卡自由试玩，另要求全部八关通关实录视频。

## 99命与八关自由选择

包：output/releases/SuperC-HD-99Lives-AllStages-2026-11-30.zip，解压双击START-GAME.cmd。顶部八关下拉框，首次选择后点单人/双人；游戏中“进入所选关”重新开局，保留单/双人模式。当前活动玩家各99命，死亡正常扣命，不是无敌或锁命。数字命数显示在底栏。

TrialAssist仅在原菜单完成初始化、game routine3启动关卡前设置$50为所选原关号。原关卡初始化完整执行；进入可玩态后设置$53/$54备用命98，加当前命共99。没有修改ROM、读取快照或自制关卡。用户这次授权优先于历史不允许RAM辅助限制。该辅助不用于原正常完整通关证据。

test-trial-assist.mjs原菜单启动16组合PASS；smoke-trial-assist.mjs对包内build真实界面选关16组合PASS，逐一检查原关号/人数/99命，脚本错误0。证据output/trial-assist，含2P第8关实战截图。构建74模块PASS。新版包保留原正常通关报告作为基线，另附辅助独立报告。

## 八关连续实录

record-eight-stage-video.mjs从开机连续回放solo-eight-stages-fullcredits.fm2，完整91844模拟帧，无辅助选关/生命改写/存档续播。实际高清渲染每2原模拟帧采一幅，30fps，768×720，第一关至第八关及完整结局，保持全部流程，不剪掉失败或未完成美术。

视频时长1530.733秒（25分30.7秒），45922画面帧。音频直接从原JSNES混合APU回调记录，含原配乐和音效。JSNES默认音频采样率48000；初次封装错误按44100解释，未交付，报告recording-report-before-audio-finalization.json保留。finalize-eight-stage-video.mjs按正确48000重新封装，并用保音高的小幅时长校准同步视频；交付文件名SuperC-HD-eight-stages-full-run-final.mp4。章节对应八关和ENDING，报告output/videos/recording-report.json。

这是真实原输入回放录制，不是人工现场操作声明；视频仍显示当前未完成的场景、动作、透明度和接缝。高清音乐仍未接入，参考 https://www.youtube.com/watch?v=uSXcfiArtIA 持续必做，后续需可听来源、段落循环、保留音效混音、暂停/切关/双人/结局验收，见MUSIC_HD_TRACKER.md。

最终MP4为343110442字节（约327MiB），完整音视频解码无错误，ffprobe核实H264768×720/30fps/45922帧、AAC48000Hz双声道及9章节。已看第8关与结局实际视频抽帧。60..70秒音频非静音，mean -21.9dB、max -7.1dB；未声称人工完整试听。99命ZIP为883971976字节，CRC PASS，SHA256：845cbcd245e73dba02d7b20bd1f5a5f8ae5c73a58d029fe0fbc71cab6e2183e6。
