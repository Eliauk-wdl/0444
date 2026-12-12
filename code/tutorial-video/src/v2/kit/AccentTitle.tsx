import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONTS } from "./fonts";

// 大号粗体 MiSans 标题：白字，重要名词标黄，不添加英文装饰小字。
// 背景由调用方使用 FlowBg，用户确认的原卡继续保留原来的背景与布局。
export const TITLE_COLORS = { text: "#F5F5F3", highlight: "#E9B94F" } as const;

export interface AccentTitleProps {
  title: string;
  highlight?: string | readonly string[];
  size?: number;
  align?: "left" | "center";
  animate?: boolean;
  color?: string;
  /** @deprecated 仅兼容历史调用，不再渲染英文装饰。 */
  accent?: string;
  /** @deprecated 标题固定使用粗体 MiSans。 */
  font?: "display" | "heading";
  /** @deprecated 不再添加下方或侧边英文。 */
  placement?: "below" | "side";
  /** @deprecated 英文装饰已移除；关键词统一使用黄色。 */
  accentColor?: string;
}

export const AccentTitle: React.FC<AccentTitleProps> = ({
  title,
  highlight,
  size = 148,
  align = "center",
  animate = true,
  color = TITLE_COLORS.text,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = animate ? spring({ frame, fps, config: { damping: 20, stiffness: 120, overshootClamping: true } }) : 1;
  const words = [...new Set(typeof highlight === "string" ? [highlight] : highlight ?? [])]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  const parts: React.ReactNode[] = [];
  let cursor = 0;

  while (cursor < title.length) {
    let start = title.length;
    let matched = "";
    for (const word of words) {
      const index = title.indexOf(word, cursor);
      if (index >= cursor && index < start) {
        start = index;
        matched = word;
      }
    }
    if (start > cursor) parts.push(title.slice(cursor, start));
    if (!matched) break;
    parts.push(<span key={start} style={{ color: TITLE_COLORS.highlight }}>{matched}</span>);
    cursor = start + matched.length;
  }

  return (
    <div
      style={{
        fontFamily: FONTS.display,
        fontWeight: 900,
        fontStyle: "normal",
        fontSynthesis: "none",
        fontSize: size,
        lineHeight: 1.16,
        letterSpacing: -size * 0.012,
        textAlign: align,
        whiteSpace: "pre-wrap",
        color,
        opacity: p,
        transform: `translateY(${(1 - p) * 20}px)`,
      }}
    >
      {parts}
    </div>
  );
};

export default AccentTitle;
