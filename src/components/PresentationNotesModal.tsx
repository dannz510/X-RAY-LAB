import { X } from "lucide-react";

interface PresentationNotesModalProps {
  open: boolean;
  onClose: () => void;
}

export function PresentationNotesModal({ open, onClose }: PresentationNotesModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="notes-modal-title"
    >
      <div
        className="bg-white border border-slate-200 rounded-lg max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 id="notes-modal-title" className="text-sm font-semibold text-slate-900">
            Ghi chú thuyết trình nhanh · Phần II (Mục 1: Cải thiện độ sắc nét)
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Đóng
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs text-slate-700 leading-relaxed">
          <div className="p-4 rounded-md bg-sky-50/70 border border-sky-200">
            <h3 className="text-sm font-semibold text-sky-900 mb-2">
              Trả lời câu hỏi SGK: Nêu điều kiện để thu được hình ảnh sắc nét khi chụp X-quang?
            </h3>
            <ol className="list-decimal pl-4 space-y-2 text-slate-800">
              <li>
                <strong>Tạo chùm tia X song song và hẹp:</strong> Thu hẹp chùm electron đập vào vùng tiêu điểm nhỏ (<span className="font-mono">s</span> nhỏ) trên Anode (Hình 6.6), đồng thời điều chỉnh khẩu độ của các tấm chì tại cửa sổ thoát tia X để thu hẹp độ rộng chùm tia tới, giúp vùng bóng nửa tối <span className="font-mono">U<sub>g</sub> = s · (d<sub>2</sub>/d<sub>1</sub>)</span> nhỏ nhất (Hình 6.5).
              </li>
              <li>
                <strong>Loại bỏ các tia X tán xạ:</strong> Đặt <em>tấm chống tán xạ</em> (cấu tạo từ các lá Chì xen kẽ Nhôm) ngay phía trên bộ thu tín hiệu (Hình 6.7). Vách Chì (<span className="font-mono">Z = 82</span>) hấp thụ mạnh tia tán xạ đi lệch góc, chỉ cho các tia truyền thẳng xuyên qua khe Nhôm (<span className="font-mono">Z = 13</span>) tới bộ thu.
              </li>
            </ol>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-md border border-slate-200 bg-slate-50">
              <h4 className="font-semibold text-slate-900 mb-1.5">Bẫy 1: Phân biệt 2 hệ thống Chì</h4>
              <p className="text-slate-600">
                <strong>Khẩu độ chuẩn trực Chì</strong> đặt <em>trước bệnh nhân</em> (tại cửa sổ thoát ống tia X) để giới hạn bề rộng chùm tia tới. <strong>Tấm chống tán xạ Chì – Nhôm</strong> đặt <em>sau bệnh nhân</em> (ngay trên detector) để hấp thụ tia tán xạ sinh ra trong mô.
              </p>
            </div>
            <div className="p-3.5 rounded-md border border-slate-200 bg-slate-50">
              <h4 className="font-semibold text-slate-900 mb-1.5">Bẫy 2: Đánh đổi nhiệt tại Anode</h4>
              <p className="text-slate-600">
                Khoảng 99% động năng electron (<span className="font-mono">W<sub>đ</sub> = e|U|</span>) chuyển thành nhiệt. Nếu thu hẹp tiêu điểm quá mức sẽ làm nóng chảy bia Vonfram, nên máy thực tế dùng <strong>Anode quay</strong> và vát nghiêng mặt bia (~17°).
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-md border border-slate-200 bg-white">
            <h4 className="font-semibold text-slate-900 mb-1.5">Gợi ý trình tự thao tác khi thuyết trình trên lớp</h4>
            <p className="text-slate-600">
              Bấm Preset <strong>1. Nguồn rộng</strong> để cả lớp thấy vùng bóng nửa tối <span className="font-mono">U<sub>g</sub></span> lớn và ảnh mạch vành bị nhòe. Sau đó chuyển sang <strong>2. Nguồn hẹp</strong> để chứng minh biên ảnh sắc lại nhưng vẫn còn lớp nhiễu sương mù. Cuối cùng bấm <strong>3. Có lưới chống tán xạ</strong> (và xoay sang góc nhìn <em>Lưới Chì–Nhôm</em>) để thấy vách Chì chặn tia đỏ lệch hướng, ảnh Detector đạt chuẩn chẩn đoán.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
