# 程序目录移交说明

**版本：** v1.0  
**适用目录：** `program/`

## 单独复制后能做什么

只复制`program/`也可以作为Node程序工程安装和运行自动化测试。要求Node.js 20或更高版本，并在该目录执行：

```sh
npm install
npx playwright install chromium
npm test
```

测试需要Chromium；Linux环境可能还需Playwright系统依赖。CI当前使用Node.js 20。

## 不能据此认为已经完成什么

- 不代表EP01正式事件流已经完成。
- 不代表EP01正式证据截图已经捕获。
- 不代表整集视频渲染和导出流程已经验收。
- 不代表Library中的壁纸、图标、头像、WAV等二进制素材已经随GitHub目录复制。

## 与story目录配合

完整制作时，建议保持两个目录为同级目录：

```
project/
  program/
  story/
```

程序负责执行和渲染；故事区提供大纲、剧本、连续性、素材来源和制作包。不要把故事文件复制进程序源码目录，也不要把程序源码混入故事目录。
