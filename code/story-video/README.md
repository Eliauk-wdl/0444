# 23号机，禁止下机

最终三分钟故事片源码：已包含用户编号 1–6 的图片、前三秒悬念钩子、XP / QQ2005 界面、监控画面、规则文本和完整音效混音。画面与已交付版本一致。输出为 **180 秒、2560×1440、30fps、H.264 + 48kHz AAC 立体声**。

前三秒：空网吧监控显示“23号机，已下机。”，接着问“那现在，谁在打字？”，2.90–3.00 秒黑场静音，第三秒切回正式故事。详见 [HOOK.md](HOOK.md)。

## 预览页面

用现代浏览器打开 `scene.html`，页面会循环播放画面。HTML 预览没有自动播放音轨；完整音效由 `sound.py` 生成并在视频导出时合成。

也可以在本目录启动静态服务：

```sh
python -m http.server 8000
```

打开 `http://localhost:8000/scene.html`。固定时间查看方式：打开 `scene.html?render=1`，在浏览器控制台执行 `window.renderFrame(89.7)`，参数单位为秒。

## 安装与渲染

制作时使用 Python 3.13，依赖版本固定在 `requirements.txt`。建议使用 Python 3.13 或兼容版本和独立虚拟环境。

```sh
python -m pip install -r requirements.txt
python -m playwright install chromium
python render.py --preview
python render.py
```

`--preview` 检查 28 个代表时刻、两种字体和图片加载、编号图片对应关系、聊天文字溢出，并生成 `output-hook/storyboard.jpg` 与 `preview-checks.json`。完整导出会渲染 5400 帧、生成音轨并合成 `output-hook/seat23-rules-3min-2k-hook.mp4`，最后完整解码核验视频与音轨。渲染使用 6 个并行浏览器页面；内存紧张时可将 `render.py` 中的 `workers=6` 改小，同时相应调整分段帧范围后再使用。

FFmpeg 由 `imageio-ffmpeg` 提供，无需另填本机路径。默认使用 Playwright 安装的 Chromium。如需使用已有 Chrome，设置 `CHROME_PATH` 为可执行文件路径：

```powershell
$env:CHROME_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
python render.py --preview
```

macOS / Linux 可使用 `CHROME_PATH=/path/to/chrome python render.py --preview`。没有设置 `CHROME_PATH` 时直接使用 Playwright Chromium。Linux 如缺少浏览器系统依赖，可执行 `python -m playwright install --with-deps chromium`。

## 修改入口

| 文件 | 用途 |
| --- | --- |
| `scene.html`、`scene.css`、`extra.css`、`stills.css` | 桌面、QQ、窗口、规则与图片样式 |
| `scene.js` | 逐帧时间线、消息、光标与窗口状态 |
| `media.js`、`monitor.js` | 编号图预载、实景切入、CRT 文字贴合与监控画面 |
| `story.json`、`story.js` | 剧情消息与时间点；浏览器读取 `story.js` |
| `sound.py` | 实录音效、原创提示音与悬念低频混音 |
| `render.py` | 代表帧检查、逐帧捕获、视频合成与完整核验 |
| `SCRIPT.md`、`TREATMENT.md`、`HOOK.md` | 剧本、节奏与片头设计 |
| `IMAGE-PROMPTS.md` | 已使用画面的生成提示词 |

修改 `story.json` 后，需同步 `story.js` 中的 `window.STORY` 数据。源码包已经包含渲染所需的图片、重命名字体子集、9 个精选 WAV，无需访问旧工作区或下载原始音效大包。

## 素材与许可

`assets/stills/manifest.json` 保留图片编号、尺寸和 SHA-256。1/2 对应有人/无人网吧，3/4 对应奔跑/骤空街道，5 对应空座，6 对应紧闭的门；4:3 图片保持比例，输出 2K 不代表原图为原生 2K。

字体为 Fusion Pixel 与文泉驿的重命名子集，许可见 `assets/fonts/licenses/`。用户提供的界面图标、截图与实景图片保留原有权利归属；源码包不把第三方素材整体改授统一许可证。

音效来源、CC0 / CC BY 3.0 许可、作者及修改说明见 [SFX-SOURCES.md](SFX-SOURCES.md)；片尾也保留署名。当前包保留精选 WAV 和来源哈希，未附原始下载大包。`SFX-SOURCES.md` 中 `output-images/` 指向历史版本测量记录，不是本包要求生成的目录；本包最终输出使用 `output-hook/`。

本包不含历史成片、渲染分段、缓存、原始音效大包或机器认证配置。
