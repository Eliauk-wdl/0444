import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { FONTS } from "./fonts";

// 口播字幕：统一用得意黑（Smiley Sans Oblique，SIL OFL 1.1），规范见 library/fonts/README.md
// 字体由 ./fonts 统一加载，使用前把 library/fonts/ 复制到 Remotion 项目的 public/fonts/

export const SUBTITLE_FONT_STACK = FONTS.subtitle;

export interface SubtitleCue {
  start: number; // 秒
  end: number; // 秒
  text: string;
}

interface SubtitleProps {
  cues: SubtitleCue[];
  fontSize?: number; // 1080p 下的字号
  bottom?: number; // 距底边（px），落在画面底部 15% 内
}

export const Subtitle: React.FC<SubtitleProps> = ({ cues, fontSize = 54, bottom = 50 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const cue = cues.find((c) => t >= c.start && t < c.end);
  if (!cue) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: 100,
        right: 100,
        bottom,
        textAlign: "center",
        fontFamily: SUBTITLE_FONT_STACK,
        fontSize,
        fontWeight: 400, // 得意黑只有一个字重
        letterSpacing: fontSize * 0.02,
        color: "#FFFFFF",
        textShadow: "0 0 6px #000, 0 0 6px #000, 3px 3px 0 #000",
      }}
    >
      {cue.text}
    </div>
  );
};

export default Subtitle;
