# 《23号机，禁止下机》网络音效素材

已于 2026-12-07 访问原始素材页、下载原始文件，保存来源页面与 SHA-256。选用的 9 个 WAV 及试听 MP3 全部通过 FFmpeg 完整解码检查。更新版将实录音效与用户编号 1—6 的实景图同步，成片位于 `output-images/seat23-rules-3min-2k-images.mp4`。

## 已选素材与来源

| 用途 | 作者 / 来源页 | 选用文件 | 授权 |
| --- | --- | --- | --- |
| 网吧电脑风扇底噪 | dklon — [Broken Fan Loop](https://opengameart.org/content/broken-fan-loop) | `fan.wav` | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 人物正常打字、24 号空座打字 | unicaegames — [Keyboard Soundpack #1](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) | `typing.wav`、`key.wav` | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| 门外奔跑脚步与鼠标 | OwlishMedia — [Sound Effects Pack](https://opengameart.org/content/sound-effects-pack) | `running-1.wav`、`running-2.wav`、`footstep.wav`、`mouse.wav` | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| 三次敲门 | bart — [25 spooky sound effects](https://opengameart.org/content/25-spooky-sound-effects) | `knocking.wav`、`knock-single.wav` | 选用 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)，按作者说明保留 OpenGameArt 链接 |

### 实际下载地址

- 风扇：[broken_fan.wav](https://opengameart.org/sites/default/files/broken_fan.wav)
- 键盘包：[unicae_games_keyboard_soundpack_1_0.zip](https://opengameart.org/sites/default/files/unicae_games_keyboard_soundpack_1_0.zip)
- 跑步与鼠标所在包：[Owlish Media Sound Effects.zip](https://opengameart.org/sites/default/files/Owlish%20Media%20Sound%20Effects.zip)
- 敲门所在包：[spookysounds.zip](https://opengameart.org/sites/default/files/spookysounds.zip)

额外下载了 [GboxMikeFozzy 的 Footsteps](https://opengameart.org/content/footsteps-0)，CC0，6 个 OGG，保留为备用，不在当前 9 个精选 WAV 或试听中。

## 对应三分钟影片的使用位置

| 时间 | 声音处理 |
| --- | --- |
| 00:00—00:35 | 低音量风扇＋左右不同位置的键盘、零星鼠标声，组成网吧环境；不是现成的整段网吧现场录音。 |
| 00:09—00:35 | 两段实录跑步与单个脚步错开、变速、调整远近和左右位置，叠成街上多人逃跑。不是现成的“惊慌人群”录音，不添加听不清的外语叫喊。 |
| 00:35 | 奔跑和邻座键盘同时切断，仅留极低电器底噪，让安静成为剧情事件。 |
| 01:28.80、01:29.55、01:30.30 | 三次敲门；由 `knock-single.wav` 依次摆放，门的方向偏左，附少量房间反射。 |
| 02:10.2—02:13、02:15.2—02:18 | 空座打字偏右，突出 24 号座与主人公所在位置的关系。 |
| 02:23.9、02:35.6 | 鼠标确认“此座无人”和“正常下机”的动作提示，截取独立点击。 |
| 02:48.1—02:50 | 短暂彻底静音。 |
| 02:50—02:52 | 结尾自动打字，再回到消息提示。 |

QQ 提示音继续使用已有原创双音提示，并非腾讯原版录音。低频悬念层可沿用原创合成音。这次下载的是实录／拟音素材，并未把所有声音都标为网络录音。

更新版在空座打字时压低低频背景，突出右声道键盘；完整 180 秒混音采用 -24 LUFS 目标、-2 dBTP 上限的主音量处理，保留 35 秒骤静与 168.1—170 秒静音。详细测量记录在 `output-images/audio-mastering.txt`、`audio-event-checks.json`。片尾和本文件共同保留音效署名。

## 40 秒试听内容

文件：`output/web-sfx-preview.mp3`（立体声）。这是一段声音方向试听，不是三分钟影片的完整混音。

- 00—06 秒：风扇和左右键盘。
- 06—17 秒：多轨奔跑逐步进入。
- 17—19 秒：突然静音。
- 19、19.75、20.5 秒：三次敲门。
- 25—31 秒：右边空座的键盘。
- 34—40 秒：近处鼠标。

## 可直接用于发布简介的署名

> Sound effects: “Broken Fan Loop” by dklon and “25 spooky sound effects” by bart, via OpenGameArt.org (https://opengameart.org), licensed under CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/). Edited: excerpts, mono conversion, resampling, normalization, fades and layering. Additional CC0 sounds by unicaegames and OwlishMedia, via OpenGameArt.org.

CC0 素材的作者鸣谢属于自愿保留；两个 CC BY 素材的作者、来源、许可和修改说明需在作品简介或片尾中保留。

## 本地文件与复现

- 精选：`assets/audio/web/selected/`，统一 48kHz、16-bit、单声道 WAV，便于后期定位声像。
- 原始下载与哈希：`assets/audio/web/downloads/`、`downloads-manifest.json`。
- 精选文件来源、处理方式与哈希：`assets/audio/web/selected-manifest.json`。
- 来源页快照：`assets/audio/web/*.html`。
- 重建精选与试听：在本项目目录执行 `python prepare_web_sfx.py`。
- 技术检查：`output/web-sfx-checks.json`，精选 WAV 与试听 MP3 均可完整解码。
