import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONTS } from "./fonts";
import { CHROME, CornerBrackets, Ornament, accentOf } from "./chrome";

// 通用深色科技卡：一个组件覆盖三种家族
//   layout="card"：竖卡 —— 三卡特征行（icon+pill）、编号流程卡（number）
//   layout="bar" ：横条 —— 竖排标签卡（中英双行）
// active=true 走金色高亮；accent 选描边色系。规范见 library/ui-kit/README.md 第 6 节，参考图 chrome-cards/。

export interface ChromeCardProps {
  title: string;
  subtitle?: string; // 英文副标题，灰、宽字距、全大写
  number?: string | number; // 大号序号水印（01 / 50+），放在标题后面垫底
  icon?: React.ReactNode; // 图标圆（特征卡）
  pill?: string; // 底部药丸标签（特征卡）
  active?: boolean; // 金色高亮
  accent?: "gold" | "blue" | "grey";
  layout?: "card" | "bar";
  ornament?: boolean; // 顶部 ◇ 装饰线，card 默认开
  brackets?: boolean; // 角标，默认开
  width: number;
  height?: number;
  animateFrom?: number | null; // 入场帧；null 不动
}

export const ChromeCard: React.FC<ChromeCardProps> = ({
  title,
  subtitle,
  number,
  icon,
  pill,
  active = false,
  accent = "grey",
  layout = "card",
  ornament,
  brackets = true,
  width,
  height,
  animateFrom = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bar = layout === "bar";
  const h = height ?? (bar ? width * 0.3 : width * 1.42);
  const r = Math.min(h, width) * (bar ? 0.14 : 0.1);
  const a = accentOf(accent, active);
  const showOrn = ornament ?? !bar;
  const p = animateFrom == null ? 1 : spring({ frame: frame - animateFrom, fps, config: { damping: 18, stiffness: 150 } });
  const pad = Math.round(Math.min(h, width) * (bar ? 0.14 : 0.09));

  return (
    <div
      style={{
        position: "relative",
        width,
        height: h,
        borderRadius: r,
        boxSizing: "border-box",
        background: `linear-gradient(160deg, ${CHROME.cardFrom}, ${CHROME.cardTo})`,
        border: `2px solid ${a.line}`,
        boxShadow: active ? `0 0 ${h * 0.06}px ${a.glow}, 0 ${h * 0.03}px ${h * 0.06}px rgba(0,0,0,0.5)` : `0 ${h * 0.03}px ${h * 0.06}px rgba(0,0,0,0.5)`,
        overflow: "hidden",
        opacity: p,
        transform: `translateY(${(1 - p) * 26}px) scale(${0.96 + p * 0.04})`,
        fontFamily: FONTS.heading,
      }}
    >
      {/* 大号序号水印 */}
      {number != null && (bar || !icon) && (
        <div
          style={{
            position: "absolute",
            left: bar ? "auto" : "50%",
            right: bar ? pad : "auto",
            top: bar ? "50%" : h * 0.14,
            transform: bar ? "translateY(-50%)" : "translateX(-50%)",
            fontStyle: "italic",
            fontWeight: 900,
            fontSize: bar ? h * 0.5 : h * 0.19,
            lineHeight: 1,
            color: active ? "rgba(248,199,112,0.22)" : "rgba(255,255,255,0.1)",
            letterSpacing: -2,
          }}
        >
          {number}
        </div>
      )}

      {bar ? (
        // 横条：左侧中英双行
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: h * 0.04 }}>
          <div style={{ fontStyle: "italic", fontWeight: 900, fontSize: h * 0.34, color: CHROME.white, lineHeight: 1, textAlign: "center" }}>{title}</div>
          {subtitle && <div style={{ fontFamily: FONTS.accent, fontWeight: 400, fontSize: h * 0.12, letterSpacing: h * 0.03, color: "rgba(255,255,255,0.45)" }}>{subtitle.toUpperCase()}</div>}
        </div>
      ) : (
        // 竖卡：◇ / 图标 or 序号在上，标题中英在下，pill 收尾
        <div style={{ position: "absolute", inset: pad, display: "flex", flexDirection: "column", alignItems: "center" }}>
          {showOrn && <div style={{ marginTop: 2 }}><Ornament width={width * 0.55} /></div>}
          {icon && (
            <div style={{ marginTop: h * 0.07, width: width * 0.42, height: width * 0.42, borderRadius: "50%", border: `2.5px solid ${active ? CHROME.gold : "rgba(255,255,255,0.4)"}`, background: active ? "radial-gradient(circle, rgba(248,199,112,0.2), rgba(248,199,112,0.06))" : "rgba(255,255,255,0.07)", boxShadow: active ? "0 0 22px rgba(248,199,112,0.4), inset 0 0 18px rgba(248,199,112,0.15)" : "inset 0 0 14px rgba(255,255,255,0.06)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: width * 0.24, color: active ? CHROME.gold : "#fff", position: "relative", zIndex: 2 }}>
              {/* 有图标时，序号淡淡地垫在圆心 */}
              {number != null && (
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontStyle: "italic", fontWeight: 900, fontSize: width * 0.2, lineHeight: 1, letterSpacing: -2, color: active ? "rgba(248,199,112,0.16)" : "rgba(255,255,255,0.08)", zIndex: 0 }}>{number}</div>
              )}
              <span style={{ position: "relative", zIndex: 1 }}>{icon}</span>
            </div>
          )}
          <div style={{ marginTop: "auto", fontStyle: "italic", fontWeight: 900, fontSize: h * 0.1, color: active ? CHROME.goldText : "rgba(255,255,255,0.88)", textAlign: "center", lineHeight: 1.1 }}>{title}</div>
          {subtitle && <div style={{ marginTop: h * 0.025, fontFamily: FONTS.accent, fontWeight: 400, fontSize: h * 0.033, letterSpacing: h * 0.008, color: "rgba(255,255,255,0.42)", textAlign: "center", whiteSpace: "nowrap" }}>{subtitle.toUpperCase()}</div>}
          {pill && (
            <div style={{ marginTop: h * 0.05, padding: `${h * 0.02}px ${h * 0.05}px`, borderRadius: 10, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.14)", fontSize: h * 0.05, color: active ? CHROME.goldText : "#CBD3E6", fontFamily: FONTS.accent, fontWeight: 500 }}>{pill}</div>
          )}
        </div>
      )}

      {brackets && <CornerBrackets color={a.line} opacity={0.45} size={Math.min(h, width) * 0.075} inset={pad * 0.5} corners={["bl", "br"]} />}
    </div>
  );
};

export default ChromeCard;
