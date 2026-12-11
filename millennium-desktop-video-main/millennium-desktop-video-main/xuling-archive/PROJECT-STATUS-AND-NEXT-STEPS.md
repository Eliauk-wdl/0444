# 《岫岭存档》项目状态与下一步

**文档版本：** 2.5  
**更新日期：** 2026-12-11  
**仓库：** `Eliauk-wdl/0444`  
**工作分支：** `work/engine-rebuild`  
**最近已验证程序代码提交：** `6fc45f5463ce9276fc620400dc07665ca10a9369`（Run #247 Success；此后提交仅涉及文档/索引）  
**关联PR：** [#1](https://github.com/Eliauk-wdl/0444/pull/1)（Open、Draft、未合并）

## 1. 不可改变的项目规格

- 故事时间：2008年11月，中国华北。
- 唯一叙事视角：电脑屏幕。
- 画面比例：固定4:3。
- 单集时长：7—14分钟。
- 逻辑桌面：1024×768；当前母版目标1440×1080；30fps；音频母版48kHz/24-bit。

程序和制作模板必须适配以上规格，不能反过来压缩或改变故事。

## 2. 当前资料基线

| 类别 | 当前有效版本 | 状态 |
|---|---|---|
| 第一季大纲 | [v2.3](./story/SEASON-OUTLINE-v2.3.md) | 基于Library中最新v2.2全季连续性复审版，补充EP01截图链一致性 |
| EP01剧本 | [v1.3](./story/EP01-SCRIPT-v1.3.md) | 三张截图保存动作已明确；待审核、未进入正式事件流 |
| 全季制作包 | [v1.3](./story/production/SEASON-PRODUCTION-PACKAGE-v1.3.md) | 已切换到大纲v2.3，待审核 |
| EP01制作包 | [v1.2](./story/production/EP01-PRODUCTION-PACKAGE-v1.2.md) | 已切换到EP01 v1.3，待审核 |
| 连续性总台账 | [v1.3](./story/CONTINUITY-REGISTER-v1.3.md) | 六类台账已建立，逐集复审未完成 |
| 32集连续性复审矩阵 | [v1.0](./story/CONTINUITY-REVIEW-MATRIX-v1.0.md) | 已完成大纲级第一轮风险盘点，不是32份剧本审核 |
| 32集资料覆盖矩阵 | [v1.4](./story/SEASON-EPISODE-MATRIX-v1.4.md) | 当前仓库和Library均未找到EP02—EP32独立完整剧本/制作包 |
| 故事素材总表 | [v1.4](./story/STORY-ASSET-INVENTORY-v1.4.md) | 42项旧CSV条目已重建，并按当前大纲更新标题 |
| 素材实物核验 | [v1.1](./story/assets/ASSET-VERIFICATION-v1.1.md) | Library原包和生成式参考图已检查；二进制未迁入GitHub |

版本冲突按[故事版本来源与优先级决策](./story/STORY-SOURCE-DECISION-v1.0.md)执行：当前有效版本优先，旧版本保留追溯；同一版本内部有冲突时先登记，再修订，不凭猜测择一。

## 3. 程序区状态

程序资产统一在`program/`：

- 原`common/`整体已迁入`program/common/`。
- `package.json`已迁入`program/`，Node.js要求为20或更高版本。
- 引擎、渲染器、Schema、配置、注册表和自动化测试已归档。
- 旧桌面HTML/CSS/JS/BAT原型代码已迁入`program/prototypes/desktop-demo/`，只作视觉研究，不是正式渲染器。
- `program/assets/shared/`目录规范已建立，壁纸、图标、头像和WAV二进制尚未迁入GitHub。

**最近一次验证程序代码的CI：** [Run #247 Success](https://github.com/Eliauk-wdl/0444/actions/runs/48758761063)，对应提交`6fc45f5463ce9276fc620400dc07665ca10a9369`。Node依赖安装、Chromium安装、引擎和浏览器测试均通过。此结果只证明自动化测试通过，不代表EP01正式截图或成片验收。

## 4. 素材现状

已从Library找回并检查：

- 1024×768壁纸与桌面布局参考图。
- 12种基础图标、12种专项资料/证据图标。
- 6枚符号头像（“二踢脚”头像与当前“磊子”昵称不一致）。
- 5条原创WAV源音效（44.1kHz/16-bit/mono，需转换为48kHz/24-bit母版）。
- 旧桌面HTML/CSS/JS/BAT原型。
- 3张EP01旧样图和若干生成式桌面/杂货铺参考图。

这些二进制仍在Library原包/独立Library文件中，没有随GitHub的`program/`或`story/`复制。旧EP01样图昵称与当前剧本不一致，不得直接用于正式证据。素材授权和限制见[素材来源与授权边界](./story/assets/SOURCE-AND-LICENSE-BOUNDARIES-v1.0.md)。

## 5. 目前不能宣称已完成

- EP01正式事件流。
- EP01三张正式证据截图及来源manifest。
- EP01完整渲染、音频混合和人工成片验收。
- EP02—EP32独立完整剧本及分集制作包。
- 全季二进制素材迁移、授权复核和母版转换。
- 32集逐集连续性审核。

## 6. 下一步执行顺序

1. **素材迁移与锁定：** 将Library中可用的共享壁纸、图标、头像、声音和生成式参考图按目录迁入GitHub；去重、核验哈希和授权。旧EP01样图只归档，不进入正式证据链。
2. **素材冲突校准：** 按当前大纲v2.3更新EP01—EP32素材需求，优先处理EP01、EP06、EP14、EP15、EP24等旧CSV冲突。
3. **逐集连续性复审：** 从EP02—EP08开始，逐集核对人物知情、设备/账号、时间、文件来源、证据证明范围和集间交接；EP02—EP32若发现独立旧稿，再按来源优先级决定是否采用。
4. **稳定EP01事件流：** 将三张截图的消息、设备、本机记录、窗口、捕获事件和manifest串联，之后才运行正式截图捕获。
5. **按故事反推程序需求：** 只开发已确认剧情必需的能力，不继续无目标扩展QQ功能。

## 7. Git纪律

- 继续在`work/engine-rebuild`开发。
- PR #1保持Draft，未经用户明确同意不合并。
- 不修改`main`。
- 每次提交后检查CI；CI成功、文档完成、剧本锁定、截图生成、整集验收分别记录。

**当前判断：** 目录结构与文档基线已清晰，程序测试可独立运行；项目尚处于故事/素材准备与引擎开发阶段，不是EP01正式制作完成阶段。
