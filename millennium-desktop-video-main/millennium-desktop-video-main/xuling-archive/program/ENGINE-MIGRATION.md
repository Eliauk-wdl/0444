# 原工程盘点与迁移决策

**归档位置：** `program/ENGINE-MIGRATION.md`  
**说明：** 本文件为工程迁移决策记录；原始模板工程仍保留在仓库原位置。

## 原工程结构确认

原始工程位于 `millennium-desktop-video-main/millennium-desktop-video-main/`，包含：

- `desktop/`：XP / QQ2005静态桌面展示页。
- `story-video/`：旧故事视频工程，采用180秒、2560×1440、30fps参数。
- `tutorial-video/`：Remotion横屏教程工程。

## 复用决策

| 部分 | 决策 | 原因 |
|---|---|---|
| Playwright逐帧渲染 | 保留思路并迁移 | 可按确定时间渲染屏幕状态 |
| FFmpeg编码、音视频合成、完整解码检查 | 保留思路并重写参数 | 原脚本固定180秒和16:9，不能直接使用 |
| 确定性逐帧函数 | 保留原则 | 同一时间点必须可重复得到同一画面 |
| XP窗口基础CSS | 仅作视觉参考 | 需要按2008年11月QQ环境重新核验 |
| 原故事scene.js、story.json、monitor.js | 不迁移剧情 | 属于另一故事的人物、时间轴和内容 |
| 原故事音效与音轨 | 不迁移 | 许可和叙事用途不同 |
| desktop静态页面 | 保留为历史参考 | 不直接作为最终正片场景 |
| tutorial-video | 隔离为历史归档 | 其横屏B-roll和口播结构不适用本剧 |

## 本剧独立工程位置

本剧全部程序实现集中在 `program/`：

- `program/package.json`：Node工程依赖和命令。
- `program/common/config/`：制作规格。
- `program/common/engine/`：时间轴、运行时、事件目录、能力注册表、验证器和测试。
- `program/common/renderer/`：屏幕渲染、截图捕获和浏览器测试。
- `program/common/schemas/`：数据契约。
- `program/common/registry/`：工程实体与素材登记。

分集剧情执行数据归入 `story/episodes/`，程序实现与故事事实保持分离。

## 固定规格

- 2008年11月，中国华北。
- 唯一叙事视角为电脑屏幕。
- 画面固定4:3。
- 单集7—14分钟（420—840秒）。
- 逻辑桌面1024×768，输出1440×1080，30fps，48kHz音频。

## 当前状态

目录迁移本身不代表程序功能新增。迁移后的路径、npm脚本和CI工作目录必须通过GitHub Actions验证；测试通过也不代表EP01正式事件流、截图或成片已验收。
