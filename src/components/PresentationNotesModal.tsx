import { X } from "lucide-react";
import { useAppSettings } from "../i18n/AppContext";

interface PresentationNotesModalProps {
  open: boolean;
  onClose: () => void;
}

export function PresentationNotesModal({ open, onClose }: PresentationNotesModalProps) {
  const { lang } = useAppSettings();
  if (!open) return null;
  const isVi = lang === "vi";

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="notes-modal-title"
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-5 py-3.5 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-4">
          <h2 id="notes-modal-title" className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {isVi
              ? "Ghi chú thuyết trình nhanh · Phần II (Mục 1: Cải thiện độ sắc nét)"
              : "Presenter Cue Notes · Part II (Section 1: Improving X-Ray Sharpness)"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            {isVi ? "Đóng" : "Close"}
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <div className="p-4 rounded-md bg-sky-50/70 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800">
            <h3 className="text-sm font-semibold text-sky-900 dark:text-sky-200 mb-2">
              {isVi
                ? "Trả lời câu hỏi SGK: Nêu điều kiện để thu được hình ảnh sắc nét khi chụp X-quang?"
                : "Textbook Question: State the conditions for obtaining a sharp X-ray radiograph?"}
            </h3>
            <ol className="list-decimal pl-4 space-y-2 text-slate-800 dark:text-slate-200">
              <li>
                <strong>{isVi ? "Tạo chùm tia X song song và hẹp:" : "Generate a narrow, parallel X-ray beam:"}</strong>{" "}
                {isVi ? (
                  <>
                    Thu hẹp chùm electron đập vào vùng tiêu điểm nhỏ (<span className="font-mono">s</span> nhỏ) trên Anode (Hình 6.6), đồng thời điều chỉnh khẩu độ của các tấm chì tại cửa sổ thoát tia X để thu hẹp độ rộng chùm tia tới, giúp vùng bóng nửa tối <span className="font-mono">U<sub>g</sub> = s · (d<sub>2</sub>/d<sub>1</sub>)</span> nhỏ nhất (Hình 6.5).
                  </>
                ) : (
                  <>
                    Focus the electron beam onto a small Anode focal spot (<span className="font-mono">s</span>, Fig. 6.6) and narrow the lead collimator shutters at the tube port so geometric penumbra <span className="font-mono">U<sub>g</sub> = s · (d<sub>2</sub>/d<sub>1</sub>)</span> is minimized (Fig. 6.5).
                  </>
                )}
              </li>
              <li>
                <strong>{isVi ? "Loại bỏ các tia X tán xạ:" : "Eliminate Compton scattered X-rays:"}</strong>{" "}
                {isVi ? (
                  <>
                    Đặt <em>tấm chống tán xạ</em> (cấu tạo từ các lá Chì xen kẽ Nhôm) ngay phía trên bộ thu tín hiệu (Hình 6.7). Vách Chì (<span className="font-mono">Z = 82</span>) hấp thụ mạnh tia tán xạ đi lệch góc, chỉ cho các tia truyền thẳng xuyên qua khe Nhôm (<span className="font-mono">Z = 13</span>) tới bộ thu.
                  </>
                ) : (
                  <>
                    Place an <em>anti-scatter grid</em> (alternating Lead septa and Aluminum interspacers) directly above the detector (Fig. 6.7). High-Z Lead (<span className="font-mono">Z = 82</span>) absorbs oblique scattered photons while low-Z Aluminum (<span className="font-mono">Z = 13</span>) transmits straight primary rays.
                  </>
                )}
              </li>
            </ol>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
              <h4 className="font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                {isVi ? "Bẫy 1: Phân biệt 2 hệ thống Chì" : "Trap 1: Two Separate Lead Systems"}
              </h4>
              <p className="text-slate-600 dark:text-slate-300">
                {isVi ? (
                  <>
                    <strong>Khẩu độ chuẩn trực Chì</strong> đặt <em>trước bệnh nhân</em> (tại cửa sổ thoát ống tia X) để giới hạn bề rộng chùm tia tới. <strong>Tấm chống tán xạ Chì – Nhôm</strong> đặt <em>sau bệnh nhân</em> (ngay trên detector) để hấp thụ tia tán xạ sinh ra trong mô.
                  </>
                ) : (
                  <>
                    <strong>Lead collimator jaws</strong> sit <em>before the patient</em> to limit primary beam width. The <strong>Pb–Al anti-scatter grid</strong> sits <em>after the patient</em> above the detector to absorb scatter emitted by tissue.
                  </>
                )}
              </p>
            </div>
            <div className="p-3.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
              <h4 className="font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
                {isVi ? "Bẫy 2: Đánh đổi nhiệt tại Anode" : "Trap 2: Anode Thermal Trade-off"}
              </h4>
              <p className="text-slate-600 dark:text-slate-300">
                {isVi ? (
                  <>
                    Khoảng 99% động năng electron (<span className="font-mono">W<sub>đ</sub> = e|U|</span>) chuyển thành nhiệt. Nếu thu hẹp tiêu điểm quá mức sẽ làm nóng chảy bia Vonfram, nên máy thực tế dùng <strong>Anode quay</strong> và vát nghiêng mặt bia (~19°).
                  </>
                ) : (
                  <>
                    Roughly 99% of electron kinetic energy (<span className="font-mono">W<sub>k</sub> = e|U|</span>) turns into heat. Focusing too tightly melts Tungsten, solved by a <strong>rotating anode</strong> and ~19° beveled line-focus target.
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40">
            <h4 className="font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
              {isVi ? "Gợi ý trình tự thao tác khi thuyết trình trên lớp" : "Suggested Live Classroom Demo Sequence"}
            </h4>
            <p className="text-slate-600 dark:text-slate-300">
              {isVi ? (
                <>
                  Bấm Preset <strong>1. Nguồn rộng</strong> để cả lớp thấy vùng bóng nửa tối <span className="font-mono">U<sub>g</sub></span> lớn và ảnh mạch vành bị nhòe. Sau đó chuyển sang <strong>2. Nguồn hẹp</strong> để chứng minh biên ảnh sắc lại nhưng vẫn còn lớp nhiễu sương mù. Cuối cùng bấm <strong>3. Có lưới chống tán xạ</strong> (và xoay sang góc nhìn <em>Lưới Chì–Nhôm</em>) để thấy vách Chì chặn tia đỏ lệch hướng, ảnh Detector đạt chuẩn chẩn đoán.
                </>
              ) : (
                <>
                  Click Preset <strong>1. Wide Focal Spot</strong> to show large penumbra <span className="font-mono">U<sub>g</sub></span> and blurred coronary margins. Switch to <strong>2. Narrow Spot</strong> to show sharp geometric edges with remaining Compton haze. Finally select <strong>3. Anti-Scatter Grid</strong> (and switch camera to <em>Pb–Al Grid</em>) to demonstrate lead septa stopping scattered rays.
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
