# 程序资产迁移与目录清单

**版本：** v1.2  
**日期：** 2026-12-11  
**状态：** 程序代码归档与独立运行说明已更新；共享二进制素材待迁移

## 1. 迁移目标

让`program/`成为本剧程序资产唯一归档区。程序说明、源代码、Node配置、Schema、注册表、测试、研究文档和旧桌面交互原型均归入此目录。

## 2. 程序主目录

| 位置 | 内容 | 当前状态 |
|---|---|---|
| `program/common/config/` | 制作规格配置 | 已归档 |
| `program/common/engine/` | 时间轴、运行时、事件目录、能力注册表、验证器和测试 | 已归档 |
| `program/common/renderer/` | 桌面/QQ渲染、截图捕获、证据manifest、浏览器测试及界面研究 | 已归档 |
| `program/common/schemas/` | 结构化数据Schema | 已归档 |
| `program/common/registry/` | 人物、账号、设备、地点、应用、视听素材工程登记 | 已归档；source_basis已切换到当前故事主稿 |
| `program/package.json` | Node依赖与程序命令 | 已归档；Node.js >=20 |
| `program/prototypes/desktop-demo/` | 旧版HTML/CSS/JS/BAT桌面交互样板 | 代码已归档；图片依赖待迁移 |
| `program/assets/shared/` | 共享壁纸、头像、图标、音效 | 目录规范已建立；二进制待迁移 |

## 3. 故事区边界

分集剧本、制作包、连续性台账、素材清单、素材核验记录和故事审核均归入`story/`。当前有效故事基线为大纲v2.3、EP01剧本v1.3、全季制作包v1.3和EP01制作包v1.2。

## 4. 不迁移的内容

- 原始`millennium-desktop-video-main/`模板工程继续保留，不与本剧程序目录混合。
- 旧版全季制作资料包保留在Library中作为素材来源，不把旧EP01截图当成当前正式证据。
- 项目索引与阶段状态留在`xuling-archive/`根目录，作为两个分区的共同入口。

## 5. 独立运行与移交

只复制`program/`即可作为Node工程安装和运行自动化测试，要求Node.js 20或更高版本：

```sh
npm install
npx playwright install chromium
npm test
```

完整制作时建议将`program/`和`story/`放在同一项目根目录下，保持同级。程序目录本身不包含全部故事素材和正式分集事件数据。

## 6. 共享素材状态

Library中已找到原全季资料包的壁纸、桌面布局参考图、6枚符号头像、72个PNG图标、24个SVG图标和5条WAV。当前二进制尚未迁入GitHub；具体文件格式、尺寸、时长、哈希与冲突见`story/assets/ASSET-VERIFICATION-v1.0.md`。

## 7. 验证纪律

- 所有程序命令从`program/`执行。
- CI工作目录为`xuling-archive/program`。
- `story/episodes/README.md`中的Schema模板路径指向`program/common/engine/episode.template.json`。
- 不得重新引入根层`common/`或根层`package.json`。
- CI通过不等于正式截图、整集渲染或成片验收。
