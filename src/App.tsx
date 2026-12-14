import { useMemo, useState } from "react";
import { FileDown, Globe, Moon, Sun } from "lucide-react";
import { ComparisonCalculator } from "./components/ComparisonCalculator";
import { LayeredSvgStudio } from "./components/LayeredSvgStudio";
import { PresentationDefense } from "./components/PresentationDefense";
import { PresentationNotesModal } from "./components/PresentationNotesModal";
import { StudyGuideModal } from "./components/StudyGuideModal";
import { XRayLab3D } from "./components/XRayLab3D";
import { useAppSettings } from "./i18n/AppContext";
import { getCopy } from "./i18n/translations";
import {
  TEXTBOOK_PRESETS,
  computeXRayMetrics,
  sanitizeParams,
  type PresetKey,
  type XRayParams,
} from "./physics/xrayPhysics";

type WorkspaceTab = "lab3d" | "compare" | "svg" | "presentation";

export default function App() {
  const { lang, toggleLang, theme, toggleTheme } = useAppSettings();
  const copy = getCopy(lang);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("lab3d");
  const [activePreset, setActivePreset] = useState<PresetKey | null>("grid");
  const [params, setParams] = useState<XRayParams>(TEXTBOOK_PRESETS.grid.params);
  const [notesOpen, setNotesOpen] = useState(false);
  const [studyModalOpen, setStudyModalOpen] = useState(false);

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
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-slate-50 dark:bg-[#0b1220] text-slate-900 dark:text-slate-100 transition-colors">
      {/* RESPONSIVE 3-ZONE TOP BAR */}
      <header className="min-h-14 px-3 sm:px-5 py-1.5 sm:py-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 sm:gap-5 shrink-0 z-30">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab("lab3d");
          }}
          className="text-xs sm:text-sm md:text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          <span className="hidden sm:inline">{copy.brand}</span>
          <span className="sm:hidden">{copy.brandShort}</span>
        </a>

        {/* Zone 2: Scroll-safe Navigation Tabs across Mobile / Tablet / Laptop */}
        <nav className="order-3 lg:order-2 w-full lg:w-auto flex items-center gap-4 sm:gap-6 overflow-x-auto text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 border-t lg:border-t-0 border-slate-100 dark:border-slate-800 pt-1 lg:pt-0">
          {(
            [
              { id: "lab3d", label: copy.tabs.lab3d },
              { id: "compare", label: copy.tabs.compare },
              { id: "svg", label: copy.tabs.svg },
              { id: "presentation", label: copy.tabs.presentation },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? "text-sky-700 dark:text-sky-400 border-sky-600 dark:border-sky-400 font-semibold"
                  : "border-transparent hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Compact Theme, Language, Study PDF & Optimal Preset */}
        <div className="order-2 lg:order-3 flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleLang}
            title={lang === "vi" ? "Switch to English" : "Chuyển sang Tiếng Việt"}
            className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-semibold rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-sky-500 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span>{lang.toUpperCase()}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            title={theme === "dark" ? "Light Mode" : "Dark Mode"}
            aria-label={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
            className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-amber-300 hover:border-sky-500 cursor-pointer"
          >
            {theme === "dark" ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => setStudyModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/60 whitespace-nowrap cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{copy.actions.studyGuidePdf}</span>
            <span className="sm:hidden">PDF</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold text-white bg-slate-900 dark:bg-sky-600 rounded-md hover:bg-slate-800 dark:hover:bg-sky-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copy.actions.resetOptimal}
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
            onOpenStudyGuide={() => setStudyModalOpen(true)}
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
      <StudyGuideModal
        open={studyModalOpen}
        onClose={() => setStudyModalOpen(false)}
        params={params}
        metrics={metrics}
      />
    </div>
  );
}
