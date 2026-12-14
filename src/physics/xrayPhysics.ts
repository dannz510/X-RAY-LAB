export interface XRayParams {
  s: number; // Kích thước tiêu điểm hiệu dụng (mm), [0.2, 4.0]
  d1: number; // Khoảng cách nguồn - vật (cm), [40, 120]
  d2: number; // Khoảng cách vật - bộ thu (cm), [5, 50]
  U: number; // Hiệu điện thế ống tia X (kV), [40, 120]
  mA: number; // Cường độ dòng điện ống (mA), [50, 400]
  anodeRotating: boolean; // Anode quay (3600-10000 rpm) vs Đứng yên
  collimatorNarrow: boolean; // Khẩu độ chuẩn trực chì trước cơ thể
  gridEnabled: boolean; // Tấm chống tán xạ Chì - Nhôm trên bộ thu
  contrastAgent: boolean; // Thuốc cản quang Iod (Z=53) trong mạch vành
  patientMotion: boolean; // Chuyển động nhẹ của bệnh nhân (nhòe do chuyển động)
}

export type PresetKey = "wide" | "narrow" | "grid";

export const PARAM_BOUNDS = {
  s: { min: 0.2, max: 4.0, step: 0.1 },
  d1: { min: 40, max: 120, step: 5 },
  d2: { min: 5, max: 50, step: 1 },
  U: { min: 40, max: 120, step: 5 },
  mA: { min: 50, max: 400, step: 25 },
} as const;

export const TEXTBOOK_PRESETS: Record<
  PresetKey,
  { label: string; shortLabel: string; description: string; params: XRayParams }
> = {
  wide: {
    label: "1. Nguồn rộng — Nhòe biên lớn",
    shortLabel: "Nguồn rộng",
    description: "Tiêu điểm Anode lớn (3.2 mm), khẩu độ mở rộng, tắt lưới chống tán xạ.",
    params: {
      s: 3.2,
      d1: 65,
      d2: 28,
      U: 85,
      mA: 200,
      anodeRotating: true,
      collimatorNarrow: false,
      gridEnabled: false,
      contrastAgent: true,
      patientMotion: false,
    },
  },
  narrow: {
    label: "2. Nguồn hẹp + Chuẩn trực",
    shortLabel: "Nguồn hẹp",
    description: "Thu hẹp tiêu điểm (0.6 mm) và khóa khẩu độ chuẩn trực chì, chưa bật lưới chống tán xạ.",
    params: {
      s: 0.6,
      d1: 100,
      d2: 10,
      U: 85,
      mA: 200,
      anodeRotating: true,
      collimatorNarrow: true,
      gridEnabled: false,
      contrastAgent: true,
      patientMotion: false,
    },
  },
  grid: {
    label: "3. Có lưới chống tán xạ (Chuẩn)",
    shortLabel: "Có lưới chống tán xạ",
    description: "Tiêu điểm nhỏ (0.6 mm), chuẩn trực giới hạn trường chiếu và bật lưới Chì – Nhôm.",
    params: {
      s: 0.6,
      d1: 100,
      d2: 10,
      U: 80,
      mA: 200,
      anodeRotating: true,
      collimatorNarrow: true,
      gridEnabled: true,
      contrastAgent: true,
      patientMotion: false,
    },
  },
};

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function sanitizeParams(raw: XRayParams): XRayParams {
  return {
    ...raw,
    s: clamp(raw.s, PARAM_BOUNDS.s.min, PARAM_BOUNDS.s.max),
    d1: clamp(raw.d1, PARAM_BOUNDS.d1.min, PARAM_BOUNDS.d1.max),
    d2: clamp(raw.d2, PARAM_BOUNDS.d2.min, PARAM_BOUNDS.d2.max),
    U: clamp(raw.U, PARAM_BOUNDS.U.min, PARAM_BOUNDS.U.max),
    mA: clamp(raw.mA, PARAM_BOUNDS.mA.min, PARAM_BOUNDS.mA.max),
  };
}

export interface XRayMetrics {
  Ug: number; // Bề rộng bóng nửa tối (mm)
  magnification: number; // Độ phóng đại hình học M = (d1 + d2) / d1
  relativeIntensityPct: number; // Cường độ tương đối theo nghịch đảo bình phương (%)
  photonFluxRelPct: number; // Lượng photon tương đối tỉ lệ với mA và U^2 (%)
  motionBlurMm: number; // Độ nhòe do chuyển động (mm)
  totalBlurMm: number; // Tổng độ nhòe hiệu dụng (mm)
  WdKeV: number; // Động năng cực đại electron (keV)
  WdJoules: number; // Động năng cực đại electron (J)
  lambdaMinPm: number; // Bước sóng tia X ngắn nhất (pm)
  effectiveEnergyKeV: number; // Năng lượng photon hiệu dụng của phổ hãm (~0.48 eU)
  actualFocalSpotMm: number; // Kích thước tiêu điểm thực trên mặt vát 19° (mm)
  tubePowerKw: number; // Công suất điện ống tia X (kW)
  anodePeakTempC: number; // Nhiệt độ đỉnh ước tính trên vệt tiêu điểm (°C)
  muSoft: number; // Hệ số suy giảm mô mềm (cm^-1)
  muVessel: number; // Hệ số suy giảm mạch máu (có/không cản quang) (cm^-1)
  muLead: number; // Hệ số suy giảm quy ước của Chì tại E_eff (cm^-1)
  muAl: number; // Hệ số suy giảm quy ước của Nhôm tại E_eff (cm^-1)
  softTransmissionPct: number; // I_mô / I0 qua mô mềm (4.0 cm) (%)
  vesselTransmissionPct: number; // I_mạch / I0 qua vùng mạch (0.45 cm mạch + 3.55 cm mô) (%)
  leadScatterTransmissionPct: number; // I/I0 qua 2.4 mm vách Chì (mô hình giả định tại E_eff) (%)
  alPrimaryTransmissionPct: number; // I/I0 qua 2.2 mm khe Nhôm (mô hình giả định tại E_eff) (%)
  primarySoftSignal: number; // Tín hiệu tia sơ cấp chuẩn hóa tới Detector (mô mềm)
  primaryVesselSignal: number; // Tín hiệu tia sơ cấp chuẩn hóa tới Detector (mạch vành)
  scatterSignal: number; // Tín hiệu tia tán xạ chuẩn hóa tới Detector
  scatterFractionPct: number; // Tỉ phần tán xạ SF = Is / (Ip + Is) (%)
  scatterToPrimaryPct: number; // Tỉ số tán xạ / sơ cấp SPR = Is / Ip (%)
  vesselContrastPct: number; // Độ tương phản Michelson giữa mô mềm & mạch (%)
  thermalWarning: boolean; // Cảnh báo quá nhiệt cục bộ trên Anode
  thermalWarningText: string;
  qualityLevel: "optimal" | "warning" | "poor";
  qualityText: string;
  diagnosticNote: string;
}

const ELEMENTARY_CHARGE = 1.60217663e-19;
// h*c / e in keV·pm = 1239.84198
const HC_OVER_E_KEV_PM = 1239.842;
const ANODE_BEVEL_RAD = (19 * Math.PI) / 180; // Mặt vát bia 19° (Line Focus Principle)

export function computeXRayMetrics(rawParams: XRayParams): XRayMetrics {
  const p = sanitizeParams(rawParams);

  // 1. Quang hình học: Ug = s * (d2 / d1), M = (d1 + d2) / d1
  const Ug = p.s * (p.d2 / p.d1);
  const magnification = (p.d1 + p.d2) / p.d1;
  const sdd = p.d1 + p.d2;
  const relativeIntensityPct = Math.pow(110 / sdd, 2) * 100;
  const photonFluxRelPct = (p.mA / 200) * Math.pow(p.U / 80, 2) * 100;

  const motionBlurMm = p.patientMotion ? 0.55 : 0;
  const totalBlurMm = Math.sqrt(Ug * Ug + motionBlurMm * motionBlurMm);

  // 2. Động học electron & Phổ lượng tử Duane-Hunt
  const WdKeV = p.U;
  const WdJoules = p.U * 1e3 * ELEMENTARY_CHARGE;
  const lambdaMinPm = HC_OVER_E_KEV_PM / p.U;
  const effectiveEnergyKeV = 0.48 * p.U;

  // 3. Nguyên lý tiêu điểm đường (Line Focus) & Nhiệt học Anode quay
  const actualFocalSpotMm = p.s / Math.sin(ANODE_BEVEL_RAD);
  const tubePowerKw = (p.U * p.mA) / 1000;
  const thermalPowerKw = tubePowerKw * 0.99; // ~99% thành nhiệt, ~1% thành tia X
  const spotAreaFactor = Math.max(0.25, p.s * actualFocalSpotMm);
  const deltaTRotating = (thermalPowerKw * 115) / Math.sqrt(spotAreaFactor);
  const deltaTStationary = (thermalPowerKw * 780) / spotAreaFactor;
  const anodePeakTempC = Math.round(
    320 + (p.anodeRotating ? deltaTRotating : deltaTStationary)
  );

  // 4. Định luật suy giảm bức xạ I = I0 * exp(-mu(E_eff) * x)
  // Bộ thông số vật liệu giả định theo E_eff = 0.48 * U (keV)
  const energyFactor = Math.pow(80 / p.U, 0.68);
  const muSoft = 0.16 * energyFactor;
  const muVessel = p.contrastAgent ? 1.45 * energyFactor : 0.19 * energyFactor;

  const softTransmissionPct = Math.exp(-muSoft * 4.0) * 100;
  const vesselTransmissionPct = Math.exp(-muSoft * 3.55 - muVessel * 0.45) * 100;

  const muLead = 24.5 * Math.pow(80 / p.U, 1.35);
  const muAl = 0.52 * Math.pow(80 / p.U, 0.85);
  const leadScatterTransmissionPct = Math.exp(-muLead * 0.24) * 100;
  const alPrimaryTransmissionPct = Math.exp(-muAl * 0.22) * 100;

  // 5. Mô hình thống nhất Tín hiệu Sơ cấp (Ip) vs Tín hiệu Tán xạ (Is) tại Detector
  const fluxScale = (p.mA / 200) * (relativeIntensityPct / 100) * Math.pow(p.U / 80, 1.15);
  const gridPrimaryFactor = p.gridEnabled ? (alPrimaryTransmissionPct / 100) * 0.88 : 1.0;

  const primarySoftSignal = (softTransmissionPct / 100) * fluxScale * gridPrimaryFactor;
  const primaryVesselSignal = (vesselTransmissionPct / 100) * fluxScale * gridPrimaryFactor;

  // Tỉ số tán xạ/sơ cấp (SPR) trước lưới tăng theo điện áp (kV) và độ mở trường chiếu (chuẩn trực)
  const preGridSPR =
    (0.32 + ((p.U - 40) / 80) * 0.36) * (p.collimatorNarrow ? 0.62 : 1.18);
  const gridScatterTransmission = p.gridEnabled ? 0.11 : 1.0;
  const scatterSignal =
    ((softTransmissionPct / 100) * fluxScale) * preGridSPR * gridScatterTransmission;

  const totalSignal = primarySoftSignal + scatterSignal;
  const scatterFractionPct = totalSignal > 0 ? (scatterSignal / totalSignal) * 100 : 0;
  const scatterToPrimaryPct = primarySoftSignal > 0 ? (scatterSignal / primarySoftSignal) * 100 : 0;

  const vesselContrastPct =
    primarySoftSignal + primaryVesselSignal + 2 * scatterSignal > 0
      ? ((primarySoftSignal - primaryVesselSignal) /
          (primarySoftSignal + primaryVesselSignal + 2 * scatterSignal)) *
        100
      : 0;

  const thermalWarning = !p.anodeRotating || p.s < 0.6 || anodePeakTempC > 2600;
  let thermalWarningText = "";
  if (!p.anodeRotating) {
    thermalWarningText = `Anode đứng yên: ~99% động năng (${thermalPowerKw.toFixed(1)} kW) dồn vào 1 điểm cố định khiến nhiệt độ vọt lên ~${anodePeakTempC}°C (nguy cơ nóng chảy bia Vonfram 3422°C).`;
  } else if (p.s < 0.6 || anodePeakTempC > 2600) {
    thermalWarningText = `Cảnh báo tải nhiệt tiêu điểm nhỏ (s = ${p.s.toFixed(1)} mm): cần Anode quay phân bố nhiệt dọc vành khuyên (focal track) và mặt vát 19° theo nguyên lý tiêu điểm đường.`;
  }

  let qualityLevel: "optimal" | "warning" | "poor" = "optimal";
  let qualityText = "Đạt chuẩn sắc nét";
  let diagnosticNote =
    "Tiêu điểm nhỏ + khoảng cách tối ưu giảm nhòe hình học Ug; chuẩn trực giới hạn trường chiếu để giảm tán xạ; lưới Chì–Nhôm lọc tia xiên nâng độ tương phản.";

  if (totalBlurMm > 0.45 && !p.gridEnabled) {
    qualityLevel = "poor";
    qualityText = "Nhòe biên & Nhiễu cao";
    diagnosticNote =
      "Bóng nửa tối Ug lớn làm mờ ranh giới mạch vành, kết hợp thiếu lưới Pb–Al khiến tia tán xạ Compton nâng nền nhiễu và tụt tương phản.";
  } else if (totalBlurMm > 0.45) {
    qualityLevel = "warning";
    qualityText = p.patientMotion ? "Nhòe do chuyển động" : "Nhòe bóng nửa tối";
    diagnosticNote = p.patientMotion
      ? "Cử động tim phổi trong thời gian chiếu tạo vùng nhòe biên; bệnh nhân cần nín thở khi chụp."
      : "Kích thước tiêu điểm s hoặc tỷ lệ d2/d1 lớn khiến vùng bóng nửa tối Ug và độ phóng đại M tăng.";
  } else if (!p.gridEnabled) {
    qualityLevel = "warning";
    qualityText = "Nhiễu sương mù tán xạ";
    diagnosticNote =
      "Độ nhòe hình học Ug nhỏ nhưng thiếu lưới Chì–Nhôm nên tỉ phần tán xạ SF cao, làm giảm rõ rệt độ tương phản ảnh.";
  } else if (!p.collimatorNarrow) {
    qualityLevel = "warning";
    qualityText = "Trường chiếu quá rộng";
    diagnosticNote =
      "Chuẩn trực Chì đang mở rộng làm tăng thể tích mô bị chiếu xạ và tăng lượng tia tán xạ phát sinh từ cơ thể.";
  }

  return {
    Ug,
    magnification,
    relativeIntensityPct,
    photonFluxRelPct,
    motionBlurMm,
    totalBlurMm,
    WdKeV,
    WdJoules,
    lambdaMinPm,
    effectiveEnergyKeV,
    actualFocalSpotMm,
    tubePowerKw,
    anodePeakTempC,
    muSoft,
    muVessel,
    muLead,
    muAl,
    softTransmissionPct,
    vesselTransmissionPct,
    leadScatterTransmissionPct,
    alPrimaryTransmissionPct,
    primarySoftSignal,
    primaryVesselSignal,
    scatterSignal,
    scatterFractionPct,
    scatterToPrimaryPct,
    vesselContrastPct,
    thermalWarning,
    thermalWarningText,
    qualityLevel,
    qualityText,
    diagnosticNote,
  };
}
