# 01_PROGRAM｜程序相关

本目录是可独立安装和测试的Node程序工程。程序源代码、配置、Schema、注册表、自动化测试、可交互原型及程序说明统一归档于此。

## 环境要求

- Node.js 20或更高版本。
- npm。
- Chromium（由Playwright安装）。
- Windows/macOS/Linux均可运行Node测试；Playwright系统依赖按操作系统安装。

## 安装与测试

在本目录打开终端：

```sh
npm install
npx playwright install chromium
npm test
```

GitHub Actions使用Node.js 20，并在Linux上执行Chromium依赖安装和完整测试。涉及浏览器的测试需要Chromium。

## 目录结构

- `common/config/`：制作规格配置。
- `common/engine/`：时间轴、事件运行时、分集验证器、能力注册表、事件目录及其测试。
- `common/renderer/`：桌面/QQ屏幕渲染、截图捕获、证据manifest、浏览器测试及历史界面研究。
- `common/schemas/`：episode、event、asset、continuity-change等数据Schema。
- `common/registry/`：人物、账号、设备、地点、应用和视听素材的结构化工程登记。
- `prototypes/`：旧版桌面交互样板；仅作视觉研究，不是正式渲染器。
- `assets/`：程序运行/原型需要的共享视觉和声音素材；当前二进制源文件仍在Library原包，迁移状态见`assets/shared/README.md`。
- `package.json`：Node工程依赖和命令入口。
- [程序工程状态与开发边界 v1.5](./PROGRAM-STATUS-v1.5.md)
- [程序文件迁移与目录清单 v1.2](./PROGRAM-INVENTORY-v1.2.md)
- [程序目录移交说明](./PORTABILITY-GUIDE-v1.0.md)

## 当前能力边界

本目录可安装并运行自动化测试，但不等于已经具备EP01正式事件流、全季媒体素材或完整成片导出流程。CI成功只证明当前自动化测试通过，不代表剧集截图或视频验收通过。

程序必须适配故事区当前锁定/待审核的剧本与制作包；不得反过来改变2008年、4:3、电脑屏幕唯一视角和7—14分钟硬性规格。
