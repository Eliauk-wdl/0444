import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";

// 默认偏蓝黑底，叠加非常微弱的橙色、红色渐变；只把模糊光层降采样，文字保持原分辨率。
// theme="light" 保留旧浅色背景供明确需要的场景使用；原卡按自身规范保留背景。
// 规范见 library/ui-kit/README.md 第 3.1 节。

interface Blob {
  color: string;
  size: number; // 相对画面宽的比例
  x: number; // 基准位置 %（0–100）
  y: number;
  ax: number; // 漂移幅度 %
  ay: number;
  speed: number; // 越小越慢
  phase: number;
}

const BLOBS: Blob[] = [
  { color: "#8FE3D6", size: 0.7, x: 20, y: 25, ax: 8, ay: 6, speed: 0.011, phase: 0 },
  { color: "#F6D79A", size: 0.8, x: 78, y: 30, ax: 7, ay: 9, speed: 0.009, phase: 1.5 },
  { color: "#C9B6F2", size: 0.75, x: 35, y: 78, ax: 9, ay: 7, speed: 0.013, phase: 3 },
  { color: "#A9C8F5", size: 0.85, x: 82, y: 80, ax: 8, ay: 6, speed: 0.008, phase: 4.2 },
  { color: "#F7B9C6", size: 0.5, x: 55, y: 50, ax: 10, ay: 8, speed: 0.012, phase: 2.1 },
];

// 宽高各降为 1/10，模糊处理的像素量降为 1/100；保留逐帧漂移、扩散和 blur 参数。
const DiffuseGlow: React.FC<{ x: number; y: number; blur: number; opacity: number }> = ({x, y, blur, opacity}) => {
  const {width, height} = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  const w = Math.ceil(width * 1.4 / 10);
  const h = Math.ceil(height * 1.4 / 10);
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.filter = `blur(${Math.max(260, blur * 3) / 10}px)`;
    const aspect = (h * 0.65) / (w * 0.6);
    ctx.scale(1, aspect);
    const gradient = ctx.createRadialGradient(w * 0.68, h * 0.3 / aspect, 0, w * 0.68, h * 0.3 / aspect, w * 0.6);
    gradient.addColorStop(0, "#F07A1A");
    gradient.addColorStop(0.35, "rgba(240,122,26,0.4)");
    gradient.addColorStop(0.76, "rgba(240,122,26,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h / aspect);
    ctx.restore();
    ctx.save();
    ctx.filter = `blur(${Math.max(340, blur * 3.8) / 10}px)`;
    ctx.globalAlpha = 0.6;
    const redAspect = (h * 0.8) / (w * 0.68);
    ctx.scale(1, redAspect);
    const red = ctx.createRadialGradient(w * 0.22, h * 0.78 / redAspect, 0, w * 0.22, h * 0.78 / redAspect, w * 0.68);
    red.addColorStop(0, "#D63842");
    red.addColorStop(0.38, "rgba(214,56,66,0.38)");
    red.addColorStop(0.82, "rgba(214,56,66,0)");
    ctx.fillStyle = red;
    ctx.fillRect(0, 0, w, h / redAspect);
    ctx.restore();
  }, [w, h, blur]);
  return <canvas ref={ref} width={w} height={h} style={{position: "absolute", left: "-20%", top: "-20%", width: "140%", height: "140%", opacity: opacity * 0.22, transform: `translate(${x - 68}%, ${y - 30}%)`}} />;
};

export const FlowBg: React.FC<{ theme?: "dark" | "light"; blur?: number; opacity?: number; video?: React.ReactNode }> = ({ theme = "dark", blur = 90, opacity = 0.55, video }) => {
  const frame = useCurrentFrame();
  if (theme === "dark") {
    const x = 68 + Math.sin(frame * 0.012) * 6;
    const y = 30 + Math.cos(frame * 0.009) * 4;
    return (
      <AbsoluteFill style={{ backgroundColor: "#080B12", overflow: "hidden" }}>
        {video && <AbsoluteFill style={{ filter: `blur(${blur * 0.5}px)`, opacity: 0.08 }}>{video}</AbsoluteFill>}
        <AbsoluteFill style={{
          opacity,
          background: `radial-gradient(ellipse at ${x}% ${y}%, rgba(68,52,38,0.54) 0%, transparent 68%), radial-gradient(ellipse at 20% 85%, rgba(43,39,42,0.40) 0%, transparent 70%)`,
        }} />
        <DiffuseGlow x={x} y={y} blur={blur} opacity={opacity} />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: "linear-gradient(135deg, #EDEFF5 0%, #F4EFE8 55%, #EAEFF4 100%)", overflow: "hidden" }}>
      {video && <AbsoluteFill style={{ filter: `blur(${blur * 0.5}px)`, opacity: 0.22 }}>{video}</AbsoluteFill>}
      <AbsoluteFill style={{ filter: `blur(${blur}px)` }}>
        {BLOBS.map((b, i) => {
          const dx = Math.sin(frame * b.speed + b.phase) * b.ax;
          const dy = Math.cos(frame * b.speed * 0.8 + b.phase) * b.ay;
          const d = b.size * 100;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: `${b.x + dx - d / 2}%`,
                top: `${b.y + dy - d / 2}%`,
                width: `${d}%`,
                height: `${d}%`,
                borderRadius: "50%",
                background: `radial-gradient(circle, ${b.color} 0%, transparent 66%)`,
                opacity,
              }}
            />
          );
        })}
      </AbsoluteFill>
      {/* 柔和压角，让中心内容更聚焦 */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 52%, rgba(20,24,32,0.14) 100%)" }} />
    </AbsoluteFill>
  );
};

export default FlowBg;
