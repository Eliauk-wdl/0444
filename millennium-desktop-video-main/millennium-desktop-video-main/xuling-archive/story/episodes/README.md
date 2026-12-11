# 分集剧情执行资料规范

每集使用独立目录：

```
story/episodes/
  ep01/
    episode.json
    assets/
    preview/
    output/
    reports/
```

`episode.json` 从程序区模板 `../../program/common/engine/episode.template.json` 复制。剧情文字、事件时间、窗口状态、鼠标操作和声音提示必须以这一份经审核的数据为主源；禁止另维护一份内容重复但会漂移的剧情JS文件。

## 必填数据

- `id`、`title`、`story_date`、`duration_seconds`
- `fps`、输出画布宽高
- `events`：按 `at` 秒升序，必要时用 `order` 表示同秒内先后
- `assets`：每项登记路径、来源和授权状态
- `audio_cues`：声音事件引用资产ID，不复制音频文件名或内容

## 重要限制

- `duration_seconds` 必须为420—840秒；不得以旧工程180秒作为默认。
- 输出必须为1440×1080，严格4:3。
- 事件只能改变电脑屏幕内可见状态；禁止出现电脑屏幕之外的镜头。
- 素材来源和授权未确认时，不能进入正式渲染清单。
- 事件文本须与导演锁定的剧本一致，不由程序员擅自改写。

程序实现、Schema、验证器与测试统一在 `program/` 管理；本目录只维护各集实际剧情执行数据与素材。
