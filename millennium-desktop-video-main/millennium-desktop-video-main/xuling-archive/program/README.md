# 01_PROGRAM｜程序相关

本目录是程序资产的唯一归档区。凡是运行引擎、渲染、验证、配置、结构化数据契约、程序注册表、自动化测试和程序工程说明，均归入这里。

## 目录结构

- `common/config/`：制作规格配置。
- `common/engine/`：时间轴、事件运行时、分集验证器、能力注册表、事件目录及其测试。
- `common/renderer/`：桌面/QQ屏幕渲染、截图捕获、证据manifest、浏览器测试及历史界面研究。
- `common/schemas/`：episode、event、asset、continuity-change等数据Schema。
- `common/registry/`：人物、账号、设备、地点、应用和视听素材的结构化工程登记。
- `package.json`：Node工程依赖和命令入口。
- `PROGRAM-STATUS-v1.2.md`：程序状态与开发边界。
- `PROGRAM-INVENTORY-v1.0.md`：迁移文件清单与目录纪律。

## 当前文档

- [程序工程状态与开发边界 v1.2](./PROGRAM-STATUS-v1.2.md)
- [程序文件迁移与目录清单 v1.0](./PROGRAM-INVENTORY-v1.0.md)
- [工程迁移决策记录](./ENGINE-MIGRATION.md)

## 运行

从本目录执行：

```sh
npm install
npx playwright install chromium
npm test
```

## 边界纪律

1. 不为尚未锁定的剧情预先扩张功能。
2. 以故事区经审核的剧本、制作包和连续性台账反推公共能力需求。
3. 程序注册表只能表达工程映射；不能代替剧情事实源。
4. 每项能力记录实现状态、测试覆盖和验收证据。
5. CI成功不等于正式剧集截图或成片验收。
6. 不修改main，不合并Draft PR，不删除旧工程。
