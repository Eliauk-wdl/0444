# 程序资产迁移与目录清单

**版本：** v1.1  
**日期：** 2026-12-11  
**状态：** 目录迁移记录；Run #188 Success

## 1. 迁移目标

让 `program/` 成为本剧程序资产唯一归档区。此前程序说明在 `program/`，代码却位于同级 `common/`、工程配置位于工程根目录，容易造成程序与故事资料混放。

## 2. 已迁入的内容

| 原位置 | 新位置 | 内容 |
|---|---|---|
| `common/config/` | `program/common/config/` | 制作规格配置 |
| `common/engine/` | `program/common/engine/` | 时间轴、运行时、事件目录、能力注册表、验证器和测试 |
| `common/renderer/` | `program/common/renderer/` | 桌面/QQ渲染、截图捕获、证据manifest、浏览器测试及界面研究 |
| `common/schemas/` | `program/common/schemas/` | 结构化数据Schema |
| `common/registry/` | `program/common/registry/` | 人物、账号、设备、地点、应用、视听素材工程登记 |
| `package.json` | `program/package.json` | Node依赖与程序命令 |
| `ENGINE-MIGRATION.md` | `program/ENGINE-MIGRATION.md` | 原工程盘点与迁移决策 |

整个 `common/` 目录作为一个整体移动，保留其内部相对路径；Node脚本命令和CI工作目录同步改为 `program/`。

## 3. 故事区归档

| 原位置 | 新位置 | 内容 |
|---|---|---|
| `episodes/README.md` | `story/episodes/README.md` | 分集故事执行资料规范 |
| `STORY-BASELINE-AUDIT-2026-12-11.md` | `story/reviews/STORY-BASELINE-AUDIT-2026-12-11.md` | 历史故事初审记录，需与当前故事主稿重新对照 |
| `SEASON-PRODUCTION-MASTER-v1.0.md` | `story/production/archive/SEASON-PRODUCTION-MASTER-v1.0.md` | 旧版全季制作总包，历史参考 |

## 4. 不迁移的内容

- 原始 `millennium-desktop-video-main/` 模板工程继续保留，不与本剧程序目录混合。
- `story/` 中当前大纲、剧本、连续性审核与v1.1制作包继续留在故事区。
- 项目总索引与阶段状态留在 `xuling-archive/` 根目录，作为两个分区的共同入口。

## 5. 路径与验证纪律

- 所有程序命令从 `program/` 执行。
- CI工作目录必须为 `xuling-archive/program`。
- `story/episodes/README.md` 中的模板路径指向 `program/common/engine/episode.template.json`。
- 后续文档引用统一使用 `program/common/`，不得重新引入根层 `common/`。
- GitHub Actions Run #188已对提交`7bb90fde101d0e5f217caef475b22a5dc2e4973a`完成测试并成功。此结果只证明程序目录迁移后的自动化测试通过，不代表EP01正式截图或成片验收。
