import { useEffect, useMemo, useState } from "react";
import DOMPurify from "dompurify";
import { ArrowDown, ArrowUp, Download, Eye, EyeOff, Sparkles } from "lucide-react";
import { useAppSettings } from "../i18n/AppContext";

interface SvgLayerItem {
  id: string;
  name: string;
  visible: boolean;
  strokeColor: string;
  fillColor: string;
}

interface TextItem {
  index: number;
  content: string;
}

interface PresetSchematic {
  id: string;
  title: string;
  subtitle: string;
  svg: string;
}

const PRESET_SCHEMATICS: PresetSchematic[] = [
  {
    id: "fig65",
    title: "Hình 6.5 · Quang hình học bóng nửa tối",
    subtitle: "Nguồn hẹp vs nguồn rộng và công thức Ug = s·(d2/d1)",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 460" width="800" height="460">
  <g id="layer-bg" data-layer-name="Khung nền và trục quang học">
    <rect x="0" y="0" width="800" height="460" fill="#ffffff" />
    <line x1="60" y1="230" x2="740" y2="230" stroke="#cbd5e1" stroke-width="1.5" stroke-dasharray="6 4" />
    <line x1="120" y1="385" x2="360" y2="385" stroke="#475569" stroke-width="1.5" />
    <line x1="360" y1="385" x2="660" y2="385" stroke="#0284c7" stroke-width="1.5" />
  </g>
  <g id="layer-rays" data-layer-name="Chùm tia biên quang hình">
    <polygon points="120,175 660,72 660,170" fill="#fef08a" fill-opacity="0.42" />
    <polygon points="120,285 660,290 660,388" fill="#fef08a" fill-opacity="0.42" />
    <line x1="120" y1="175" x2="660" y2="72" stroke="#d97706" stroke-width="2" />
    <line x1="120" y1="175" x2="660" y2="322" stroke="#d97706" stroke-width="2" />
    <line x1="120" y1="285" x2="660" y2="138" stroke="#d97706" stroke-width="2" />
    <line x1="120" y1="285" x2="660" y2="388" stroke="#d97706" stroke-width="2" />
  </g>
  <g id="layer-apparatus" data-layer-name="Nguồn phát s, Vật chắn và Bộ thu">
    <rect x="110" y="175" width="16" height="110" rx="4" fill="#ea580c" stroke="#9a3412" stroke-width="2" />
    <rect x="352" y="155" width="16" height="150" rx="2" fill="#0f172a" />
    <rect x="656" y="55" width="16" height="350" fill="#334155" />
    <rect x="652" y="138" width="10" height="184" fill="#1e293b" />
    <rect x="652" y="72" width="10" height="66" fill="#94a3b8" />
    <rect x="652" y="322" width="10" height="66" fill="#94a3b8" />
  </g>
  <g id="layer-labels" data-layer-name="Nhãn chú thích và công thức">
    <text x="118" y="155" text-anchor="middle" font-size="14" font-weight="600" fill="#9a3412" font-family="Plus Jakarta Sans, sans-serif">Tiêu điểm s</text>
    <text x="360" y="138" text-anchor="middle" font-size="14" font-weight="600" fill="#0f172a" font-family="Plus Jakarta Sans, sans-serif">Vật chắn</text>
    <text x="660" y="42" text-anchor="middle" font-size="14" font-weight="600" fill="#0f172a" font-family="Plus Jakarta Sans, sans-serif">Bộ thu tín hiệu</text>
    <text x="595" y="106" text-anchor="end" font-size="13" font-weight="600" fill="#475569" font-family="Plus Jakarta Sans, sans-serif">Bóng nửa tối (Ug)</text>
    <text x="595" y="235" text-anchor="end" font-size="14" font-weight="700" fill="#0f172a" font-family="Plus Jakarta Sans, sans-serif">Bóng tối</text>
    <text x="240" y="408" text-anchor="middle" font-size="14" font-weight="600" fill="#334155" font-family="JetBrains Mono, monospace">d1</text>
    <text x="510" y="408" text-anchor="middle" font-size="14" font-weight="600" fill="#0284c7" font-family="JetBrains Mono, monospace">d2</text>
    <text x="400" y="440" text-anchor="middle" font-size="16" font-weight="700" fill="#0284c7" font-family="JetBrains Mono, monospace">Ug = s · (d2 / d1)</text>
  </g>
</svg>`,
  },
  {
    id: "fig66",
    title: "Hình 6.6 · Tiêu điểm Anode & Chuẩn trực Chì",
    subtitle: "Thu hẹp chùm electron tới Anode vát nghiêng và cắt tia biên",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 460" width="800" height="460">
  <g id="layer-bg" data-layer-name="Nền và khung ống chân không">
    <rect x="0" y="0" width="800" height="460" fill="#ffffff" />
    <rect x="80" y="60" width="560" height="190" rx="80" fill="#f0f9ff" stroke="#0284c7" stroke-width="2" />
  </g>
  <g id="layer-anode" data-layer-name="Catot, Chùm electron và Anode nghiêng">
    <rect x="110" y="135" width="70" height="40" rx="4" fill="#334155" />
    <rect x="180" y="145" width="230" height="20" fill="#16a34a" fill-opacity="0.72" />
    <polygon points="390,90 570,90 570,220 460,220" fill="#64748b" stroke="#334155" stroke-width="2" />
    <line x1="395" y1="138" x2="435" y2="178" stroke="#f97316" stroke-width="8" stroke-linecap="round" />
  </g>
  <g id="layer-collimator" data-layer-name="Khẩu độ chuẩn trực Chì">
    <rect x="240" y="295" width="145" height="24" fill="#1e293b" />
    <rect x="445" y="295" width="145" height="24" fill="#1e293b" />
    <polygon points="408,162 426,162 445,425 385,425" fill="#fde047" fill-opacity="0.45" stroke="#d97706" stroke-width="1.5" />
  </g>
  <g id="layer-labels" data-layer-name="Nhãn thiết bị">
    <text x="145" y="122" text-anchor="middle" font-size="14" font-weight="600" fill="#0f172a" font-family="Plus Jakarta Sans, sans-serif">Catot</text>
    <text x="295" y="134" text-anchor="middle" font-size="14" font-weight="600" fill="#15803d" font-family="Plus Jakarta Sans, sans-serif">Chùm electron hẹp</text>
    <text x="515" y="148" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff" font-family="Plus Jakarta Sans, sans-serif">Anode vát nghiêng</text>
    <text x="312" y="284" text-anchor="middle" font-size="13" font-weight="600" fill="#1e293b" font-family="Plus Jakarta Sans, sans-serif">Tấm chì chuẩn trực</text>
    <text x="415" y="444" text-anchor="middle" font-size="15" font-weight="700" fill="#b45309" font-family="Plus Jakarta Sans, sans-serif">Chùm tia X hẹp, song song</text>
  </g>
</svg>`,
  },
  {
    id: "fig67",
    title: "Hình 6.7 · Tấm chống tán xạ Chì – Nhôm",
    subtitle: "Vách Chì (Z=82) chặn tia xiên; khe Nhôm (Z=13) truyền tia thẳng",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 460" width="800" height="460">
  <g id="layer-bg" data-layer-name="Nền và bộ thu tín hiệu">
    <rect x="0" y="0" width="800" height="460" fill="#ffffff" />
    <rect x="130" y="385" width="540" height="22" rx="3" fill="#0f172a" />
  </g>
  <g id="layer-phantom" data-layer-name="Cơ thể bệnh nhân">
    <ellipse cx="400" cy="145" rx="220" ry="44" fill="#fecdd3" fill-opacity="0.7" stroke="#e11d48" stroke-width="2" />
  </g>
  <g id="layer-grid" data-layer-name="Lưới Chì (Pb) xen kẽ Nhôm (Al)">
    <rect x="150" y="310" width="500" height="42" fill="#cbd5e1" stroke="#0284c7" stroke-width="1.5" />
    <rect x="175" y="310" width="14" height="42" fill="#1e293b" />
    <rect x="225" y="310" width="14" height="42" fill="#1e293b" />
    <rect x="275" y="310" width="14" height="42" fill="#1e293b" />
    <rect x="325" y="310" width="14" height="42" fill="#1e293b" />
    <rect x="375" y="310" width="14" height="42" fill="#1e293b" />
    <rect x="425" y="310" width="14" height="42" fill="#1e293b" />
    <rect x="475" y="310" width="14" height="42" fill="#1e293b" />
    <rect x="525" y="310" width="14" height="42" fill="#1e293b" />
    <rect x="575" y="310" width="14" height="42" fill="#1e293b" />
    <rect x="625" y="310" width="14" height="42" fill="#1e293b" />
  </g>
  <g id="layer-rays" data-layer-name="Tia thẳng sơ cấp & Tia tán xạ lệch góc">
    <line x1="205" y1="35" x2="205" y2="385" stroke="#eab308" stroke-width="3" />
    <line x1="305" y1="35" x2="305" y2="385" stroke="#eab308" stroke-width="3" />
    <line x1="405" y1="35" x2="405" y2="385" stroke="#eab308" stroke-width="3" />
    <line x1="505" y1="35" x2="505" y2="385" stroke="#eab308" stroke-width="3" />
    <line x1="605" y1="35" x2="605" y2="385" stroke="#eab308" stroke-width="3" />
    <line x1="255" y1="160" x2="328" y2="314" stroke="#dc2626" stroke-width="2.5" />
    <line x1="455" y1="165" x2="382" y2="314" stroke="#dc2626" stroke-width="2.5" />
    <line x1="535" y1="158" x2="582" y2="314" stroke="#dc2626" stroke-width="2.5" />
    <circle cx="328" cy="314" r="5" fill="#dc2626" />
    <circle cx="382" cy="314" r="5" fill="#dc2626" />
    <circle cx="582" cy="314" r="5" fill="#dc2626" />
  </g>
  <g id="layer-labels" data-layer-name="Nhãn chú thích">
    <text x="400" y="25" text-anchor="middle" font-size="15" font-weight="700" fill="#b45309" font-family="Plus Jakarta Sans, sans-serif">Chùm tia X chuẩn trực</text>
    <text x="400" y="149" text-anchor="middle" font-size="14" font-weight="600" fill="#9f1239" font-family="Plus Jakarta Sans, sans-serif">Cơ thể (Phát sinh tán xạ Compton)</text>
    <text x="670" y="245" text-anchor="start" font-size="13" font-weight="600" fill="#dc2626" font-family="Plus Jakarta Sans, sans-serif">Tia tán xạ bị vách Chì chặn</text>
    <text x="120" y="336" text-anchor="end" font-size="13" font-weight="600" fill="#0f172a" font-family="Plus Jakarta Sans, sans-serif">Tấm chống tán xạ</text>
    <text x="400" y="434" text-anchor="middle" font-size="14" font-weight="700" fill="#0f172a" font-family="Plus Jakarta Sans, sans-serif">Bộ thu tín hiệu (Chỉ nhận tia đi thẳng qua khe Nhôm)</text>
  </g>
</svg>`,
  },
];

function parseSvgDocument(rawSvg: string): {
  doc: Document | null;
  layers: SvgLayerItem[];
  texts: TextItem[];
} {
  const clean = DOMPurify.sanitize(rawSvg, { USE_PROFILES: { svg: true } });
  const parser = new DOMParser();
  const doc = parser.parseFromString(clean, "image/svg+xml");
  const svgEl = doc.querySelector("svg");
  if (!svgEl) return { doc: null, layers: [], texts: [] };

  const gEls = Array.from(svgEl.children).filter((el) => el.tagName.toLowerCase() === "g");
  const layers: SvgLayerItem[] = gEls.map((g, idx) => {
    const id = g.getAttribute("id") || `layer-${idx + 1}`;
    const name = g.getAttribute("data-layer-name") || id;
    const display = g.getAttribute("display");
    const firstShape = g.querySelector("rect, line, polygon, ellipse, circle, path, text");
    return {
      id,
      name,
      visible: display !== "none",
      strokeColor: firstShape?.getAttribute("stroke") || "#0f172a",
      fillColor: firstShape?.getAttribute("fill") || "#0284c7",
    };
  });

  const textEls = Array.from(svgEl.querySelectorAll("text"));
  const texts: TextItem[] = textEls.map((t, index) => ({
    index,
    content: t.textContent ?? "",
  }));

  return { doc, layers, texts };
}

export function LayeredSvgStudio() {
  const { lang } = useAppSettings();
  const isVi = lang === "vi";
  const [activeId, setActiveId] = useState<string>("fig65");
  const [svgXml, setSvgXml] = useState<string>(PRESET_SCHEMATICS[0].svg);
  const [aiPrompt, setAiPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const parsed = useMemo(() => parseSvgDocument(svgXml), [svgXml]);

  const sanitizedPreview = useMemo(
    () => DOMPurify.sanitize(svgXml, { USE_PROFILES: { svg: true } }),
    [svgXml]
  );

  useEffect(() => {
    const found = PRESET_SCHEMATICS.find((s) => s.id === activeId);
    if (found) setSvgXml(found.svg);
  }, [activeId]);

  const serializeDoc = (doc: Document) => {
    const serializer = new XMLSerializer();
    const raw = serializer.serializeToString(doc);
    setSvgXml(DOMPurify.sanitize(raw, { USE_PROFILES: { svg: true } }));
  };

  const toggleLayerVisibility = (layerId: string) => {
    if (!parsed.doc) return;
    const g = parsed.doc.getElementById(layerId);
    if (!g) return;
    if (g.getAttribute("display") === "none") {
      g.removeAttribute("display");
    } else {
      g.setAttribute("display", "none");
    }
    serializeDoc(parsed.doc);
  };

  const moveLayer = (index: number, dir: -1 | 1) => {
    if (!parsed.doc) return;
    const svgEl = parsed.doc.querySelector("svg");
    if (!svgEl) return;
    const gEls = Array.from(svgEl.children).filter((el) => el.tagName.toLowerCase() === "g");
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= gEls.length) return;
    const node = gEls[index];
    const refNode = gEls[targetIdx];
    if (dir === -1) {
      svgEl.insertBefore(node, refNode);
    } else {
      svgEl.insertBefore(refNode, node);
    }
    serializeDoc(parsed.doc);
  };

  const updateLayerColor = (layerId: string, prop: "stroke" | "fill", color: string) => {
    if (!parsed.doc) return;
    const g = parsed.doc.getElementById(layerId);
    if (!g) return;
    g.querySelectorAll("rect, line, polygon, ellipse, circle, path").forEach((el) => {
      if (prop === "stroke" && el.getAttribute("stroke") && el.getAttribute("stroke") !== "none") {
        el.setAttribute("stroke", color);
      }
      if (prop === "fill" && el.getAttribute("fill") && el.getAttribute("fill") !== "none") {
        el.setAttribute("fill", color);
      }
    });
    serializeDoc(parsed.doc);
  };

  const updateTextCopy = (textIndex: number, nextValue: string) => {
    if (!parsed.doc) return;
    const textEls = parsed.doc.querySelectorAll("text");
    const target = textEls[textIndex];
    if (!target) return;
    target.textContent = nextValue;
    serializeDoc(parsed.doc);
  };

  const exportSvg = () => {
    const blob = new Blob([sanitizedPreview], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `so-do-xquang-${activeId}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleGenerateCustomSvg = async () => {
    if (!aiPrompt.trim() || isGenerating) return;
    setIsGenerating(true);
    setGenError(null);
    try {
      const res = await fetch("/api/generate-diagram-svg", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể tạo sơ đồ SVG.");
      }
      const clean = DOMPurify.sanitize(data.svg, { USE_PROFILES: { svg: true } });
      setSvgXml(clean);
      setActiveId("custom");
    } catch (err: unknown) {
      setGenError(err instanceof Error ? err.message : "Đã xảy ra lỗi khi tạo SVG.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-3 sm:p-6 space-y-5">
      {/* Header & Preset Selector */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {isVi
              ? "Trình chỉnh sửa sơ đồ SVG tách lớp (Chèn trực tiếp vào Slide thuyết trình)"
              : "Layered SVG Schematic Studio (Export Directly to Slides)"}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            {isVi
              ? "Bật/tắt từng lớp <g>, đổi thứ tự lớp, sửa trực tiếp chữ nhãn <text>, đổi màu và xuất file .svg sắc nét mọi độ phân giải."
              : "Toggle individual <g> layers, reorder depth, edit <text> labels live, customize strokes, and export resolution-independent .svg."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PRESET_SCHEMATICS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveId(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                activeId === item.id
                  ? "bg-sky-600 border-sky-600 text-white"
                  : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-500"
              }`}
            >
              {item.title.split("·")[0].trim()}
            </button>
          ))}
          <button
            type="button"
            onClick={exportSvg}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-slate-900 dark:bg-sky-600 text-white hover:bg-slate-800 dark:hover:bg-sky-500 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {isVi ? "Xuất file .SVG" : "Export .SVG"}
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Live Sanitized SVG Canvas + AI Draft Input */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3 sm:p-4">
            <div
              className="w-full border border-slate-200 dark:border-slate-700 rounded bg-white overflow-hidden [&>svg]:w-full [&>svg]:h-auto [&>svg]:block"
              dangerouslySetInnerHTML={{ __html: sanitizedPreview }}
            />
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-2.5">
            <label htmlFor="ai-svg-prompt" className="block text-xs font-semibold text-slate-900 dark:text-slate-100">
              {isVi
                ? "Tạo sơ đồ SVG tách lớp tùy chỉnh từ mô tả"
                : "Generate Custom Layered SVG Schematic from Description"}
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="ai-svg-prompt"
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder={
                  isVi
                    ? "Ví dụ: Sơ đồ so sánh Anode cố định vs Anode quay tản nhiệt..."
                    : "Example: Compare stationary vs rotating anode thermal dissipation..."
                }
                className="flex-1 px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-600"
              />
              <button
                type="button"
                disabled={isGenerating || !aiPrompt.trim()}
                onClick={handleGenerateCustomSvg}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {isGenerating ? (isVi ? "Đang dựng lớp..." : "Generating...") : isVi ? "Tạo SVG" : "Generate SVG"}
              </button>
            </div>
            {genError && <p className="text-xs text-red-700 dark:text-red-400 font-medium">{genError}</p>}
          </div>
        </div>

        {/* Right: Layers & Live Text Copy Inspector */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2">
              {isVi ? "Quản lý lớp đồ họa (<g> Layers)" : "Layer Manager (<g> Groups)"}
            </h3>
            <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
              {parsed.layers.map((layer, idx) => (
                <div
                  key={layer.id}
                  className="flex items-center justify-between gap-2 p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleLayerVisibility(layer.id)}
                      title={layer.visible ? (isVi ? "Ẩn lớp" : "Hide layer") : isVi ? "Hiện lớp" : "Show layer"}
                      className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
                    >
                      {layer.visible ? (
                        <Eye className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </button>
                    <span
                      className={`truncate font-medium ${
                        layer.visible ? "text-slate-900 dark:text-slate-100" : "text-slate-400 line-through"
                      }`}
                    >
                      {layer.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      type="color"
                      aria-label={`Color of ${layer.name}`}
                      value={/^#[0-9a-f]{6}$/i.test(layer.strokeColor) ? layer.strokeColor : "#0284c7"}
                      onChange={(e) => updateLayerColor(layer.id, "stroke", e.target.value)}
                      className="w-5 h-5 rounded border border-slate-300 dark:border-slate-600 cursor-pointer p-0 bg-white"
                    />
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveLayer(idx, -1)}
                      title={isVi ? "Đưa lớp lên trước" : "Move up"}
                      className="p-1 rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === parsed.layers.length - 1}
                      onClick={() => moveLayer(idx, 1)}
                      title={isVi ? "Đưa lớp xuống sau" : "Move down"}
                      className="p-1 rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2">
              {isVi ? "Sửa trực tiếp nhãn chữ (<text>)" : "Edit <text> Labels Live"}
            </h3>
            <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
              {parsed.texts.map((item) => (
                <div key={item.index} className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-slate-400 w-5 shrink-0">#{item.index + 1}</span>
                  <input
                    type="text"
                    value={item.content}
                    onChange={(e) => updateTextCopy(item.index, e.target.value)}
                    className="flex-1 px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-700 focus:outline-none focus:border-sky-600"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
