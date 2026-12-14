import { useState } from "react";
import { BookMarked, ExternalLink, FileDown, X } from "lucide-react";
import { CITATIONS } from "../data/citations";
import { useAppSettings } from "../i18n/AppContext";
import type { XRayMetrics, XRayParams } from "../physics/xrayPhysics";
import { exportStudyGuidePdf } from "../utils/exportStudyPdf";

interface StudyGuideModalProps {
  open: boolean;
  onClose: () => void;
  params: XRayParams;
  metrics: XRayMetrics;
}

export function StudyGuideModal({ open, onClose, params, metrics }: StudyGuideModalProps) {
  const { lang } = useAppSettings();
  const [isExporting, setIsExporting] = useState(false);
  const [exportErr, setExportErr] = useState<string | null>(null);

  if (!open) return null;

  const isVi = lang === "vi";

  const handleExportPdf = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setExportErr(null);
    try {
      await exportStudyGuidePdf(params, metrics, lang);
    } catch (err: unknown) {
      setExportErr(
        err instanceof Error
          ? err.message
          : isVi
          ? "Không thể tạo file PDF. Vui lòng thử lại."
          : "Could not export PDF. Please try again."
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="study-guide-title"
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-5 py-3.5 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookMarked className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
            <h2 id="study-guide-title" className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isVi
                ? "Tài liệu học tập, Nguồn trích dẫn & Xuất PDF đầy đủ"
                : "Study Guide, Academic Citations & Full PDF Export"}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-60 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              {isExporting
                ? isVi
                  ? "Đang xuất PDF (4 trang A4)..."
                  : "Generating 4-page A4 PDF..."
                : isVi
                ? "Tải PDF đầy đủ (Lý thuyết + Công thức + Hình ảnh)"
                : "Download Full Study PDF"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              {isVi ? "Đóng" : "Close"}
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          {exportErr && (
            <div className="p-2.5 rounded bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 font-medium">
              {exportErr}
            </div>
          )}

          {/* Quick Preview of Included PDF Contents */}
          <div className="p-3.5 rounded-md bg-sky-50/70 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 space-y-1.5">
            <div className="font-semibold text-sky-900 dark:text-sky-200">
              {isVi ? "Nội dung gói trong file PDF xuất ra (4 trang A4):" : "Included inside the exported 4-page A4 PDF:"}
            </div>
            <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
              <li>
                {isVi
                  ? "Trang 1: Toàn bộ lý thuyết Phần II (Mục 1), chuỗi nhân quả X-quang, nguyên lý Anode quay 19° và ảnh chụp Detector kèm thông số mô phỏng hiện tại."
                  : "Page 1: Full Part II theory, causal imaging chain, 19° rotating anode physics, and live Detector radiograph snapshot."}
              </li>
              <li>
                {isVi
                  ? "Trang 2: Bảng 7 công thức Vật lý THPT – Y sinh (Ug, M, Wđ, λmin, Line Focus, Beer–Lambert, SF/SPR) thế số trực tiếp + ảnh chụp SGK Trang 1 & 2."
                  : "Page 2: Complete 7-formula table with live substituted values + Physics 12 textbook plates."}
              </li>
              <li>
                {isVi
                  ? "Trang 3: 6 sơ đồ minh họa kỹ thuật (Ống tia X, Line Focus, Bản đồ nhiệt Anode, Phổ X-quang, Tín hiệu có/không tán xạ)."
                  : "Page 3: 6 technical physics diagrams (X-ray tube, Line Focus, Focal track thermal map, X-ray spectrum, Detector scatter profile)."}
              </li>
              <li>
                {isVi
                  ? "Trang 4: Bảng nguồn trích dẫn chuẩn học thuật (tác giả, nhà xuất bản, số trang, số hình và liên kết gốc)."
                  : "Page 4: Full academic citations (authors, publishers, page/figure references, and source URLs)."}
              </li>
            </ul>
          </div>

          {/* Complete Bibliography */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 border-b border-slate-200 dark:border-slate-700 pb-1.5">
              {isVi
                ? "Danh mục nguồn trích dẫn, tác giả & số trang tham khảo chuẩn"
                : "Authoritative Citations, Authors & Page References"}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {CITATIONS.map((c, idx) => (
                <div
                  key={c.id}
                  className="p-3.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 space-y-1"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      [{idx + 1}] {isVi ? c.titleVi : c.titleEn}
                    </span>
                    {c.url && (
                      <a
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-600 dark:text-sky-400 hover:underline shrink-0 inline-flex items-center gap-0.5 text-[11px]"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <div className="text-[11px] font-medium text-sky-700 dark:text-sky-400">
                    {c.authors} · <span className="italic">{c.source}</span>
                  </div>
                  <div className="text-[11px] text-slate-700 dark:text-slate-300">
                    <strong>{isVi ? "Tham khảo tại:" : "Location:"}</strong>{" "}
                    {isVi ? c.locationVi : c.locationEn}
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    {isVi ? c.noteVi : c.noteEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
