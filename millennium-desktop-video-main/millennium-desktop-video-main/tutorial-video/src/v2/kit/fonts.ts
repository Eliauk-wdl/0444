import { continueRender, delayRender, staticFile } from "remotion";

// 项目字体：分工见 library/fonts/README.md
// 使用前把 library/fonts/ 整个复制到 Remotion 项目的 public/fonts/（保留子目录）

type Face = { family: string; file: string; weight: string; format: string };

const FACES: Face[] = [
  { family: "MiSans Heavy", file: "fonts/misans/MiSans-Heavy.otf", weight: "100 900", format: "opentype" },
  { family: "Smiley Sans", file: "fonts/smiley-sans/SmileySans-Oblique.ttf.woff2", weight: "100 900", format: "woff2" },
];

// 历史资源保留，但不再拖慢当前 MiSans 标题和字幕的每次渲染。
const LEGACY_FACES: Face[] = [
  { family: "XuanZongTi", file: "fonts/xuanzongti/XuanZongTi-v0.1.otf", weight: "100 900", format: "opentype" },
  { family: "Alimama ShuHeiTi", file: "fonts/alimama-shuheiti/AlimamaShuHeiTi-Bold.woff2", weight: "100 900", format: "woff2" },
  { family: "HarmonyOS Sans", file: "fonts/harmonyos-sans/HarmonyOS_Sans_Thin.ttf", weight: "100", format: "truetype" },
  { family: "HarmonyOS Sans", file: "fonts/harmonyos-sans/HarmonyOS_Sans_Light.ttf", weight: "300", format: "truetype" },
  { family: "HarmonyOS Sans", file: "fonts/harmonyos-sans/HarmonyOS_Sans_Regular.ttf", weight: "400", format: "truetype" },
  { family: "HarmonyOS Sans", file: "fonts/harmonyos-sans/HarmonyOS_Sans_Medium.ttf", weight: "500", format: "truetype" },
];

// 单字重的字体把 weight 注册成 100–900 区间，任何 fontWeight 都直接用原字形，不会被浏览器伪加粗
const FALLBACK = `"PingFang SC", "Microsoft YaHei", sans-serif`;
export const FONTS = {
  display: `"MiSans Heavy", ${FALLBACK}`, // 大标题：大号粗体 MiSans
  heading: `"MiSans Heavy", ${FALLBACK}`, // 章节卡、卡片标题：粗体 MiSans
  subtitle: `"Smiley Sans", ${FALLBACK}`, // 口播字幕：得意黑
  accent: `"MiSans Heavy", "Helvetica Neue", Arial, sans-serif`, // 原有英文内容同用 MiSans，不自动添加英文装饰
};

const requested = new Set<string>();
// 默认只等待当前字体；历史场景可显式 loadFonts({legacy: true})，重复调用不会重复加载。
export const loadFonts = ({legacy = false}: {legacy?: boolean} = {}) => {
  if (typeof document === "undefined" || typeof FontFace === "undefined") return;
  const faces = (legacy ? [...FACES, ...LEGACY_FACES] : FACES).filter((face) => {
    const key = `${face.family}:${face.weight}`;
    if (requested.has(key)) return false;
    requested.add(key);
    return true;
  });
  if (!faces.length) return;
  const handle = delayRender("加载项目字体");
  Promise.all(
    faces.map((f) =>
      new FontFace(f.family, `url(${staticFile(f.file)}) format("${f.format}")`, { weight: f.weight })
        .load()
        .then((face) => document.fonts.add(face))
        .catch((err) => console.error(`字体加载失败：${f.file}`, err)),
    ),
  ).then(() => continueRender(handle));
};

loadFonts();
