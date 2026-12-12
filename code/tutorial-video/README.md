# 千禧电脑界面 · 制作全流程教程源码

这是本次交付的横屏 B-roll 教程工程，使用你重新上传的视频提取口播，以及你标注的图 1–8。原场景与本期 youiz 组件快照保留在 `src/`；没有替换为后续版本的组件，以免改变已交付画面。

默认输出 **1920×1080、30fps、H.264/AAC、4475 帧，约 149.17 秒**。原设计画布为 2560×1440，1080p 导出会等比缩放整个画布。原口播约 139.13 秒，中间插入约 10 秒怪谈成片，字幕已同步。

## 运行

需要 Node.js 20 或更新版本，以及可用的 Chromium。建议 Node.js 22 LTS。

```bash
npm ci
npm run check
npm run preview
npm run render
npm run render:2k
```

默认由 Remotion 准备它支持的浏览器。已有 Chrome 时可指定路径：

```powershell
$env:CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
npm run preview
```

Linux/macOS 使用其 Chrome 可执行文件路径，不设置此变量也可由 Remotion 管理浏览器。

- `npm run preview`：前 10 秒 1080p，输出 `output/Tutorial1080p-10s.mp4`。
- `npm run render`：全片 1080p。
- `npm run render:2k`：全片 2560×1440。
- `node render.mjs --stills`：抽取多个代表场景用于检查。

## 修改位置

| 内容 | 文件 |
| --- | --- |
| 场景与图片出现时间 | `src/Dec08Full.tsx` |
| 字幕与句子时间轴 | `src/dec08-cues.json` |
| 画幅与 1080p 等比适配 | `src/index.tsx` |
| 图 1–8 与真实尺寸 | `public/dec08/fig-*.png`、`manifest.json` |
| 当前口播 | `public/dec08/voice.wav` |
| 插入的 10 秒怪谈 | `public/film-excerpt.mp4` |
| 组件快照 | `src/v2/kit/` |
| 字体与音效 | `public/fonts/`、`public/sfx/` |

完整教程成片放在发布附件，避免把渲染缓存和重复成片塞进 Git 历史。此目录中的图片、音轨与插片均是当前源码实际依赖；原始真人视频不需要参与渲染，故未打包。

本目录是已交付版本的归档。后续新的制作规则见 [youiz](https://github.com/cheeryeee/youiz)；归档中的组件快照及原注释不代表库当前默认规范。素材来源、字体和音效许可见仓库根目录 `THIRD_PARTY_NOTICES.md`。
