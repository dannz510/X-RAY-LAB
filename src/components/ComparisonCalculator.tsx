import { useMemo, useState } from "react";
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

const REFERENCE_PLATES = [
  {
    src: "/assets/aistudio/image_fa742968.png",
    title: "SGK Vật lí 12 (Trang 1) · Hình 6.4, 6.5, 6.6",
    caption: "Ảnh chụp động mạch vành (H.6.4), nguồn sáng hẹp/rộng tạo bóng nửa tối (H.6.5), chùm electron và kích thước Anode (H.6.6).",
  },
  {
    src: "/assets/aistudio/image_2c0bcc6a.png",
    title: "SGK Vật lí 12 (Trang 2) · Hình 6.7 & Câu hỏi chốt mục",
    caption: "Sơ đồ tấm chống tán xạ Chì – Nhôm đặt ngay trên bộ phận thu nhận tín hiệu và câu hỏi tổng kết điều kiện sắc nét.",
  },
  {
    src: "/assets/aistudio/image_b5f9847a.png",
    title: "Tổng hợp cơ chế quang hình học & ứng dụng X-quang",
    caption: "Mối liên hệ tam giác đồng dạng Talet Ug = s·(d2/d1) và chuẩn trực chùm tia tại cửa sổ thoát.",
  },
];

const PHYSICS_CHECKLIST = [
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
];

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
  // E from 0 to 130 keV -> x from 36 to 520
  const maxKeV = 130;
  const xOf = (e: number) => 36 + (e / maxKeV) * 484;
  const fluxScale = mA / 200;
  const peakMax = 120 * 1.25; // reference normalization at U=120kV, mA=200

  const pts: string[] = [`M${xOf(0).toFixed(1)},210`];
  for (let e = 2; e <= maxKeV; e += 2) {
    if (e >= U) {
      pts.push(`L${xOf(e).toFixed(1)},210`);
      continue;
    }
    // Kramers' law attenuated by inherent glass/Al filtration at low energies (<18 keV)
    const filtration = 1 - Math.exp(-Math.pow(Math.max(0, e - 8) / 14, 1.8));
    let intensity = fluxScale * (U - e) * filtration * 0.95;

    // Tungsten characteristic K-alpha (59.3 keV) and K-beta (67.2 keV) when U >= 69.5 keV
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
  // Angle theta from 0° to 360° around focal track -> x from 36 to 520
  const maxTemp = 3800;
  const xOf = (deg: number) => 36 + (deg / 360) * 484;
  const yOf = (temp: number) => Math.max(20, Math.min(210, 210 - (temp / maxTemp) * 185));

  const pts: string[] = [];
  for (let deg = 0; deg <= 360; deg += 4) {
    const distFromBeam = Math.min(Math.abs(deg - 180), 360 - Math.abs(deg - 180));
    let temp: number;
    if (anodeRotating) {
      // Uniform warm focal track ring + modest cooling tail behind the electron spot at 180°
      const baseRing = Math.min(peakTempC * 0.62, 680);
      const tail = (peakTempC - baseRing) * Math.exp(-distFromBeam / 28);
      temp = baseRing + tail;
    } else {
      // Stationary anode: massive sharp thermal spike concentrated at 180°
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
  const [selectedPlate, setSelectedPlate] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [compareBaseline, setCompareBaseline] = useState<"optimal" | "wide" | "noGrid" | "noIod">("optimal");
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({
    0: true,
    1: true,
    2: true,
    3: true,
    4: true,
    5: true,
    6: true,
    7: true,
    8: true,
    9: true,
  });

  const wideMetrics = useMemo(() => computeXRayMetrics(TEXTBOOK_PRESETS.wide.params), []);
  const optimalMetrics = useMemo(() => computeXRayMetrics(TEXTBOOK_PRESETS.grid.params), []);

  const baselineConfig = useMemo(() => {
    if (compareBaseline === "wide") return { label: "1. Nguồn rộng (Nhòe & Nhiễu)", p: TEXTBOOK_PRESETS.wide.params };
    if (compareBaseline === "noGrid") {
      return {
        label: "Không lưới Pb–Al (Chỉ nguồn hẹp)",
        p: { ...params, gridEnabled: false },
      };
    }
    if (compareBaseline === "noIod") {
      return {
        label: "Không cản quang Iod (Mô mềm đồng nhất)",
        p: { ...params, contrastAgent: false },
      };
    }
    return { label: "3. Chuẩn SGK (s=0.6mm, có lưới + Iod)", p: TEXTBOOK_PRESETS.grid.params };
  }, [compareBaseline, params]);

  const baselineMetrics = useMemo(() => computeXRayMetrics(baselineConfig.p), [baselineConfig.p]);

  const signalPaths = useMemo(() => buildDetectorSignalPaths(metrics), [metrics]);
  const spectrum = useMemo(() => buildXRaySpectrumPath(params.U, params.mA), [params.U, params.mA]);
  const thermalCurve = useMemo(
    () => buildAnodeThermalPath(params.anodeRotating, metrics.anodePeakTempC),
    [params.anodeRotating, metrics.anodePeakTempC]
  );

  const checkedCount = Object.values(checkedItems).filter(Boolean).length;

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      {/* 1. DETECTOR SIGNAL DECOMPOSITION: PRIMARY (Ip), SCATTER (Is), TOTAL (It = Ip + Is) */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              1. Đồ thị tín hiệu Detector: Sơ cấp (I<sub>p</sub>), Tán xạ (I<sub>s</sub>) &amp; Tổng hợp (I<sub>T</sub> = I<sub>p</sub> + I<sub>s</sub>)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Minh họa trực tiếp lý do tán xạ nâng nền tín hiệu (I<sub>s</sub>) làm nén độ tương phản mạch, còn độ nhòe hình học (U<sub>g</sub>) làm thoải dốc thành mạch.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-900 font-medium">
              <span className="w-4 h-0.5 bg-slate-900 inline-block" /> Tổng hợp I<sub>T</sub>
            </span>
            <span className="inline-flex items-center gap-1.5 text-sky-700 font-medium">
              <span className="w-4 h-0.5 bg-sky-600 inline-block" /> Sơ cấp I<sub>p</sub>
            </span>
            <span className="inline-flex items-center gap-1.5 text-red-700 font-medium">
              <span className="w-4 h-0.5 bg-red-600 border-b border-dashed border-red-600 inline-block" /> Nền tán xạ I<sub>s</sub>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-center">
          <div className="lg:col-span-2 bg-slate-50 border border-slate-200 rounded-md p-3">
            <svg viewBox="0 0 560 250" className="w-full h-auto block">
              {[50, 100, 150, 200].map((y) => (
                <line key={y} x1="20" y1={y} x2="540" y2={y} stroke="#e2e8f0" strokeWidth="1" />
              ))}
              <line x1="20" y1="220" x2="540" y2="220" stroke="#94a3b8" strokeWidth="1.5" />
              <line x1="20" y1="20" x2="20" y2="220" stroke="#94a3b8" strokeWidth="1.5" />

              {/* Scatter Baseline Is */}
              <path d={signalPaths.scatterPath} fill="none" stroke="#dc2626" strokeWidth="2" strokeDasharray="6 4" />
              {/* Primary Signal Ip */}
              <path d={signalPaths.primaryPath} fill="none" stroke="#0284c7" strokeWidth="2.4" />
              {/* Total Signal It = Ip + Is */}
              <path d={signalPaths.totalPath} fill="none" stroke="#0f172a" strokeWidth="2.8" />

              <text x="28" y="34" fontSize="11" fill="#334155" fontFamily="Plus Jakarta Sans, sans-serif">
                Cường độ tín hiệu tới Detector (I_T = I_p + I_s)
              </text>
              <text x="280" y="240" textAnchor="middle" fontSize="11" fill="#475569" fontFamily="Plus Jakarta Sans, sans-serif">
                Mặt cắt ngang qua lòng mạch vành (đáy lõm = vùng mạch hấp thụ tia X)
              </text>
            </svg>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-md bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-semibold text-slate-900">Bảng đối chiếu 3 kịch bản SGK</div>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-1 font-medium">Chỉ số</th>
                    <th className="py-1 font-medium text-right">Hiện tại</th>
                    <th className="py-1 font-medium text-right">Nguồn rộng</th>
                    <th className="py-1 font-medium text-right">Chuẩn SGK</th>
                  </tr>
                </thead>
                <tbody className="font-mono tabular-nums text-slate-800">
                  <tr className="border-b border-slate-100">
                    <td className="py-1.5 font-sans text-slate-600">U<sub>g</sub> (mm)</td>
                    <td className="py-1.5 text-right font-semibold text-sky-700">{metrics.Ug.toFixed(3)}</td>
                    <td className="py-1.5 text-right text-red-700">{wideMetrics.Ug.toFixed(3)}</td>
                    <td className="py-1.5 text-right text-emerald-700">{optimalMetrics.Ug.toFixed(3)}</td>
                  </tr>
                  <tr className="border-b border-slate-100">
                    <td className="py-1.5 font-sans text-slate-600">Phóng đại M</td>
                    <td className="py-1.5 text-right font-semibold text-sky-700">{metrics.magnification.toFixed(2)}×</td>
                    <td className="py-1.5 text-right text-red-700">{wideMetrics.magnification.toFixed(2)}×</td>
                    <td className="py-1.5 text-right text-emerald-700">{optimalMetrics.magnification.toFixed(2)}×</td>
                  </tr>
                  <tr className="border-b border-slate-100">
                    <td className="py-1.5 font-sans text-slate-600">SF = I<sub>s</sub>/I<sub>T</sub></td>
                    <td className="py-1.5 text-right font-semibold text-sky-700">{metrics.scatterFractionPct.toFixed(1)}%</td>
                    <td className="py-1.5 text-right text-red-700">{wideMetrics.scatterFractionPct.toFixed(1)}%</td>
                    <td className="py-1.5 text-right text-emerald-700">{optimalMetrics.scatterFractionPct.toFixed(1)}%</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 font-sans text-slate-600">Tương phản</td>
                    <td className="py-1.5 text-right font-semibold text-sky-700">{metrics.vesselContrastPct.toFixed(1)}%</td>
                    <td className="py-1.5 text-right text-red-700">{wideMetrics.vesselContrastPct.toFixed(1)}%</td>
                    <td className="py-1.5 text-right text-emerald-700">{optimalMetrics.vesselContrastPct.toFixed(1)}%</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="p-3 rounded-md bg-sky-50/70 border border-sky-200 text-slate-700 leading-relaxed">
              <strong>Tách rõ cơ chế:</strong> Giảm <span className="font-mono">s</span> giúp dốc biên <span className="font-mono">I<sub>p</sub></span> dựng đứng; bật lưới Pb–Al hạ đường nền <span className="font-mono">I<sub>s</sub></span> để tăng độ tương phản giữa mạch và mô mềm.
            </div>
          </div>
        </div>
      </section>

      {/* 2. ANODE THERMAL MAP (ROTATING VS STATIONARY) & X-RAY ENERGY SPECTRUM */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Priority 1: Focal Track Thermal Map + Line Focus */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                2. Bản đồ nhiệt vòng Anode &amp; Tiêu điểm đường (19°)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Trạng thái hiện tại: <strong className={params.anodeRotating ? "text-emerald-700" : "text-red-700"}>{params.anodeRotating ? "Anode đang QUAY (360°)" : "Anode ĐỨNG YÊN"}</strong> · Công suất ~{metrics.tubePowerKw.toFixed(1)} kW (99% nhiệt)
              </p>
            </div>
            <span className={`font-mono text-xs font-bold px-2 py-0.5 rounded border tabular-nums ${metrics.anodePeakTempC > 3000 ? "bg-red-50 border-red-300 text-red-800" : "bg-amber-50 border-amber-200 text-amber-900"}`}>
              T_đỉnh ≈ {metrics.anodePeakTempC}°C
            </span>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5">
            <svg viewBox="0 0 540 235" className="w-full h-auto block">
              <line x1="36" y1="210" x2="520" y2="210" stroke="#94a3b8" strokeWidth="1.2" />
              <line x1="36" y1="20" x2="36" y2="210" stroke="#94a3b8" strokeWidth="1.2" />
              {/* Tungsten melting threshold */}
              <line x1="36" y1={thermalCurve.meltY} x2="520" y2={thermalCurve.meltY} stroke="#dc2626" strokeWidth="1.2" strokeDasharray="5 4" />
              <text x="42" y={thermalCurve.meltY - 5} fontSize="10" fill="#b91c1c" fontFamily="Plus Jakarta Sans, sans-serif">
                Ngưỡng nóng chảy Vonfram (3422°C)
              </text>

              <path
                d={thermalCurve.path}
                fill="none"
                stroke={params.anodeRotating ? "#d97706" : "#dc2626"}
                strokeWidth="2.8"
              />
              <circle cx="278" cy={thermalCurve.peakY} r="4.5" fill={params.anodeRotating ? "#d97706" : "#dc2626"} />

              <text x="278" y="227" textAnchor="middle" fontSize="10.5" fill="#475569" fontFamily="Plus Jakarta Sans, sans-serif">
                Chu vi vành tiêu điểm (0° → 360°, điểm va chạm e⁻ tại 180°)
              </text>
            </svg>
          </div>

          <div className="text-xs text-slate-600 leading-relaxed">
            <strong>Line Focus (19°):</strong> Chùm <span className="font-mono">e⁻</span> đập vào vệt dài thực <span className="font-mono font-semibold text-slate-900">{metrics.actualFocalSpotMm.toFixed(2)} mm</span> trên mặt vát nhưng cho tiêu điểm biểu kiến xuống bệnh nhân chỉ <span className="font-mono font-semibold text-amber-700">{params.s.toFixed(1)} mm</span>. Quay đĩa giúp trải nhiệt dọc toàn bộ vành tròn thay vì đốt cháy 1 điểm.
          </div>
        </div>

        {/* Priority 2: X-ray Energy Spectrum */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                3. Phổ năng lượng tia X (Bức xạ hãm &amp; Đỉnh Vonfram)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Phụ thuộc vào <span className="font-mono font-semibold">{params.U} kV</span> (giới hạn E<sub>max</sub>) và <span className="font-mono font-semibold">{params.mA} mA</span> (số lượng photon)
              </p>
            </div>
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-900 tabular-nums">
              λ_min = {metrics.lambdaMinPm.toFixed(1)} pm
            </span>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5">
            <svg viewBox="0 0 540 235" className="w-full h-auto block">
              <line x1="36" y1="210" x2="520" y2="210" stroke="#94a3b8" strokeWidth="1.2" />
              <line x1="36" y1="20" x2="36" y2="210" stroke="#94a3b8" strokeWidth="1.2" />

              {/* Spectrum curve */}
              <path d={spectrum.path} fill="rgba(2, 132, 199, 0.16)" stroke="#0284c7" strokeWidth="2.4" />

              {/* Effective Energy marker */}
              <line x1={spectrum.effX} y1="45" x2={spectrum.effX} y2="210" stroke="#059669" strokeWidth="1.4" strokeDasharray="4 4" />
              <text x={spectrum.effX + 4} y="56" fontSize="10" fill="#047857" fontFamily="Plus Jakarta Sans, sans-serif">
                E_eff ≈ {metrics.effectiveEnergyKeV.toFixed(0)} keV
              </text>

              {/* Emax cutoff */}
              <line x1={spectrum.cutoffX} y1="150" x2={spectrum.cutoffX} y2="210" stroke="#dc2626" strokeWidth="1.4" strokeDasharray="3 3" />
              <text x={Math.min(470, spectrum.cutoffX + 4)} y="165" fontSize="10" fill="#b91c1c" fontFamily="Plus Jakarta Sans, sans-serif">
                E_max = {params.U} keV
              </text>

              {params.U >= 69.5 && (
                <text x="275" y="34" fontSize="10" fill="#ea580c" fontFamily="Plus Jakarta Sans, sans-serif">
                  Vạch đặc trưng Kα, Kβ (W, ≥ 69.5 kV)
                </text>
              )}

              <text x="278" y="227" textAnchor="middle" fontSize="10.5" fill="#475569" fontFamily="Plus Jakarta Sans, sans-serif">
                Năng lượng photon tia X (0 → 130 keV)
              </text>
            </svg>
          </div>

          <div className="text-xs text-slate-600 leading-relaxed">
            <strong>Tách biệt kV &amp; mA:</strong> Tăng <strong>kV</strong> dịch chuyển ngưỡng <span className="font-mono">E<sub>max</sub></span> sang phải (giảm <span className="font-mono">λ<sub>min</sub></span>, tăng độ xuyên thấu); tăng <strong>mA</strong> nhân cao diện tích phổ (tăng số lượng photon phát ra mỗi giây nhưng không đổi <span className="font-mono">λ<sub>min</sub></span>).
          </div>
        </div>
      </section>

      {/* 3. BEFORE / AFTER VISUAL COMPARISON & 4 LIVE FORMULAS */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              4. Đối chiếu ảnh Trước / Sau trực tiếp &amp; Hệ phương trình vật lý
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              So sánh ảnh Detector hiện tại với cấu hình đối chứng để thấy tác động riêng của từng yếu tố.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "optimal", label: "Chuẩn SGK" },
                { id: "wide", label: "Nguồn rộng (3.2 mm)" },
                { id: "noGrid", label: "Tắt lưới Pb–Al" },
                { id: "noIod", label: "Tắt cản quang Iod" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCompareBaseline(opt.id)}
                className={`px-2.5 py-1 rounded text-xs font-medium border cursor-pointer ${
                  compareBaseline === opt.id
                    ? "bg-slate-900 border-slate-900 text-white"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:border-sky-500"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-md bg-slate-50 border border-slate-200 flex items-center gap-4">
            <DetectorCanvas params={params} metrics={metrics} />
            <div className="space-y-1.5 text-xs">
              <div className="font-semibold text-sky-800">Cấu hình hiện tại của bạn</div>
              <div className="font-mono tabular-nums text-slate-700">
                U<sub>g</sub> = {metrics.Ug.toFixed(3)} mm · M = {metrics.magnification.toFixed(2)}×
              </div>
              <div className="font-mono tabular-nums text-slate-700">
                SF = {metrics.scatterFractionPct.toFixed(1)}% · Tương phản = {metrics.vesselContrastPct.toFixed(1)}%
              </div>
              <p className="text-[11px] text-slate-600 leading-snug">{metrics.diagnosticNote}</p>
            </div>
          </div>

          <div className="p-4 rounded-md bg-slate-50 border border-slate-200 flex items-center gap-4">
            <DetectorCanvas params={baselineConfig.p} metrics={baselineMetrics} />
            <div className="space-y-1.5 text-xs">
              <div className="font-semibold text-slate-900">Đối chứng: {baselineConfig.label}</div>
              <div className="font-mono tabular-nums text-slate-700">
                U<sub>g</sub> = {baselineMetrics.Ug.toFixed(3)} mm · M = {baselineMetrics.magnification.toFixed(2)}×
              </div>
              <div className="font-mono tabular-nums text-slate-700">
                SF = {baselineMetrics.scatterFractionPct.toFixed(1)}% · Tương phản = {baselineMetrics.vesselContrastPct.toFixed(1)}%
              </div>
              <p className="text-[11px] text-slate-600 leading-snug">{baselineMetrics.diagnosticNote}</p>
            </div>
          </div>
        </div>

        {/* 4 Formula Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200 text-xs space-y-1">
            <div className="font-semibold text-slate-900">Công thức quang hình học (Talet · H.6.5)</div>
            <div className="font-mono text-sky-800 tabular-nums">
              U<sub>g</sub> = s·(d<sub>2</sub>/d<sub>1</sub>) = {metrics.Ug.toFixed(3)} mm · M = (d<sub>1</sub>+d<sub>2</sub>)/d<sub>1</sub> = {metrics.magnification.toFixed(2)}×
            </div>
          </div>
          <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200 text-xs space-y-1">
            <div className="font-semibold text-slate-900">Định luật suy giảm bức xạ I = I<sub>0</sub>e<sup>−μx</sup></div>
            <div className="font-mono text-sky-800 tabular-nums">
              E<sub>eff</sub>≈{metrics.effectiveEnergyKeV.toFixed(0)} keV: Mô mềm {metrics.softTransmissionPct.toFixed(1)}% · Mạch {metrics.vesselTransmissionPct.toFixed(1)}% · Pb {metrics.leadScatterTransmissionPct.toFixed(2)}% / Al {metrics.alPrimaryTransmissionPct.toFixed(1)}%
            </div>
          </div>
        </div>
      </section>

      {/* 4. 10-POINT PHYSICS VERIFICATION CHECKLIST */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Checklist kiểm thử vật lý (10/10 tiêu chí)
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Dùng khi chạy thử nghiệm trực tiếp trên lớp để xác nhận mối liên kết nhân quả giữa thanh trượt và kết quả đo.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs font-bold text-emerald-700 tabular-nums">
              {checkedCount}/{PHYSICS_CHECKLIST.length} đạt
            </span>
            <button
              type="button"
              onClick={() => setCheckedItems({})}
              className="px-2.5 py-1 rounded text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
            >
              Đặt lại checklist
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
          {PHYSICS_CHECKLIST.map((item, idx) => (
            <label
              key={item}
              className="flex items-start gap-2.5 p-2.5 rounded border border-slate-200 bg-slate-50 hover:border-sky-400 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={!!checkedItems[idx]}
                onChange={(e) => setCheckedItems((prev) => ({ ...prev, [idx]: e.target.checked }))}
                className="mt-0.5 accent-sky-600"
              />
              <span className="text-slate-800 leading-snug">{item}</span>
            </label>
          ))}
        </div>
      </section>

      {/* 5. TEXTBOOK REFERENCE PLATES */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="border-b border-slate-100 pb-2.5">
          <h3 className="text-sm font-semibold text-slate-900">
            Tư liệu đối chiếu trực tiếp SGK Vật lí 12 (Kết nối tri thức)
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Nhấn vào từng hình để phóng to khi đối chiếu trực tiếp với mô phỏng 3D trong buổi thuyết trình.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {REFERENCE_PLATES.map((plate) => (
            <button
              key={plate.src}
              type="button"
              onClick={() => !brokenImages[plate.src] && setSelectedPlate(plate.src)}
              className="text-left border border-slate-200 rounded-md overflow-hidden bg-slate-50 hover:border-sky-500 transition-colors cursor-pointer flex flex-col"
            >
              <div className="aspect-[4/3] w-full bg-slate-100 overflow-hidden flex items-center justify-center">
                {!brokenImages[plate.src] ? (
                  <img
                    src={plate.src}
                    alt={plate.title}
                    referrerPolicy="no-referrer"
                    onError={() => setBrokenImages((prev) => ({ ...prev, [plate.src]: true }))}
                    className="w-full h-full object-contain bg-white"
                  />
                ) : (
                  <div className="p-4 text-center text-xs text-slate-500">
                    Hình minh họa SGK: {plate.title}
                  </div>
                )}
              </div>
              <div className="p-3 space-y-1">
                <div className="text-xs font-semibold text-slate-900">{plate.title}</div>
                <p className="text-[11px] text-slate-600 leading-snug">{plate.caption}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {selectedPlate && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4"
          onClick={() => setSelectedPlate(null)}
        >
          <div className="bg-white rounded-lg p-3 max-w-4xl max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setSelectedPlate(null)}
                className="px-3 py-1 rounded text-xs font-semibold bg-slate-100 text-slate-800 hover:bg-slate-200 cursor-pointer"
              >
                Đóng ảnh
              </button>
            </div>
            <img src={selectedPlate} alt="Tư liệu SGK phóng to" referrerPolicy="no-referrer" className="max-h-[78vh] w-auto mx-auto" />
          </div>
        </div>
      )}
    </div>
  );
}
