# 全季数据Schema

- `episode.schema.json`：单集内容包顶层结构。
- `event.schema.json`：唯一事件契约。
- `asset.schema.json`：素材清单与来源链。
- `continuity-change.schema.json`：本集对全季连续性数据库的变更。

## 关键约束
- `at` 永远是成片时间轴秒数，不是故事世界时间。
- 故事世界时间按事件的 `world_time` 分字段记录。
- `qq.message.send` 必须具有 `sent_time`。
- `qq.draft.update` 不允许具有 `sent_time`。
- 事件ID、设备ID、素材ID、连续性变更ID均需稳定且唯一。
- Schema是数据格式合同，不代表渲染器已经实现所有事件类型。运行时必须拒绝未实现事件，不能静默忽略。
