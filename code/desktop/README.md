# 千禧年网吧桌面 / QQ2005 页面

这是最终版静态复刻页面，保留 Windows XP 桌面、QQ2005 聊天窗口、网吧群消息、用户提供的游戏图标、像素字体与加重的桌面文字阴影。原始设计尺寸为 **1448 × 1086**；此目录用于展示界面，动态视频工程位于仓库的其他目录。

## 本地打开

直接双击 `qq2005.html`，或在此目录运行：

```sh
python -m http.server 8000
```

然后打开 <http://localhost:8000/qq2005.html>。查看完整画面时，浏览器窗口需足够大，或适当缩小浏览器页面比例。本页面无需安装 Node.js 或前端依赖。

## 编辑入口

- `qq2005.html`：页面结构、文字与页面专用 CSS；保持最终工程的原始内容。
- `assets/xp.css`：XP.css 0.2.6 的窗口和控件样式。
- `assets/`：页面实际使用的壁纸、图标、头像与字体。
- `assets/fonts/qq-fusion-ui.woff`：Fusion Pixel 10px 改名子集，界面以 20px 显示。
- `assets/fonts/qq-song-chat.woff`：文泉驿点阵宋体 12px 改名子集，聊天以 24px 显示。

两款中文字体仅覆盖原页面所用字符。更换文案时，应使用完整字体或重新制作子集，避免未覆盖的字符回退到系统字体。

## 素材与许可

原始 HTML 和 XP.css 均按最终版本原样整理。为补齐 XP.css 的字体声明，另外加入同版本 npm 包提供的 6 个备用字体文件；下载来源见 `ASSET-SOURCES.json`。XP.css 的 MIT 许可见 `assets/XP-css-LICENSE.txt`。

Fusion Pixel 使用 SIL OFL 1.1；文泉驿使用 GPL v2 及字体嵌入例外。完整字体许可和署名保留在 `assets/fonts/licenses/`。壁纸、游戏图标、QQ 等视觉素材保留各自原有权利归属，不能据此视为整个素材包采用同一种开源许可。
