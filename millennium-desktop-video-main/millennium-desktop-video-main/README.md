# 千禧年电脑界面与视频源码

本仓库整理了复古 Windows XP / QQ2005 桌面页面，以及围绕该页面制作的三分钟规则怪谈和横屏制作教程。每个工程都包含运行所需的源码、素材和说明；解压后可独立使用。

| 工程 | 目录 | 内容 |
| --- | --- | --- |
| 千禧年桌面页面 | `desktop/` | 静态 HTML/CSS/JavaScript、QQ 聊天、游戏图标、像素字体与文字阴影 |
| 三分钟规则怪谈 | `story-video/` | 180 秒、2560×1440、30fps；包含开头 3 秒悬念钩子、剧情图片、音效与渲染代码 |
| 横屏制作教程 | `tutorial-video/` | 约 149.17 秒、1920×1080、30fps；含 2K 渲染选项、用户口播、图 1–8 与插入片段 |

## 快速开始

### 打开桌面页面

```bash
cd desktop
python -m http.server 8080
```

浏览器打开 `http://localhost:8080/qq2005.html`。具体操作见[页面说明](desktop/README.md)。

### 预览或渲染规则怪谈

```bash
cd story-video
python -m pip install -r requirements.txt
python -m playwright install chromium
python render.py --preview
python render.py
```

### 预览或渲染教程

```bash
cd tutorial-video
npm ci
npm run check
npm run preview
npm run render
```

教程全片也支持 2K：`npm run render:2k`。两套视频工程均会把生成内容写入 `output*` 目录；这些目录不提交到 Git。

## 下载与校验

GitHub Release 提供完整源码压缩包和最终视频。Release 里的 `release-SHA256SUMS.txt` 可用于校验下载文件；源码压缩包也可用以下命令检查：

```bash
python -m zipfile -t millennium-complete-source.zip
```

需要从本地重新打包时，可运行 `scripts/package_release.py` 并传入最终三支 MP4 的路径；工具会生成单项目包、完整源码包、视频附件和 SHA-256 清单。

## 素材与许可

- 页面源码来自本项目最终 `qq2005.html` 及对应资源，保留像素字体和加重的桌面文字阴影。
- 故事片采用最终带开头钩子的 180 秒版本，保留剧情图片编号、规则怪谈剧情和完整音效混音。
- 教程归档本次已交付的 `Dec08Full` 源码和组件快照，保留口播、图 1–8 及插片时间。后续制作规范继续维护于 [cheeryeee/youiz](https://github.com/cheeryeee/youiz)。
- Windows、QQ、游戏等名称和标识属于各自权利人；用户提供的图片、口播和视频只随本项目归档，不代表可自由商用或再授权。字体与音效依照各自来源及许可说明使用。详见[第三方来源与许可](THIRD_PARTY_NOTICES.md)。
