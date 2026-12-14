import { useState } from "react";
import { CheckCircle2, ChevronDown, ChevronUp, Send, XCircle } from "lucide-react";
import { useAppSettings } from "../i18n/AppContext";

interface SlideItem {
  num: string;
  title: string;
  displayText: string;
  visualCue: string;
  script: string;
}

const SLIDE_DECK: SlideItem[] = [
  {
    num: "Slide 01",
    title: "Tại sao ảnh X-quang cần sắc nét?",
    displayText: "Chẩn đoán vi cấu trúc (mạch vành) · Hai trụ cột: Độ sắc nét & Độ tương phản · Mục tiêu: Giảm nhòe biên, loại nhiễu.",
    visualCue: "Ảnh động mạch vành (Hình 6.4) zoom cận một nhánh mạch nhỏ.",
    script:
      "Quan sát mạng lưới động mạch vành chỉ vài milimet này. Nếu biên ảnh nhòe đi 1 mm, bác sĩ có thể bỏ sót một điểm hẹp nguy hiểm. Để ảnh đạt chuẩn, vật lý y sinh giải quyết 2 bài toán: độ sắc nét và độ tương phản. Nhóm mình tập trung phân tích cơ chế tạo độ sắc nét.",
  },
  {
    num: "Slide 02",
    title: "Gốc rễ độ nhòe: Bóng nửa tối",
    displayText: "Tia X truyền thẳng → tạo bóng tối & bóng nửa tối · Công thức: Ug = s · (d2 / d1) · Nguồn càng hẹp (s nhỏ) → ảnh càng nét.",
    visualCue: "Mô phỏng 3D góc nhìn Quang hình (H.6.5) chuyển giữa Preset 1 (Nguồn rộng) và Preset 2 (Nguồn hẹp).",
    script:
      "Về bản chất quang hình học, vùng nhòe biên chính là vùng bóng nửa tối. Từ Hình 6.5, khi kích thước nguồn phát s thu nhỏ, dải giao thoa của các tia biên co lại, giúp đường biên vật thể sắc nét hơn hẳn.",
  },
  {
    num: "Slide 03",
    title: "Tạo chùm tia hẹp ngay từ nguồn phát",
    displayText: "Tiêu điểm Anode: Chùm electron hẹp → vùng phát tia X nhỏ · Cửa sổ chuẩn trực: Tấm chì giới hạn độ rộng chùm tia.",
    visualCue: "Góc nhìn Cận cảnh Anode quay (H.6.6) kết hợp bật/tắt Khẩu độ chuẩn trực Chì.",
    script:
      "Áp dụng nguyên lý nguồn hẹp vào ống tia X: ta hội tụ chùm electron đập vào vùng diện tích thật nhỏ trên Anode vát nghiêng, kết hợp hệ tấm chì ở cửa sổ thoát để giới hạn trường chiếu và cắt bỏ các tia rìa phân kỳ mạnh, giúp chùm tia X hữu ích hẹp và định hướng hơn.",
  },
  {
    num: "Slide 04",
    title: "Chặn tia tán xạ bằng lưới Chì – Nhôm",
    displayText: "Cơ thể làm tia X tán xạ lệch hướng → gây mờ nhiễu · Tấm chống tán xạ: Vách Chì chặn tia xiên; khe Nhôm cho tia thẳng đi qua.",
    visualCue: "Góc nhìn Lưới Chì–Nhôm (H.6.7) chuyển giữa Preset 2 (Chưa có lưới) và Preset 3 (Có lưới).",
    script:
      "Dù chùm tia tới đã chuẩn trực, khi xuyên qua cơ thể, một phần tia X vẫn bị tán xạ lệch hướng. Ngay trước bộ thu, người ta đặt tấm chống tán xạ gồm các vách chì xen kẽ nhôm: vách chì chặn đứng các tia đi xiên góc, chỉ cho tia đi thẳng mang tín hiệu đúng đi qua.",
  },
  {
    num: "Slide 05",
    title: "Tổng kết điều kiện thu ảnh sắc nét",
    displayText: "1. Chùm tia tới hẹp, song song (tiêu điểm nhỏ + chuẩn trực chì) · 2. Loại bỏ tia tán xạ (tấm chống tán xạ Chì – Nhôm).",
    visualCue: "Ảnh Detector 2D đạt chuẩn sắc nét hoàn chỉnh.",
    script:
      "Tóm lại, câu trả lời trọn vẹn cho câu hỏi cuối mục 1 gồm đúng 2 điều kiện: một là tạo chùm tia tới hẹp và song song; hai là hấp thụ triệt để tia X tán xạ trước khi chạm tới bộ thu tín hiệu.",
  },
];

const QA_BANK = [
  {
    q: "Nêu điều kiện để thu được hình ảnh sắc nét khi chụp X-quang?",
    a: "Gồm 2 điều kiện: (1) Tạo chùm tia X song song, hẹp bằng cách thu hẹp chùm electron tới tiêu điểm nhỏ trên Anode và điều chỉnh khẩu độ tấm chì tại cửa sổ thoát nhằm giảm bóng nửa tối Ug = s·(d2/d1); (2) Đặt tấm chống tán xạ gồm các lá chì xen kẽ nhôm ngay trên bộ thu để hấp thụ tia X tán xạ lệch hướng.",
  },
  {
    q: "Tại sao không làm tiêu điểm Anode nhỏ như một điểm toán học để ảnh nét tuyệt đối?",
    a: "Vì khoảng 99% động năng chùm electron (Wđ = e|U|) chuyển thành nhiệt tại Anode. Nếu diện tích va chạm quá nhỏ, mật độ nhiệt tăng vọt sẽ làm nóng chảy bia kim loại. Kỹ thuật khắc phục là dùng Anode quay và vát nghiêng mặt Anode (nguyên lý tiêu điểm đường) để vừa tản nhiệt trên diện tích rộng, vừa tạo hình chiếu tia X hẹp.",
  },
  {
    q: "Trong tấm chống tán xạ, tại sao phải xen kẽ nhôm mà không để khe rỗng không khí?",
    a: "Các lá chì rất mỏng và xếp sát nhau nên cần vật liệu cứng để giữ cố định khoảng cách hình học chính xác. Nhôm có số hiệu nguyên tử thấp (Z=13), nhẹ, bền cơ học và hệ số hấp thụ tia X nhỏ nên làm giá đỡ tối ưu mà không cản trở tia truyền thẳng.",
  },
  {
    q: "Ngoài yếu tố của máy X-quang, bệnh nhân cử động có làm giảm độ sắc nét không?",
    a: "Có. Sự dịch chuyển của cơ quan trong thời gian phơi sáng cũng tạo ra vùng nhòe biên tương tự bóng nửa tối (gọi là nhòe do chuyển động). Vì vậy khi chụp X-quang tim phổi hay mạch vành, bệnh nhân được yêu cầu nín thở vài giây.",
  },
  {
    q: "Hình 6.4 chụp động mạch vành có phải chỉ cần chùm tia hẹp là thấy rõ mạch máu không?",
    a: "Chùm tia hẹp giúp sắc nét (thấy rõ đường biên), nhưng vì mạch máu và cơ tim đều là mô mềm có hệ số hấp thụ tia X gần nhau nên thực tế lâm sàng phải bơm thêm thuốc cản quang (chứa Iod, Z=53) để tăng độ tương phản — đây chính là cầu nối sang Mục 2 của bài.",
  },
];

interface DecisionResult {
  answers: {
    mentions_narrow_beam?: { type: "noul"; noul: number; confidence: number };
    mentions_antiscatter?: { type: "noul"; noul: number; confidence: number };
    avoids_physics_traps?: { type: "noul"; noul: number; confidence: number };
    rubric_tier?: {
      type: "score";
      score: number;
      confidence: number;
      legend: Record<string, string>;
      probabilities: Record<string, number>;
    };
  };
  rubricLabels: string[];
}

const MINI_LAB_QUIZ = [
  {
    q: "Câu 1. Bạn giảm tiêu điểm Anode từ 4 mm xuống 2 mm, giữ nguyên d₁ và d₂. Điều gì xảy ra?",
    options: [
      "Độ nhòe hình học giảm một nửa",
      "Độ nhòe tăng gấp đôi",
      "Độ phóng đại tăng gấp đôi",
    ],
    correctIdx: 0,
    explain: "Theo Ug = s·(d₂/d₁), Ug tỉ lệ thuận tuyến tính với s nên giảm s một nửa làm Ug giảm một nửa, trong khi M = (d₁+d₂)/d₁ không đổi.",
  },
  {
    q: "Câu 2. Bạn tăng khoảng cách vật – bộ thu (d₂) từ 10 cm lên 20 cm, giữ d₁ và s không đổi.",
    options: [
      "Độ nhòe giảm một nửa",
      "Độ nhòe tăng gấp đôi",
      "Độ nhòe không đổi",
    ],
    correctIdx: 1,
    explain: "Ug = s·(d₂/d₁) tỉ lệ thuận với d₂, đồng thời độ phóng đại M = (d₁+d₂)/d₁ cũng tăng lên.",
  },
  {
    q: "Câu 3. Tại sao phải sử dụng Anode quay?",
    options: [
      "Làm tia X truyền nhanh hơn",
      "Phân bố nhiệt trên vệt tiêu điểm tròn lớn hơn",
      "Làm tia X song song tuyệt đối",
    ],
    correctIdx: 1,
    explain: "Khoảng 99% động năng electron biến thành nhiệt; đĩa quay 360° phân tán nhiệt dọc theo vành tiêu điểm (focal track) mà vẫn giữ tiêu điểm hữu hiệu nhỏ nét.",
  },
  {
    q: "Câu 4. Bật lưới Chì – Nhôm (Pb–Al) chủ yếu nhằm mục đích gì?",
    options: [
      "Tăng kích thước tiêu điểm",
      "Chặn phần lớn tia X tán xạ lệch hướng",
      "Tăng độ phóng đại",
    ],
    correctIdx: 1,
    explain: "Các lá Chì (Z=82) hấp thụ tia tán xạ đi xiên góc, giữ lại tia sơ cấp đi thẳng qua khe Nhôm (Z=13) để giảm sương mù nhiễu và tăng độ tương phản.",
  },
];

export function PresentationDefense() {
  const { lang } = useAppSettings();
  const isVi = lang === "vi";
  const [openQaIdx, setOpenQaIdx] = useState<number | null>(0);
  const [selectedQuestion, setSelectedQuestion] = useState(QA_BANK[0].q);
  const [userAnswer, setUserAnswer] = useState("");
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [evalResult, setEvalResult] = useState<DecisionResult | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizChecked, setQuizChecked] = useState(false);

  const handleEvaluate = async () => {
    if (!userAnswer.trim() || isEvaluating) return;
    setIsEvaluating(true);
    setEvalError(null);
    try {
      const res = await fetch("/api/evaluate-answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: selectedQuestion,
          answer: userAnswer,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể chấm điểm câu trả lời.");
      }
      setEvalResult(data as DecisionResult);
    } catch (err: unknown) {
      setEvalError(err instanceof Error ? err.message : "Lỗi kết nối máy chủ.");
    } finally {
      setIsEvaluating(false);
    }
  };

  const tierScore = evalResult?.answers.rubric_tier?.score ?? 0;
  const roundedTier = Math.round(tierScore);
  const tierLabelsVi = [
    "Mức 0 · Chưa đạt (Thiếu ý cốt lõi hoặc nhầm bản chất)",
    "Mức 1 · Đạt một phần (Mới nêu được 1 trong 2 điều kiện)",
    "Mức 2 · Chuẩn SGK (Đủ 2 điều kiện, chính xác)",
    "Mức 3 · Xuất sắc & Sâu sắc (Đủ 2 điều kiện + giải thích vật lý)",
  ];

  return (
    <div className="max-w-6xl mx-auto p-3 sm:p-6 space-y-6">
      {/* 1. SLIDE-BY-SLIDE PRESENTATION SCRIPT */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 sm:p-5 space-y-4">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {isVi
              ? "Kịch bản thuyết trình trọn vẹn · Phần II (Mục 1: Cải thiện độ sắc nét)"
              : "Complete 5-Slide Presentation Script · Part II (Improving Sharpness)"}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            {isVi
              ? "5 slide cô đọng kết hợp trực tiếp với các góc nhìn và kịch bản mô phỏng 3D trong bài trình bày trên lớp."
              : "5 structured presentation slides paired with live 3D camera angles and textbook presets."}
          </p>
        </div>

        <div className="space-y-3">
          {SLIDE_DECK.map((slide) => (
            <div key={slide.num} className="p-3.5 sm:p-4 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 grid grid-cols-1 lg:grid-cols-12 gap-3">
              <div className="lg:col-span-4 space-y-1">
                <div className="text-xs font-mono font-semibold text-sky-700 dark:text-sky-400">{slide.num}</div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{slide.title}</div>
                <div className="text-xs text-slate-600 dark:text-slate-400">{slide.displayText}</div>
              </div>
              <div className="lg:col-span-3 text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded p-2.5">
                <span className="font-semibold text-slate-900 dark:text-slate-100 block mb-1">
                  {isVi ? "Thao tác trực quan:" : "Live Visual Cue:"}
                </span>
                {slide.visualCue}
              </div>
              <div className="lg:col-span-5 text-xs text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded p-2.5 leading-relaxed">
                <span className="font-semibold text-slate-900 dark:text-slate-100 block mb-1">
                  {isVi ? "Lời dẫn thuyết trình:" : "Presenter Script:"}
                </span>
                “{slide.script}”
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. CALIBRATED Q&A EVALUATOR */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 sm:p-5 space-y-4">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {isVi ? "Kiểm tra & Chấm điểm câu trả lời phản biện (Rubric Vật lý 12)" : "Q&A Defense Evaluator (Physics 12 Rubric)"}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            {isVi
              ? "Nhập phần trả lời của bạn để đánh giá tự động theo 4 tiêu chí chuẩn SGK."
              : "Type your oral defense answer to score against the 4-tier Physics 12 rubric."}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-3">
            <div>
              <label htmlFor="qa-select" className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                {isVi ? "Chọn câu hỏi phản biện" : "Select Defense Question"}
              </label>
              <select
                id="qa-select"
                value={selectedQuestion}
                onChange={(e) => {
                  setSelectedQuestion(e.target.value);
                  setEvalResult(null);
                }}
                className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-600"
              >
                {QA_BANK.map((item) => (
                  <option key={item.q} value={item.q}>
                    {item.q}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="qa-answer" className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                {isVi ? "Câu trả lời của bạn" : "Your Answer"}
              </label>
              <textarea
                id="qa-answer"
                rows={4}
                value={userAnswer}
                onChange={(e) => setUserAnswer(e.target.value)}
                placeholder="Ví dụ: Để thu ảnh sắc nét cần tạo chùm tia X song song, hẹp (tiêu điểm s nhỏ + khẩu độ chì) để giảm bóng nửa tối Ug, đồng thời dùng tấm chống tán xạ Chì-Nhôm chặn tia tán xạ..."
                className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-600 leading-relaxed"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={isEvaluating || userAnswer.trim().length < 5}
                onClick={handleEvaluate}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {isEvaluating
                  ? isVi ? "Đang chấm theo Rubric..." : "Grading..."
                  : isVi ? "Chấm điểm & Kiểm tra bẫy" : "Grade Answer"}
              </button>

              {evalError && <span className="text-xs text-red-700 dark:text-red-400 font-medium">{evalError}</span>}
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-md p-4 space-y-3">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 border-b border-slate-200 dark:border-slate-700 pb-2">
              {isVi ? "Kết quả đánh giá theo Rubric" : "Rubric Evaluation Result"}
            </h3>

            {!evalResult ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {isVi
                  ? "Hãy nhập câu trả lời và bấm nút chấm điểm để xem mức độ đáp ứng từng tiêu chí vật lý (độ chính xác chùm tia hẹp, lưới Chì–Nhôm và kiểm tra bẫy nhầm lẫn)."
                  : "Enter your answer and click Grade Answer to evaluate narrow-beam reasoning, Pb–Al grid concepts, and physics misconceptions."}
              </p>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="p-2.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{isVi ? "Xếp loại tổng thể" : "Overall Tier"}</div>
                  <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    {tierLabelsVi[roundedTier] ?? tierLabelsVi[0]}
                  </div>
                  <div className="font-mono text-[11px] text-sky-700 dark:text-sky-400 tabular-nums mt-1">
                    {isVi ? "Điểm kỳ vọng:" : "Expected Score:"} {tierScore.toFixed(2)} / 3.00 ·{" "}
                    {Math.round((evalResult.answers.rubric_tier?.confidence ?? 0) * 100)}%
                  </div>
                </div>

                {[
                  {
                    key: "mentions_narrow_beam" as const,
                    label: isVi ? "Nêu được chùm tia hẹp / tiêu điểm nhỏ / chuẩn trực" : "Mentions narrow beam / focal spot / collimation",
                  },
                  {
                    key: "mentions_antiscatter" as const,
                    label: isVi ? "Nêu được tấm chống tán xạ Chì – Nhôm lọc tia lệch góc" : "Mentions Pb–Al anti-scatter grid filtering",
                  },
                  {
                    key: "avoids_physics_traps" as const,
                    label: isVi ? "Không mắc bẫy nhầm lẫn (e⁻ vs tia X, 2 hệ Chì)" : "Free of physics misconceptions",
                  },
                ].map((chk) => {
                  const ans = evalResult.answers[chk.key];
                  const passed = (ans?.noul ?? 0) >= 0.5;
                  return (
                    <div key={chk.key} className="flex items-center justify-between gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2.5 py-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {passed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                        )}
                        <span className="text-slate-800 dark:text-slate-200">{chk.label}</span>
                      </div>
                      <span className="font-mono font-semibold tabular-nums text-[11px] text-slate-600 dark:text-slate-400 shrink-0">
                        {Math.round((ans?.noul ?? 0) * 100)}%
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. 5 MODEL Q&A CARDS */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 sm:p-5 space-y-3">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2.5">
          {isVi ? "Bộ 5 câu hỏi Q&A dự kiến & Đáp án chuẩn (< 45 giây)" : "5 Expected Q&A Defense Questions & Model Answers"}
        </h2>
        <div className="space-y-2">
          {QA_BANK.map((item, idx) => {
            const isOpen = openQaIdx === idx;
            return (
              <div key={item.q} className="border border-slate-200 dark:border-slate-700 rounded-md overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenQaIdx(isOpen ? null : idx)}
                  className="w-full px-4 py-3 text-left bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {isVi ? `Câu ${idx + 1}:` : `Q${idx + 1}:`} {item.q}
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. INTERACTIVE MINI LAB SELF-CHECK */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {isVi ? "Mini Lab – X-quang (Kiểm tra nhanh 4 tình huống thực tế)" : "Mini Lab – X-Ray Quick Self-Check (4 Scenarios)"}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {isVi
                ? "Đối chiếu trực tiếp chuỗi nhân quả Đầu vào → Cơ chế vật lý → Hệ quả ảnh."
                : "Verify the causal chain: Parameter Change → Physical Mechanism → Image Outcome."}
            </p>
          </div>
          <div className="text-xs font-mono font-semibold text-sky-700 dark:text-sky-400 tabular-nums">
            {quizChecked
              ? `${MINI_LAB_QUIZ.filter((q, i) => quizAnswers[i] === q.correctIdx).length}/${MINI_LAB_QUIZ.length} ${isVi ? "câu đúng" : "correct"}`
              : `${Object.keys(quizAnswers).length}/${MINI_LAB_QUIZ.length} ${isVi ? "câu đã chọn" : "selected"}`}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {MINI_LAB_QUIZ.map((item, qIdx) => {
            const picked = quizAnswers[qIdx];
            return (
              <div key={item.q} className="p-3.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 space-y-2.5">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-snug">{item.q}</div>
                <div className="space-y-1.5">
                  {item.options.map((opt, oIdx) => {
                    const isPicked = picked === oIdx;
                    const isCorrect = oIdx === item.correctIdx;
                    let cls =
                      "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-sky-500";
                    if (quizChecked) {
                      if (isCorrect)
                        cls = "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 font-semibold";
                      else if (isPicked)
                        cls = "bg-red-50 dark:bg-red-950/60 border-red-300 dark:border-red-800 text-red-800 dark:text-red-300";
                    } else if (isPicked) {
                      cls = "bg-sky-50 dark:bg-sky-950/60 border-sky-500 text-sky-900 dark:text-sky-200 font-semibold";
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }));
                          setQuizChecked(false);
                        }}
                        className={`w-full text-left px-3 py-1.5 rounded border text-xs transition-colors cursor-pointer ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {quizChecked && (
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed pt-1 border-t border-slate-200 dark:border-slate-700">
                    {item.explain}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setQuizChecked(true)}
            className="px-4 py-2 rounded-md text-xs font-semibold bg-slate-900 dark:bg-sky-600 text-white hover:bg-slate-800 dark:hover:bg-sky-500 cursor-pointer"
          >
            {isVi ? "Kiểm tra kết quả" : "Check Answers"}
          </button>
          {quizChecked && (
            <button
              type="button"
              onClick={() => {
                setQuizAnswers({});
                setQuizChecked(false);
              }}
              className="px-3 py-2 rounded-md text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              {isVi ? "Làm lại" : "Reset"}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
