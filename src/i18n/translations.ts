import type { Language } from "./AppContext";
import type { PresetKey } from "../physics/xrayPhysics";

export const UI_COPY = {
  vi: {
    brand: "Vật Lý 12 · Quang Học X-Quang",
    brandShort: "X-Quang 12",
    tabs: {
      lab3d: "Mô phỏng 3D",
      compare: "So sánh & Công thức",
      svg: "Sơ đồ tách lớp SVG",
      presentation: "Thuyết trình & Q&A",
    },
    actions: {
      resetOptimal: "Chuẩn chẩn đoán",
      studyGuidePdf: "Tài liệu & PDF",
      exportPdf: "Xuất PDF học tập",
      exportingPdf: "Đang tạo PDF...",
      notes: "Ghi chú",
      sources: "Nguồn trích dẫn",
      hideLabels: "Ẩn nhãn 3D",
      showLabels: "Hiện nhãn 3D",
      collapseReadout: "Thu gọn số liệu",
      expandReadout: "Mở số liệu",
      collapseDock: "Thu gọn bảng điều khiển (Xem toàn cảnh 3D)",
      expandDock: "Mở bảng điều khiển thông số",
      reset: "Reset",
    },
    cameras: {
      overview: "Tổng thể 3D",
      optics: "Quang hình (H.6.5)",
      anode: "Anode quay (H.6.6)",
      grid: "Lưới Chì–Nhôm (H.6.7)",
    },
    presets: {
      heading: "Kịch bản SGK:",
      wide: "1. Nguồn rộng — Nhòe biên lớn",
      narrow: "2. Nguồn hẹp + Chuẩn trực",
      grid: "3. Có lưới chống tán xạ (Chuẩn)",
    } satisfies Record<"heading" | PresetKey, string>,
    toggles: {
      anodeRotating: "Anode: QUAY",
      anodeStationary: "Anode: ĐỨNG YÊN",
      collimatorNarrow: "Chuẩn trực Chì: HẸP",
      collimatorWide: "Chuẩn trực Chì: MỞ",
      gridOn: "Lưới Pb–Al: BẬT",
      gridOff: "Lưới Pb–Al: TẮT",
      iodineOn: "Cản quang Iod: CÓ",
      iodineOff: "Cản quang Iod: KHÔNG",
      motionOn: "Cử động: CÓ",
      motionOff: "Cử động: NÍN THỞ",
    },
    sliders: {
      s: "Tiêu điểm (s)",
      d1: "Nguồn – Vật (d₁)",
      d2: "Vật – Bộ thu (d₂)",
      U: "Điện áp (U)",
      mA: "Dòng ống (mA)",
    },
    legend: {
      title: "Ký hiệu tia & thao tác 3D",
      electron: "Chùm electron gia tốc (e⁻)",
      primary: "Tia X sơ cấp & tia biên quang hình",
      scatter: "Tia X tán xạ Compton",
      dragActive: "Đang kéo khoảng cách d₂ trực tiếp...",
      dragHint: "Kéo khối cơ thể lên/xuống để đổi d₂ · Xoay bằng chuột trái",
    },
    labels3d: {
      electron: "Chùm electron",
      anode: "Anode quay & Tiêu điểm (s)",
      collimator: "Khẩu độ chuẩn trực Chì",
      phantom: "Cơ thể → Tim & Mạch vành (kéo đổi d₂)",
      scatter: "Tia X tán xạ Compton",
      grid: "Tấm chống tán xạ (Chì – Nhôm)",
      detector: "Bộ thu (Bóng tối & Bóng nửa tối)",
    },
    readout: {
      title: "Ảnh thu trên Detector",
      detectorCaption: "Ảnh mạch vành (H.6.4)",
      ug: "Bóng nửa tối Ug",
      mag: "Độ phóng đại M",
      sf: "Tỉ phần tán xạ (SF)",
      vesselTx: "Truyền qua mạch",
      contrast: "Tương phản mạch",
      formulasTitle: "Công thức & Mô hình Vật lý (Đồng bộ)",
    },
  },
  en: {
    brand: "Physics 12 · X-Ray Optics Lab",
    brandShort: "X-Ray 3D",
    tabs: {
      lab3d: "3D Simulation",
      compare: "Formulas & Compare",
      svg: "Layered SVG",
      presentation: "Slides & Q&A",
    },
    actions: {
      resetOptimal: "Optimal Preset",
      studyGuidePdf: "Study Guide & PDF",
      exportPdf: "Export Full PDF",
      exportingPdf: "Generating PDF...",
      notes: "Presenter Notes",
      sources: "Citations",
      hideLabels: "Hide 3D Labels",
      showLabels: "Show 3D Labels",
      collapseReadout: "Hide Readout",
      expandReadout: "Show Readout",
      collapseDock: "Hide Control Dock (Full 3D View)",
      expandDock: "Open Parameter Controls",
      reset: "Reset",
    },
    cameras: {
      overview: "3D Overview",
      optics: "Geometry (Fig. 6.5)",
      anode: "Rotating Anode (Fig. 6.6)",
      grid: "Pb–Al Grid (Fig. 6.7)",
    },
    presets: {
      heading: "Presets:",
      wide: "1. Wide Focal Spot — High Blur",
      narrow: "2. Narrow Spot + Collimator",
      grid: "3. Anti-Scatter Grid (Optimal)",
    } satisfies Record<"heading" | PresetKey, string>,
    toggles: {
      anodeRotating: "Anode: ROTATING",
      anodeStationary: "Anode: STATIONARY",
      collimatorNarrow: "Pb Collimator: NARROW",
      collimatorWide: "Pb Collimator: WIDE",
      gridOn: "Pb–Al Grid: ON",
      gridOff: "Pb–Al Grid: OFF",
      iodineOn: "Iodine Contrast: YES",
      iodineOff: "Iodine Contrast: NO",
      motionOn: "Motion: MOVING",
      motionOff: "Motion: BREATH-HOLD",
    },
    sliders: {
      s: "Focal Spot (s)",
      d1: "Source–Object (d₁)",
      d2: "Object–Detector (d₂)",
      U: "Tube Voltage (U)",
      mA: "Tube Current (mA)",
    },
    legend: {
      title: "Ray Colors & 3D Controls",
      electron: "Accelerated Electron Beam (e⁻)",
      primary: "Primary X-Ray Beam & Edge Rays",
      scatter: "Compton Scattered X-Rays",
      dragActive: "Dragging distance d₂ directly...",
      dragHint: "Drag thorax up/down to adjust d₂ · Orbit with left mouse / touch",
    },
    labels3d: {
      electron: "Electron beam",
      anode: "Rotating Anode & Focal Spot (s)",
      collimator: "Lead Collimator Aperture",
      phantom: "Thorax → Heart & Coronaries (drag d₂)",
      scatter: "Compton scattered X-rays",
      grid: "Anti-scatter Grid (Pb–Al)",
      detector: "Detector (Umbra & Penumbra)",
    },
    readout: {
      title: "Live Detector Radiograph",
      detectorCaption: "Coronary Angiogram (Fig. 6.4)",
      ug: "Penumbra Ug",
      mag: "Magnification M",
      sf: "Scatter Fraction (SF)",
      vesselTx: "Vessel Transmission",
      contrast: "Vessel Contrast",
      formulasTitle: "Unified Physics Equations (Live)",
    },
  },
} as const;

export function getCopy(lang: Language) {
  return UI_COPY[lang];
}

export function getLocalizedQuality(
  lang: Language,
  qualityLevel: "optimal" | "warning" | "poor",
  patientMotion: boolean,
  gridEnabled: boolean,
  collimatorNarrow: boolean,
  totalBlurMm: number
): { qualityText: string; diagnosticNote: string } {
  if (lang === "vi") {
    if (totalBlurMm > 0.45 && !gridEnabled) {
      return {
        qualityText: "Nhòe biên & Nhiễu cao",
        diagnosticNote:
          "Bóng nửa tối Ug lớn làm mờ ranh giới mạch vành, kết hợp thiếu lưới Pb–Al khiến tia tán xạ Compton nâng nền nhiễu và tụt tương phản.",
      };
    }
    if (totalBlurMm > 0.45) {
      return {
        qualityText: patientMotion ? "Nhòe do chuyển động" : "Nhòe bóng nửa tối",
        diagnosticNote: patientMotion
          ? "Cử động tim phổi trong thời gian chiếu tạo vùng nhòe biên; bệnh nhân cần nín thở khi chụp."
          : "Kích thước tiêu điểm s hoặc tỷ lệ d2/d1 lớn khiến vùng bóng nửa tối Ug và độ phóng đại M tăng.",
      };
    }
    if (!gridEnabled) {
      return {
        qualityText: "Nhiễu sương mù tán xạ",
        diagnosticNote:
          "Độ nhòe hình học Ug nhỏ nhưng thiếu lưới Chì–Nhôm nên tỉ phần tán xạ SF cao, làm giảm rõ rệt độ tương phản ảnh.",
      };
    }
    if (!collimatorNarrow) {
      return {
        qualityText: "Trường chiếu quá rộng",
        diagnosticNote:
          "Chuẩn trực Chì đang mở rộng làm tăng thể tích mô bị chiếu xạ và tăng lượng tia tán xạ phát sinh từ cơ thể.",
      };
    }
    return {
      qualityText: qualityLevel === "optimal" ? "Đạt chuẩn sắc nét" : "Cần kiểm tra",
      diagnosticNote:
        "Tiêu điểm nhỏ + khoảng cách tối ưu giảm nhòe hình học Ug; chuẩn trực giới hạn trường chiếu để giảm tán xạ; lưới Chì–Nhôm lọc tia xiên nâng độ tương phản.",
    };
  }

  if (totalBlurMm > 0.45 && !gridEnabled) {
    return {
      qualityText: "High Blur & Scatter",
      diagnosticNote:
        "Large geometric penumbra Ug blurs coronary borders while missing Pb–Al grid allows Compton scatter to raise fog and reduce contrast.",
    };
  }
  if (totalBlurMm > 0.45) {
    return {
      qualityText: patientMotion ? "Motion Unsharpness" : "Geometric Penumbra",
      diagnosticNote: patientMotion
        ? "Thoracic movement during exposure smears vessel edges; breath-hold minimizes motion blur."
        : "Large focal spot s or d2/d1 ratio expands penumbra width Ug and geometric magnification M.",
    };
  }
  if (!gridEnabled) {
    return {
      qualityText: "Scatter Fog Haze",
      diagnosticNote:
        "Geometric unsharpness Ug is low, but without the Pb–Al anti-scatter grid, oblique scatter raises SF and compresses contrast.",
    };
  }
  if (!collimatorNarrow) {
    return {
      qualityText: "Wide Field Exposure",
      diagnosticNote:
        "Open lead collimator illuminates extra tissue volume, increasing Compton scatter generation inside the thorax.",
    };
  }
  return {
    qualityText: qualityLevel === "optimal" ? "Diagnostic Optimal" : "Check Parameters",
    diagnosticNote:
      "Small focal spot + optimal distances minimize Ug; lead collimation limits irradiated volume; Pb–Al grid rejects oblique scatter to boost contrast.",
  };
}
