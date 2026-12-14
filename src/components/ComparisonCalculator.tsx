import { useMemo, useState } from "react";
import { BookMarked, ExternalLink } from "lucide-react";
import { CITATIONS } from "../data/citations";
import { useAppSettings } from "../i18n/AppContext";
import {
  TEXTBOOK_PRESETS,
  computeXRayMetrics,
  type XRayMetrics,
  type XRayParams,
} from "../physics/xrayPhysics";
import { DetectorCanvas } from "./DetectorCanvas";

interface ComparisonCalculatorProps {
  params: XRayParams;
  metrics: XRayMetrics;
}

function buildDetectorSignalPaths(m: XRayMetrics) {
  const rampPx = Math.max(4, Math.min(86, m.totalBlurMm * 48));
  const halfVesselPx = 66;
  const maxRef = 1.65;

  const toY = (val: number) => Math.max(20, Math.min(220, 220 - (val / maxRef) * 185));

  const yScatter = toY(m.scatterSignal);
  const scatterLine = `M20,${yScatter.toFixed(1)} L540,${yScatter.toFixed(1)}`;

  const primaryPts: string[] = [];
  const totalPts: string[] = [];

  for (let x = 20; x <= 540; x += 4) {
    const dist = Math.abs(x - 280);
    const t = Math.max(0, Math.min(1, (dist - (halfVesselPx - rampPx / 2)) / rampPx));
    const smoothT = t * t * (3 - 2 * t);

    const ip = m.primaryVesselSignal + (m.primarySoftSignal - m.primaryVesselSignal) * smoothT;
    const it = ip + m.scatterSignal;

    primaryPts.push(`${x === 20 ? "M" : "L"}${x.toFixed(1)},${toY(ip).toFixed(1)}`);
    totalPts.push(`${x === 20 ? "M" : "L"}${x.toFixed(1)},${toY(it).toFixed(1)}`);
  }

  return {
    primaryPath: primaryPts.join(" "),
    scatterPath: scatterLine,
    totalPath: totalPts.join(" "),
  };
}

function buildXRaySpectrumPath(U: number, mA: number) {
  const maxKeV = 130;
  const xOf = (e: number) => 36 + (e / maxKeV) * 484;
  const fluxScale = mA / 200;
  const peakMax = 120 * 1.25;

  const pts: string[] = [`M${xOf(0).toFixed(1)},210`];
  for (let e = 2; e <= maxKeV; e += 2) {
    if (e >= U) {
      pts.push(`L${xOf(e).toFixed(1)},210`);
      continue;
    }
    const filtration = 1 - Math.exp(-Math.pow(Math.max(0, e - 8) / 14, 1.8));
    let intensity = fluxScale * (U - e) * filtration * 0.95;

    if (U >= 69.5) {
      const kScale = fluxScale * Math.pow((U - 69.5) / 50, 1.1) * 95;
      intensity += kScale * Math.exp(-Math.pow((e - 59.3) / 1.4, 2));
      intensity += 0.42 * kScale * Math.exp(-Math.pow((e - 67.2) / 1.4, 2));
    }

    const y = Math.max(22, 210 - (intensity / peakMax) * 165);
    pts.push(`L${xOf(e).toFixed(1)},${y.toFixed(1)}`);
  }

  return {
    path: `${pts.join(" ")} L${xOf(maxKeV).toFixed(1)},210 Z`,
    cutoffX: xOf(U),
    effX: xOf(0.48 * U),
  };
}

function buildAnodeThermalPath(anodeRotating: boolean, peakTempC: number) {
  const maxTemp = 3800;
  const xOf = (deg: number) => 36 + (deg / 360) * 484;
  const yOf = (temp: number) => Math.max(20, Math.min(210, 210 - (temp / maxTemp) * 185));

  const pts: string[] = [];
  for (let deg = 0; deg <= 360; deg += 4) {
    const distFromBeam = Math.min(Math.abs(deg - 180), 360 - Math.abs(deg - 180));
    let temp: number;
    if (anodeRotating) {
      const baseRing = Math.min(peakTempC * 0.62, 680);
      const tail = (peakTempC - baseRing) * Math.exp(-distFromBeam / 28);
      temp = baseRing + tail;
    } else {
      const baseCool = 320;
      const spike = (peakTempC - baseCool) * Math.exp(-Math.pow(distFromBeam / 14, 2));
      temp = baseCool + spike;
    }
    pts.push(`${deg === 0 ? "M" : "L"}${xOf(deg).toFixed(1)},${yOf(temp).toFixed(1)}`);
  }

  return {
    path: pts.join(" "),
    meltY: yOf(3422),
    peakY: yOf(peakTempC),
  };
}

export function ComparisonCalculator({ params, metrics }: ComparisonCalculatorProps) {
  const { lang, theme } = useAppSettings();
  const isVi = lang === "vi";
  const isDark = theme === "dark";

  const [selectedPlate, setSelectedPlate] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [compareBaseline, setCompareBaseline] = useState<"optimal" | "wide" | "noGrid" | "noIod">("optimal");
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({
    0: true, 1: true, 2: true, 3: true, 4: true,
    5: true, 6: true, 7: true, 8: true, 9: true,
  });

  const referencePlates = useMemo(
    () => [
      {
        src: "/assets/aistudio/image_fa742968.png",
        title: isVi ? "SGK Vật lí 12 (Trang 58) · Hình 6.4, 6.5, 6.6" : "Physics 12 Textbook (p. 58) · Fig. 6.4, 6.5, 6.6",
        caption: isVi
          ? "Ảnh chụp động mạch vành (H.6.4), nguồn sáng hẹp/rộng tạo bóng nửa tối (H.6.5), chùm electron và kích thước Anode (H.6.6)."
          : "Coronary angiogram (6.4), narrow vs wide penumbra geometry (6.5), and electron beam focal spot (6.6).",
      },
      {
        src: "/assets/aistudio/image_2c0bcc6a.png",
        title: isVi ? "SGK Vật lí 12 (Trang 59–60) · Hình 6.7 & Tổng kết" : "Physics 12 Textbook (pp. 59–60) · Fig. 6.7 & Summary",
        caption: isVi
          ? "Sơ đồ tấm chống tán xạ Chì – Nhôm đặt ngay trên bộ phận thu nhận tín hiệu và câu hỏi tổng kết điều kiện sắc nét."
          : "Lead–Aluminum anti-scatter grid positioned above the detector and section synthesis prompt.",
      },
      {
        src: "/assets/aistudio/image_b5f9847a.png",
        title: isVi ? "Tổng hợp cơ chế quang hình học & ứng dụng X-quang" : "Geometric Penumbra & X-Ray Collimation Summary",
        caption: isVi
          ? "Mối liên hệ tam giác đồng dạng Talet Ug = s·(d2/d1) và chuẩn trực chùm tia tại cửa sổ thoát."
          : "Thales similarity relation Ug = s·(d2/d1) and beam collimation at the exit port.",
      },
    ],
    [isVi]
  );

  const checklistItems = useMemo(
    () =>
      isVi
        ? [
            "Giảm tiêu điểm (s) thì độ nhòe hình học Ug giảm đúng tỷ lệ tuyến tính.",
            "Tăng nguồn–vật (d₁) thì độ phóng đại M và độ nhòe Ug giảm.",
            "Tăng vật–bộ thu (d₂) thì độ phóng đại M và độ nhòe Ug tăng.",
            "Thay đổi điện áp (kV) làm thay đổi phổ tia X và bước sóng cực tiểu λmin.",
            "Thay đổi dòng ống (mA) làm thay đổi số lượng photon phát ra (diện tích phổ).",
            "Bật lưới Pb–Al làm giảm tín hiệu tán xạ (Is) và nâng độ tương phản tới Detector.",
            "Bật cản quang Iod (Z=53) làm tăng suy giảm tia X tại lòng mạch máu.",
            "Anode quay phân bố nhiệt đều trên vành tiêu điểm (focal track) tránh nóng chảy.",
            "Chuẩn trực Chì giới hạn trường chiếu để giảm tán xạ nhưng không làm đổi tiêu điểm.",
            "Mọi chỉ số bên phải và ảnh Detector được sinh ra đồng bộ từ một mô hình vật lý.",
          ]
        : [
            "Reducing focal spot (s) decreases geometric penumbra Ug linearly.",
            "Increasing source–object distance (d₁) reduces both magnification M and Ug.",
            "Increasing object–detector distance (d₂) increases both magnification M and Ug.",
            "Changing tube voltage (kV) shifts the X-ray energy spectrum and λmin.",
            "Changing tube current (mA) scales total photon flux (area under spectrum).",
            "Enabling the Pb–Al grid suppresses scatter signal (Is) and boosts contrast.",
            "Enabling Iodine contrast (Z=53) increases X-ray attenuation inside coronary vessels.",
            "Rotating the anode spreads heat evenly across the circular focal track.",
            "Lead collimation limits field size to reduce scatter without changing focal spot s.",
            "All live metrics and the 2D Detector radiograph derive from one unified physics model.",
          ],
    [isVi]
  );

  const wideMetrics = useMemo(() => computeXRayMetrics(TEXTBOOK_PRESETS.wide.params), []);
  const optimalMetrics = useMemo(() => computeXRayMetrics(TEXTBOOK_PRESETS.grid.params), []);

  const baselineConfig = useMemo(() => {
    if (compareBaseline === "wide")
      return { label: isVi ? "1. Nguồn rộng (Nhòe & Nhiễu)" : "1. Wide Spot (Blur & Fog)", p: TEXTBOOK_PRESETS.wide.params };
    if (compareBaseline === "noGrid") {
      return {
        label: isVi ? "Không lưới Pb–Al (Chỉ nguồn hẹp)" : "No Pb–Al Grid (Narrow Spot Only)",
        p: { ...params, gridEnabled: false },
      };
    }
    if (compareBaseline === "noIod") {
      return {
        label: isVi ? "Không cản quang Iod (Mô mềm đồng nhất)" : "No Iodine Contrast (Unenhanced)",
        p: { ...params, contrastAgent: false },
      };
    }
    return { label: isVi ? "3. Chuẩn SGK (s=0.6mm, có lưới + Iod)" : "3. Optimal Textbook (s=0.6mm, Grid + Iodine)", p: TEXTBOOK_PRESETS.grid.params };
  }, [compareBaseline, params, isVi]);

  const baselineMetrics = useMemo(() => computeXRayMetrics(baselineConfig.p), [baselineConfig.p]);

  const signalPaths = useMemo(() => buildDetectorSignalPaths(metrics), [metrics]);
  const spectrum = useMemo(() => buildXRaySpectrumPath(params.U, params.mA), [params.U, params.mA]);
  const thermalCurve = useMemo(
    () => buildAnodeThermalPath(params.anodeRotating, metrics.anodePeakTempC),
    [params.anodeRotating, metrics.anodePeakTempC]
  );

  const checkedCount = Object.values(checkedItems).filter(Boolean).length;
  const gridStroke = isDark ? "#334155" : "#e2e8f0";
  const axisLabelFill = isDark ? "#cbd5e1" : "#475569";
  const totalCurveColor = isDark ? "#f8fafc" : "#0f172a";

  return (
    <div className="max-w-6xl mx-auto p-3 sm:p-6 space-y-6">
      {/* 1. DETECTOR SIGNAL DECOMPOSITION */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {isVi ? (
                <>1. Đồ thị tín hiệu Detector: Sơ cấp (I<sub>p</sub>), Tán xạ (I<sub>s</sub>) &amp; Tổng hợp (I<sub>T</sub> = I<sub>p</sub> + I<sub>s</sub>)</>
              ) : (
                <>1. Detector Signal Decomposition: Primary (I<sub>p</sub>), Scatter (I<sub>s</sub>) &amp; Total (I<sub>T</sub> = I<sub>p</sub> + I<sub>s</sub>)</>
              )}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {isVi ? (
                <>Minh họa trực tiếp lý do tán xạ nâng nền tín hiệu (I<sub>s</sub>) làm nén độ tương phản mạch, còn độ nhòe hình học (U<sub>g</sub>) làm thoải dốc thành mạch.</>
              ) : (
                <>Shows how scatter baseline (I<sub>s</sub>) compresses contrast while geometric penumbra (U<sub>g</sub>) softens vessel edge gradients.</>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-900 dark:text-slate-100 font-medium">
              <span className="w-4 h-0.5 bg-slate-900 dark:bg-slate-100 inline-block" /> {isVi ? "Tổng hợp" : "Total"} I<sub>T</sub>
            </span>
            <span className="inline-flex items-center gap-1.5 text-sky-700 dark:text-sky-400 font-medium">
              <span className="w-4 h-0.5 bg-sky-600 inline-block" /> {isVi ? "Sơ cấp" : "Primary"} I<sub>p</sub>
            </span>
            <span className="inline-flex items-center gap-1.5 text-red-700 dark:text-red-400 font-medium">
              <span className="w-4 h-0.5 bg-red-600 border-b border-dashed border-red-600 inline-block" /> {isVi ? "Nền tán xạ" : "Scatter"} I<sub>s</sub>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-center">
          <div className="lg:col-span-2 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-md p-3">
            <svg viewBox="0 0 560 250" className="w-full h-auto block">
              {[50, 100, 150, 200].map((y) => (
                <line key={y} x1="20" y1={y} x2="540" y2={y} stroke={gridStroke} strokeWidth="1" />
              ))}
              <line x1="20" y1="220" x2="540" y2="220" stroke="#94a3b8" strokeWidth="1.5" />
              <line x1="20" y1="20" x2="20" y2="220" stroke="#94a3b8" strokeWidth="1.5" />

              <path d={signalPaths.scatterPath} fill="none" stroke="#dc2626" strokeWidth="2" strokeDasharray="6 4" />
              <path d={signalPaths.primaryPath} fill="none" stroke="#0284c7" strokeWidth="2.4" />
              <path d={signalPaths.totalPath} fill="none" stroke={totalCurveColor} strokeWidth="2.8" />

              <text x="28" y="34" fontSize="11" fill={axisLabelFill} fontFamily="Plus Jakarta Sans, sans-serif">
                {isVi ? "Cường độ tín hiệu tới Detector (I_T = I_p + I_s)" : "Detector Signal Intensity (I_T = I_p + I_s)"}
              </text>
              <text x="280" y="240" textAnchor="middle" fontSize="11" fill={axisLabelFill} fontFamily="Plus Jakarta Sans, sans-serif">
                {isVi ? "Mặt cắt ngang qua lòng mạch vành (đáy lõm = vùng mạch hấp thụ tia X)" : "Cross-section across Coronary Lumen (trough = vessel attenuation)"}
              </text>
            </svg>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-md bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5 overflow-x-auto">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                {isVi ? "Bảng đối chiếu 3 kịch bản SGK" : "3-Scenario Benchmark Table"}
              </div>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400">
                    <th className="py-1 font-medium">{isVi ? "Chỉ số" : "Metric"}</th>
                    <th className="py-1 font-medium text-right">{isVi ? "Hiện tại" : "Live"}</th>
                    <th className="py-1 font-medium text-right">{isVi ? "Nguồn rộng" : "Wide"}</th>
                    <th className="py-1 font-medium text-right">{isVi ? "Chuẩn SGK" : "Optimal"}</th>
                  </tr>
                </thead>
                <tbody className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                  <tr className="border-b border-slate-100 dark:border-slate-800">
                    <td className="py-1.5 font-sans text-slate-600 dark:text-slate-400">U<sub>g</sub> (mm)</td>
                    <td className="py-1.5 text-right font-semibold text-sky-700 dark:text-sky-400">{metrics.Ug.toFixed(3)}</td>
                    <td className="py-1.5 text-right text-red-700 dark:text-red-400">{wideMetrics.Ug.toFixed(3)}</td>
                    <td className="py-1.5 text-right text-emerald-700 dark:text-emerald-400">{optimalMetrics.Ug.toFixed(3)}</td>
                  </tr>
                  <tr className="border-b border-slate-100 dark:border-slate-800">
                    <td className="py-1.5 font-sans text-slate-600 dark:text-slate-400">{isVi ? "Phóng đại M" : "Mag. M"}</td>
                    <td className="py-1.5 text-right font-semibold text-sky-700 dark:text-sky-400">{metrics.magnification.toFixed(2)}×</td>
                    <td className="py-1.5 text-right text-red-700 dark:text-red-400">{wideMetrics.magnification.toFixed(2)}×</td>
                    <td className="py-1.5 text-right text-emerald-700 dark:text-emerald-400">{optimalMetrics.magnification.toFixed(2)}×</td>
                  </tr>
                  <tr className="border-b border-slate-100 dark:border-slate-800">
                    <td className="py-1.5 font-sans text-slate-600 dark:text-slate-400">SF = I<sub>s</sub>/I<sub>T</sub></td>
                    <td className="py-1.5 text-right font-semibold text-sky-700 dark:text-sky-400">{metrics.scatterFractionPct.toFixed(1)}%</td>
                    <td className="py-1.5 text-right text-red-700 dark:text-red-400">{wideMetrics.scatterFractionPct.toFixed(1)}%</td>
                    <td className="py-1.5 text-right text-emerald-700 dark:text-emerald-400">{optimalMetrics.scatterFractionPct.toFixed(1)}%</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 font-sans text-slate-600 dark:text-slate-400">{isVi ? "Tương phản" : "Contrast"}</td>
                    <td className="py-1.5 text-right font-semibold text-sky-700 dark:text-sky-400">{metrics.vesselContrastPct.toFixed(1)}%</td>
                    <td className="py-1.5 text-right text-red-700 dark:text-red-400">{wideMetrics.vesselContrastPct.toFixed(1)}%</td>
                    <td className="py-1.5 text-right text-emerald-700 dark:text-emerald-400">{optimalMetrics.vesselContrastPct.toFixed(1)}%</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="p-3 rounded-md bg-sky-50/70 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-slate-700 dark:text-slate-300 leading-relaxed">
              {isVi ? (
                <>
                  <strong>Tách rõ cơ chế:</strong> Giảm <span className="font-mono">s</span> giúp dốc biên <span className="font-mono">I<sub>p</sub></span> dựng đứng; bật lưới Pb–Al hạ đường nền <span className="font-mono">I<sub>s</sub></span> để tăng độ tương phản giữa mạch và mô mềm.
                </>
              ) : (
                <>
                  <strong>Mechanism separation:</strong> Reducing <span className="font-mono">s</span> steepens the <span className="font-mono">I<sub>p</sub></span> wall slope; enabling the Pb–Al grid drops the scatter baseline <span className="font-mono">I<sub>s</sub></span> to restore contrast.
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. ANODE THERMAL MAP & X-RAY ENERGY SPECTRUM */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 sm:p-5 space-y-3">
          <div className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isVi ? "2. Bản đồ nhiệt vòng Anode & Tiêu điểm đường (19°)" : "2. Anode Focal Track Thermal Map & Line Focus (19°)"}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {isVi ? "Trạng thái:" : "Mode:"}{" "}
                <strong className={params.anodeRotating ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"}>
                  {params.anodeRotating
                    ? isVi ? "Anode đang QUAY (360°)" : "Rotating Anode (360°)"
                    : isVi ? "Anode ĐỨNG YÊN" : "Stationary Anode"}
                </strong>{" "}
                · {isVi ? "Công suất" : "Power"} ~{metrics.tubePowerKw.toFixed(1)} kW (99% {isVi ? "nhiệt" : "heat"})
              </p>
            </div>
            <span className={`font-mono text-xs font-bold px-2 py-0.5 rounded border tabular-nums ${metrics.anodePeakTempC > 3000 ? "bg-red-50 dark:bg-red-950/60 border-red-300 dark:border-red-800 text-red-800 dark:text-red-300" : "bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200"}`}>
              T_peak ≈ {metrics.anodePeakTempC}°C
            </span>
          </div>

          <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-md p-2.5">
            <svg viewBox="0 0 540 235" className="w-full h-auto block">
              <line x1="36" y1="210" x2="520" y2="210" stroke="#94a3b8" strokeWidth="1.2" />
              <line x1="36" y1="20" x2="36" y2="210" stroke="#94a3b8" strokeWidth="1.2" />
              <line x1="36" y1={thermalCurve.meltY} x2="520" y2={thermalCurve.meltY} stroke="#dc2626" strokeWidth="1.2" strokeDasharray="5 4" />
              <text x="42" y={thermalCurve.meltY - 5} fontSize="10" fill={isDark ? "#f87171" : "#b91c1c"} fontFamily="Plus Jakarta Sans, sans-serif">
                {isVi ? "Ngưỡng nóng chảy Vonfram (3422°C)" : "Tungsten Melting Point (3422°C)"}
              </text>

              <path d={thermalCurve.path} fill="none" stroke={params.anodeRotating ? "#d97706" : "#dc2626"} strokeWidth="2.8" />
              <circle cx="278" cy={thermalCurve.peakY} r="4.5" fill={params.anodeRotating ? "#d97706" : "#dc2626"} />

              <text x="278" y="227" textAnchor="middle" fontSize="10.5" fill={axisLabelFill} fontFamily="Plus Jakarta Sans, sans-serif">
                {isVi ? "Chu vi vành tiêu điểm (0° → 360°, điểm va chạm e⁻ tại 180°)" : "Focal Track Circumference (0° → 360°, electron impact at 180°)"}
              </text>
            </svg>
          </div>

          <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <strong>Line Focus (19°):</strong>{" "}
            {isVi ? (
              <>
                Chùm <span className="font-mono">e⁻</span> đập vào vệt dài thực <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{metrics.actualFocalSpotMm.toFixed(2)} mm</span> trên mặt vát nhưng cho tiêu điểm biểu kiến xuống bệnh nhân chỉ <span className="font-mono font-semibold text-amber-700 dark:text-amber-400">{params.s.toFixed(1)} mm</span>. Quay đĩa giúp trải nhiệt dọc toàn bộ vành tròn.
              </>
            ) : (
              <>
                Electron beam hits an actual track of <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{metrics.actualFocalSpotMm.toFixed(2)} mm</span> on the bevel while projecting an effective focal spot of <span className="font-mono font-semibold text-amber-700 dark:text-amber-400">{params.s.toFixed(1)} mm</span>.
              </>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 sm:p-5 space-y-3">
          <div className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isVi ? "3. Phổ năng lượng tia X (Bức xạ hãm & Đỉnh Vonfram)" : "3. X-Ray Energy Spectrum (Bremsstrahlung & K-Lines)"}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {isVi ? "Phụ thuộc vào" : "Governed by"} <span className="font-mono font-semibold">{params.U} kV</span> (E<sub>max</sub>) &amp; <span className="font-mono font-semibold">{params.mA} mA</span> ({isVi ? "số photon" : "photon flux"})
              </p>
            </div>
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-sky-900 dark:text-sky-300 tabular-nums">
              λ_min = {metrics.lambdaMinPm.toFixed(1)} pm
            </span>
          </div>

          <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-md p-2.5">
            <svg viewBox="0 0 540 235" className="w-full h-auto block">
              <line x1="36" y1="210" x2="520" y2="210" stroke="#94a3b8" strokeWidth="1.2" />
              <line x1="36" y1="20" x2="36" y2="210" stroke="#94a3b8" strokeWidth="1.2" />

              <path d={spectrum.path} fill="rgba(2, 132, 199, 0.18)" stroke="#0ea5e9" strokeWidth="2.4" />

              <line x1={spectrum.effX} y1="45" x2={spectrum.effX} y2="210" stroke="#059669" strokeWidth="1.4" strokeDasharray="4 4" />
              <text x={spectrum.effX + 4} y="56" fontSize="10" fill={isDark ? "#34d399" : "#047857"} fontFamily="Plus Jakarta Sans, sans-serif">
                E_eff ≈ {metrics.effectiveEnergyKeV.toFixed(0)} keV
              </text>

              <line x1={spectrum.cutoffX} y1="150" x2={spectrum.cutoffX} y2="210" stroke="#dc2626" strokeWidth="1.4" strokeDasharray="3 3" />
              <text x={Math.min(470, spectrum.cutoffX + 4)} y="165" fontSize="10" fill={isDark ? "#f87171" : "#b91c1c"} fontFamily="Plus Jakarta Sans, sans-serif">
                E_max = {params.U} keV
              </text>

              {params.U >= 69.5 && (
                <text x="275" y="34" fontSize="10" fill="#f97316" fontFamily="Plus Jakarta Sans, sans-serif">
                  {isVi ? "Vạch đặc trưng Kα, Kβ (W, ≥ 69.5 kV)" : "Characteristic Kα, Kβ Peaks (W, ≥ 69.5 kV)"}
                </text>
              )}

              <text x="278" y="227" textAnchor="middle" fontSize="10.5" fill={axisLabelFill} fontFamily="Plus Jakarta Sans, sans-serif">
                {isVi ? "Năng lượng photon tia X (0 → 130 keV)" : "X-Ray Photon Energy (0 → 130 keV)"}
              </text>
            </svg>
          </div>

          <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {isVi ? (
              <>
                <strong>Tách biệt kV &amp; mA:</strong> Tăng <strong>kV</strong> dịch chuyển ngưỡng <span className="font-mono">E<sub>max</sub></span> sang phải (giảm <span className="font-mono">λ<sub>min</sub></span>, tăng độ xuyên thấu); tăng <strong>mA</strong> nhân cao diện tích phổ nhưng không đổi <span className="font-mono">λ<sub>min</sub></span>.
              </>
            ) : (
              <>
                <strong>kV vs mA decoupling:</strong> Increasing <strong>kV</strong> shifts <span className="font-mono">E<sub>max</sub></span> right (lower <span className="font-mono">λ<sub>min</sub></span>, higher penetration); increasing <strong>mA</strong> scales photon count without shifting <span className="font-mono">λ<sub>min</sub></span>.
              </>
            )}
          </div>
        </div>
      </section>

      {/* 3. BEFORE / AFTER VISUAL COMPARISON */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {isVi ? "4. Đối chiếu ảnh Trước / Sau trực tiếp & Hệ phương trình vật lý" : "4. Live Before / After Comparison & Equations"}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {isVi ? "So sánh ảnh Detector hiện tại với cấu hình đối chứng để thấy tác động riêng của từng yếu tố." : "Compare live Detector radiograph against a baseline to isolate each physical effect."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "optimal", label: isVi ? "Chuẩn SGK" : "Optimal" },
                { id: "wide", label: isVi ? "Nguồn rộng (3.2 mm)" : "Wide Spot (3.2 mm)" },
                { id: "noGrid", label: isVi ? "Tắt lưới Pb–Al" : "Grid Off" },
                { id: "noIod", label: isVi ? "Tắt cản quang Iod" : "No Iodine" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCompareBaseline(opt.id)}
                className={`px-2.5 py-1 rounded text-xs font-medium border cursor-pointer ${
                  compareBaseline === opt.id
                    ? "bg-slate-900 dark:bg-sky-600 border-slate-900 dark:border-sky-600 text-white"
                    : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-sky-500"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-md bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center gap-4">
            <DetectorCanvas params={params} metrics={metrics} />
            <div className="space-y-1.5 text-xs">
              <div className="font-semibold text-sky-800 dark:text-sky-400">
                {isVi ? "Cấu hình hiện tại của bạn" : "Your Active Configuration"}
              </div>
              <div className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
                U<sub>g</sub> = {metrics.Ug.toFixed(3)} mm · M = {metrics.magnification.toFixed(2)}×
              </div>
              <div className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
                SF = {metrics.scatterFractionPct.toFixed(1)}% · {isVi ? "Tương phản" : "Contrast"} = {metrics.vesselContrastPct.toFixed(1)}%
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">{metrics.diagnosticNote}</p>
            </div>
          </div>

          <div className="p-4 rounded-md bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center gap-4">
            <DetectorCanvas params={baselineConfig.p} metrics={baselineMetrics} />
            <div className="space-y-1.5 text-xs">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                {isVi ? "Đối chứng:" : "Baseline:"} {baselineConfig.label}
              </div>
              <div className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
                U<sub>g</sub> = {baselineMetrics.Ug.toFixed(3)} mm · M = {baselineMetrics.magnification.toFixed(2)}×
              </div>
              <div className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
                SF = {baselineMetrics.scatterFractionPct.toFixed(1)}% · {isVi ? "Tương phản" : "Contrast"} = {baselineMetrics.vesselContrastPct.toFixed(1)}%
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">{baselineMetrics.diagnosticNote}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div className="p-3.5 rounded-md bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              {isVi ? "Công thức quang hình học (Talet · H.6.5)" : "Geometric Optics (Thales · Fig. 6.5)"}
            </div>
            <div className="font-mono text-sky-800 dark:text-sky-400 tabular-nums">
              U<sub>g</sub> = s·(d<sub>2</sub>/d<sub>1</sub>) = {metrics.Ug.toFixed(3)} mm · M = (d<sub>1</sub>+d<sub>2</sub>)/d<sub>1</sub> = {metrics.magnification.toFixed(2)}×
            </div>
          </div>
          <div className="p-3.5 rounded-md bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              {isVi ? "Định luật suy giảm bức xạ" : "Beer–Lambert Attenuation"} I = I<sub>0</sub>e<sup>−μx</sup>
            </div>
            <div className="font-mono text-sky-800 dark:text-sky-400 tabular-nums">
              E<sub>eff</sub>≈{metrics.effectiveEnergyKeV.toFixed(0)} keV: {isVi ? "Mô mềm" : "Tissue"} {metrics.softTransmissionPct.toFixed(1)}% · {isVi ? "Mạch" : "Vessel"} {metrics.vesselTransmissionPct.toFixed(1)}% · Pb {metrics.leadScatterTransmissionPct.toFixed(2)}% / Al {metrics.alPrimaryTransmissionPct.toFixed(1)}%
            </div>
          </div>
        </div>
      </section>

      {/* 4. 10-POINT PHYSICS VERIFICATION CHECKLIST */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isVi ? "Checklist kiểm thử vật lý (10/10 tiêu chí)" : "10-Point Physics Verification Checklist"}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {isVi
                ? "Dùng khi chạy thử nghiệm trực tiếp trên lớp để xác nhận mối liên kết nhân quả giữa thanh trượt và kết quả đo."
                : "Verify each causal relationship live between parameter controls and detector metrics."}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {checkedCount}/{checklistItems.length} {isVi ? "đạt" : "passed"}
            </span>
            <button
              type="button"
              onClick={() => setCheckedItems({})}
              className="px-2.5 py-1 rounded text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              {isVi ? "Đặt lại checklist" : "Reset checklist"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
          {checklistItems.map((item, idx) => (
            <label
              key={idx}
              className="flex items-start gap-2.5 p-2.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-sky-400 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={!!checkedItems[idx]}
                onChange={(e) => setCheckedItems((prev) => ({ ...prev, [idx]: e.target.checked }))}
                className="mt-0.5 accent-sky-600"
              />
              <span className="text-slate-800 dark:text-slate-200 leading-snug">{item}</span>
            </label>
          ))}
        </div>
      </section>

      {/* 5. TEXTBOOK REFERENCE PLATES */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 sm:p-5 space-y-4">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-2.5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {isVi ? "Tư liệu đối chiếu trực tiếp SGK Vật lí 12 (Kết nối tri thức)" : "Direct Textbook Plates (Physics 12 Curriculum)"}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            {isVi ? "Nhấn vào từng hình để phóng to khi đối chiếu trực tiếp với mô phỏng 3D." : "Click any plate to enlarge alongside the 3D simulation."}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {referencePlates.map((plate) => (
            <button
              key={plate.src}
              type="button"
              onClick={() => !brokenImages[plate.src] && setSelectedPlate(plate.src)}
              className="text-left border border-slate-200 dark:border-slate-700 rounded-md overflow-hidden bg-slate-50 dark:bg-slate-800/60 hover:border-sky-500 transition-colors cursor-pointer flex flex-col"
            >
              <div className="aspect-[4/3] w-full bg-slate-100 dark:bg-slate-950 overflow-hidden flex items-center justify-center">
                {!brokenImages[plate.src] ? (
                  <img
                    src={plate.src}
                    alt={plate.title}
                    referrerPolicy="no-referrer"
                    onError={() => setBrokenImages((prev) => ({ ...prev, [plate.src]: true }))}
                    className="w-full h-full object-contain bg-white"
                  />
                ) : (
                  <div className="p-4 text-center text-xs text-slate-500">{plate.title}</div>
                )}
              </div>
              <div className="p-3 space-y-1">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">{plate.title}</div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">{plate.caption}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 6. AUTHORITATIVE CITATIONS & AUTHOR / PAGE REFERENCES */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
          <BookMarked className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {isVi
              ? "Nguồn trích dẫn chuẩn học thuật, Tác giả & Trang tham khảo"
              : "Authoritative Academic Citations, Authors & Page References"}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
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
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
              <div className="text-[11px] font-medium text-sky-700 dark:text-sky-400">
                {c.authors} · <span className="italic">{c.source}</span>
              </div>
              <div className="text-[11px] text-slate-700 dark:text-slate-300">
                <strong>{isVi ? "Trang / Chương:" : "Location:"}</strong> {isVi ? c.locationVi : c.locationEn}
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">{isVi ? c.noteVi : c.noteEn}</p>
            </div>
          ))}
        </div>
      </section>

      {selectedPlate && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4"
          onClick={() => setSelectedPlate(null)}
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3 max-w-4xl max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setSelectedPlate(null)}
                className="px-3 py-1 rounded text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                {isVi ? "Đóng ảnh" : "Close"}
              </button>
            </div>
            <img src={selectedPlate} alt="Reference plate" referrerPolicy="no-referrer" className="max-h-[78vh] w-auto mx-auto" />
          </div>
        </div>
      )}
    </div>
  );
}
