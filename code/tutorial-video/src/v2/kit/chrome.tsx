import React from "react";

// 深色科技卡的共用"外框语言"：角标、◇装饰线、配色令牌。
// 这几组卡（三卡特征行、编号流程卡、竖排标签卡）都由 ChromeCard 组合出来，
// 共享这里的角标和装饰线，保证风格统一。规范见 library/ui-kit/README.md 第 6 节。

// 配色令牌（从用户参考图取样）
export const CHROME = {
  gold: "#F8C770", // 激活/高亮金
  goldDeep: "#E3A33F",
  goldText: "#F2C368",
  blue: "#5B8DEF", // 次级蓝描边
  panel: "#20242D", // 深底
  cardFrom: "#1b1d24",
  cardTo: "#0e0f13",
  greyBar: "#2B2D35", // 未激活灰
  greyLine: "rgba(255,255,255,0.14)",
  todo: "#7E8082", // 未做文字灰
  white: "#FFFFFF",
};

// 金色家族的描边/发光
export const accentOf = (accent: "gold" | "blue" | "grey", active: boolean) => {
  if (accent === "gold" || active) return { line: CHROME.gold, glow: "rgba(248,199,112,0.45)", text: CHROME.goldText };
  if (accent === "blue") return { line: "rgba(91,141,239,0.75)", glow: "rgba(91,141,239,0.25)", text: "#DCE6FF" };
  return { line: "rgba(255,255,255,0.16)", glow: "transparent", text: "rgba(255,255,255,0.82)" };
};

// 四角 L 形角标
export const CornerBrackets: React.FC<{ color: string; size?: number; thickness?: number; inset?: number; opacity?: number; corners?: ("tl" | "tr" | "bl" | "br")[] }> = ({
  color,
  size = 26,
  thickness = 3,
  inset = 14,
  opacity = 1,
  corners = ["tl", "tr", "bl", "br"],
}) => {
  const base: React.CSSProperties = { position: "absolute", width: size, height: size, pointerEvents: "none", opacity };
  const seg = (o: React.CSSProperties, h: boolean) => (
    <div style={{ position: "absolute", background: color, ...(h ? { width: size, height: thickness } : { width: thickness, height: size }), ...o }} />
  );
  return (
    <>
      {corners.includes("tl") && <div style={{ ...base, left: inset, top: inset }}>{seg({ left: 0, top: 0 }, true)}{seg({ left: 0, top: 0 }, false)}</div>}
      {corners.includes("tr") && <div style={{ ...base, right: inset, top: inset }}>{seg({ right: 0, top: 0 }, true)}{seg({ right: 0, top: 0 }, false)}</div>}
      {corners.includes("bl") && <div style={{ ...base, left: inset, bottom: inset }}>{seg({ left: 0, bottom: 0 }, true)}{seg({ left: 0, bottom: 0 }, false)}</div>}
      {corners.includes("br") && <div style={{ ...base, right: inset, bottom: inset }}>{seg({ right: 0, bottom: 0 }, true)}{seg({ right: 0, bottom: 0 }, false)}</div>}
    </>
  );
};

// 顶部 ◇ 装饰线：—— ◇ ——
export const Ornament: React.FC<{ color?: string; width?: number }> = ({ color = "rgba(255,255,255,0.4)", width = 150 }) => (
  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, width, opacity: 0.9 }}>
    <div style={{ flex: 1, height: 1, background: `linear-gradient(90deg, transparent, ${color})` }} />
    <div style={{ width: 7, height: 7, background: color, transform: "rotate(45deg)" }} />
    <div style={{ flex: 1, height: 1, background: `linear-gradient(90deg, ${color}, transparent)` }} />
  </div>
);
