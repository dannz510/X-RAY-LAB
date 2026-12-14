import { useMemo, useState } from "react";
import { ComparisonCalculator } from "./components/ComparisonCalculator";
import { LayeredSvgStudio } from "./components/LayeredSvgStudio";
import { PresentationDefense } from "./components/PresentationDefense";
import { PresentationNotesModal } from "./components/PresentationNotesModal";
import { XRayLab3D } from "./components/XRayLab3D";
import {
  TEXTBOOK_PRESETS,
  computeXRayMetrics,
  sanitizeParams,
  type PresetKey,
  type XRayParams,
} from "./physics/xrayPhysics";

type WorkspaceTab = "lab3d" | "compare" | "svg" | "presentation";

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("lab3d");
  const [activePreset, setActivePreset] = useState<PresetKey | null>("grid");
  const [params, setParams] = useState<XRayParams>(TEXTBOOK_PRESETS.grid.params);
  const [notesOpen, setNotesOpen] = useState(false);

  const metrics = useMemo(() => computeXRayMetrics(params), [params]);

  const handleChangeParams = (updater: (prev: XRayParams) => XRayParams, clearPreset = true) => {
    setParams((prev) => sanitizeParams(updater(prev)));
    if (clearPreset) setActivePreset(null);
  };

  const handleSelectPreset = (key: PresetKey) => {
    setActivePreset(key);
    setParams(sanitizeParams(TEXTBOOK_PRESETS[key].params));
  };

  const handleReset = () => {
    setActivePreset("grid");
    setParams(sanitizeParams(TEXTBOOK_PRESETS.grid.params));
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-slate-50 text-slate-900">
      {/* 3-ZONE TOP BAR CONTRACT */}
      <header className="h-14 px-5 bg-white border-b border-slate-200 flex items-center justify-between gap-8 shrink-0 z-30">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab("lab3d");
          }}
          className="text-sm sm:text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          Vật Lý 12 · Quang Học X-Quang
        </a>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav className="flex items-center gap-6 overflow-x-auto text-xs sm:text-sm font-medium text-slate-600">
          {(
            [
              { id: "lab3d", label: "Mô phỏng 3D" },
              { id: "compare", label: "So sánh & Công thức" },
              { id: "svg", label: "Sơ đồ tách lớp SVG" },
              { id: "presentation", label: "Thuyết trình & Q&A" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? "text-sky-700 border-sky-600 font-semibold"
                  : "border-transparent hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Chuẩn chẩn đoán
          </button>
        </div>
      </header>

      {/* MAIN WORKSPACE */}
      <main className="flex-1 overflow-hidden">
        {activeTab === "lab3d" && (
          <XRayLab3D
            params={params}
            metrics={metrics}
            activePreset={activePreset}
            onChangeParams={handleChangeParams}
            onSelectPreset={handleSelectPreset}
            onReset={handleReset}
            onOpenNotes={() => setNotesOpen(true)}
          />
        )}

        {activeTab === "compare" && (
          <div className="h-full overflow-y-auto">
            <ComparisonCalculator params={params} metrics={metrics} />
          </div>
        )}

        {activeTab === "svg" && (
          <div className="h-full overflow-y-auto">
            <LayeredSvgStudio />
          </div>
        )}

        {activeTab === "presentation" && (
          <div className="h-full overflow-y-auto">
            <PresentationDefense />
          </div>
        )}
      </main>

      <PresentationNotesModal open={notesOpen} onClose={() => setNotesOpen(false)} />
    </div>
  );
}
