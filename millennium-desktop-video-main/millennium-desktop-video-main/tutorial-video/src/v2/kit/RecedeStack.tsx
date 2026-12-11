import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONTS } from "./fonts";

// 退后叠层：讲到新内容时，新内容在最上层进场，刚讲过的内容压暗、轻微模糊缩小，留在后面当背景。
// 规范见 library/ui-kit/README.md「背景」。layers 的 at 是相对本组件的帧号，应来自动作表的触发词时间。

export interface RecedeLayer {
  at: number; // 这一层进场的帧
  node: React.ReactNode;
}

interface RecedeStackProps {
  layers: RecedeLayer[]; // 按 at 升序
  dim?: number; // 退后后的不透明度
  blur?: number; // 退后后的模糊（px）
  scale?: number; // 退后后的缩放
  keep?: number; // 后面最多保留几层，更早的淡出
}

export const RecedeStack: React.FC<RecedeStackProps> = ({ layers, dim = 0.28, blur = 6, scale = 0.96, keep = 1 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill>
      {layers.map((layer, i) => {
        if (frame < layer.at) return null;
        const enter = spring({ frame: frame - layer.at, fps, config: { damping: 18, stiffness: 150 } });
        // 被后面第 depth 层压过时，每多一层再退一步
        let depth = 0;
        for (let j = i + 1; j < layers.length; j++) {
          depth += interpolate(frame, [layers[j].at, layers[j].at + 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
        }
        if (depth > keep + 1) return null;
        const back = Math.min(depth, 1);
        const gone = interpolate(depth, [keep, keep + 1], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const opacity = enter * interpolate(back, [0, 1], [1, dim]) * gone;
        const s = interpolate(enter, [0, 1], [1.04, 1]) * interpolate(back, [0, 1], [1, scale]);
        return (
          <AbsoluteFill
            key={i}
            style={{ opacity, transform: `scale(${s})`, filter: back > 0 ? `blur(${back * blur}px)` : undefined }}
          >
            {layer.node}
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};

// 标题放大当背景：把当前章节/小标题放大铺满，低透明度放在内容后面；用粗体 MiSans
export const BackdropTitle: React.FC<{ text: string; opacity?: number; color?: string }> = ({
  text,
  opacity = 0.08,
  color = "#FFFFFF",
}) => (
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
    <div
      style={{
        fontFamily: FONTS.display,
        fontWeight: 900,
        fontSize: Math.min(420, 1800 / Math.max(text.length, 1)),
        color,
        opacity,
        whiteSpace: "nowrap",
        letterSpacing: "0.04em",
        lineHeight: 1,
      }}
    >
      {text}
    </div>
  </AbsoluteFill>
);

export default RecedeStack;
