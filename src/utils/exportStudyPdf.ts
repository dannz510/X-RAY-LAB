import html2canvas from "html2canvas-pro";
import { jsPDF } from "jspdf";
import { CITATIONS } from "../data/citations";
import type { Language } from "../i18n/AppContext";
import type { XRayMetrics, XRayParams } from "../physics/xrayPhysics";

async function loadImageAsDataUrl(src: string): Promise<string> {
  try {
    const res = await fetch(src);
    if (!res.ok) return "";
    const blob = await res.blob();
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === "string" ? reader.result : "");
      reader.onerror = () => resolve("");
      reader.readAsDataURL(blob);
    });
  } catch {
    return "";
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildDetectorSnapshotDataUrl(params: XRayParams, metrics: XRayMetrics): string {
  const canvas = document.createElement("canvas");
  canvas.width = 240;
  canvas.height = 240;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const w = canvas.width;
  const h = canvas.height;

  const signalExposure = Math.min(72, Math.max(12, metrics.primarySoftSignal * 120));
  const bgLum = Math.round(Math.min(232, Math.max(148, 155 + signalExposure)));
  ctx.fillStyle = `rgb(${bgLum}, ${bgLum + 2}, ${bgLum + 6})`;
  ctx.fillRect(0, 0, w, h);

  const blurPx = Math.min(11, Math.max(0.2, metrics.totalBlurMm * 6.5));
  const magScale = Math.min(1.52, Math.max(0.88, metrics.magnification / 1.1));
  const vesselAlpha = params.contrastAgent
    ? Math.min(0.94, Math.max(0.42, 0.42 + (metrics.vesselContrastPct / 100) * 1.15))
    : Math.min(0.28, Math.max(0.11, 0.11 + (metrics.vesselContrastPct / 100) * 0.65));

  ctx.save();
  ctx.translate(w * 0.5, h * 0.5);
  ctx.scale(magScale, magScale);
  ctx.translate(-w * 0.5, -h * 0.5);
  ctx.filter = `blur(${blurPx.toFixed(2)}px)`;

  ctx.fillStyle = "rgba(30, 41, 59, 0.18)";
  ctx.beginPath();
  ctx.ellipse(w * 0.3, h * 0.48, 46, 80, 0.08, 0, Math.PI * 2);
  ctx.ellipse(w * 0.7, h * 0.48, 48, 80, -0.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(248, 250, 252, 0.28)";
  ctx.fillRect(w * 0.45, 10, w * 0.1, h - 20);

  ctx.fillStyle = "rgba(148, 163, 184, 0.55)";
  ctx.beginPath();
  ctx.ellipse(w * 0.56, h * 0.54, 52, 64, -0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = `rgba(15, 23, 42, ${vesselAlpha.toFixed(2)})`;
  ctx.lineCap = "round";
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(w * 0.47, h * 0.34);
  ctx.quadraticCurveTo(w * 0.54, h * 0.44, w * 0.62, h * 0.58);
  ctx.quadraticCurveTo(w * 0.67, h * 0.68, w * 0.72, h * 0.77);
  ctx.stroke();

  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(w * 0.52, h * 0.38);
  ctx.quadraticCurveTo(w * 0.68, h * 0.44, w * 0.74, h * 0.58);
  ctx.moveTo(w * 0.45, h * 0.36);
  ctx.quadraticCurveTo(w * 0.38, h * 0.52, w * 0.44, h * 0.7);
  ctx.stroke();

  ctx.restore();

  if (params.collimatorNarrow) {
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.fillRect(0, 0, 20, h);
    ctx.fillRect(w - 20, 0, 20, h);
  }

  const scatterRatio = metrics.scatterFractionPct / 100;
  if (scatterRatio > 0.04) {
    const fogAlpha = Math.min(0.65, Math.max(0, (scatterRatio - 0.03) * 1.18));
    ctx.fillStyle = `rgba(241, 245, 249, ${fogAlpha.toFixed(2)})`;
    ctx.fillRect(0, 0, w, h);
  }

  return canvas.toDataURL("image/png");
}

export async function exportStudyGuidePdf(
  params: XRayParams,
  metrics: XRayMetrics,
  lang: Language
): Promise<void> {
  const imagePaths = [
    "/assets/aistudio/image_fa742968.png",
    "/assets/aistudio/image_2c0bcc6a.png",
    "/assets/aistudio/image_b5f9847a.png",
    "/assets/aistudio/image_b051b556.png",
    "/assets/aistudio/image_b9ce44ce.png",
    "/assets/aistudio/image_c1737011.png",
    "/assets/aistudio/image_f05d0476.png",
    "/assets/aistudio/image_381edc13.png",
  ];

  const loadedImages = await Promise.all(imagePaths.map((p) => loadImageAsDataUrl(p)));
  const imgMap: Record<string, string> = {};
  imagePaths.forEach((p, idx) => {
    imgMap[p] = loadedImages[idx];
  });
  const detectorDataUrl = buildDetectorSnapshotDataUrl(params, metrics);

  const isVi = lang === "vi";
  const pageStyle =
    "width:794px;min-height:1120px;padding:34px 38px;background:#ffffff;color:#0f172a;font-family:'Plus Jakarta Sans',Arial,sans-serif;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;";
  const h2Style =
    "font-size:15px;font-weight:700;color:#0369a1;border-bottom:1.5px solid #e2e8f0;padding-bottom:4px;margin:14px 0 8px;";
  const boxStyle =
    "background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;padding:10px 12px;font-size:11.5px;line-height:1.5;";

  const page1Html = `
    <div style="${pageStyle}">
      <div>
        <div style="border-bottom:2px solid #0284c7;padding-bottom:10px;margin-bottom:14px;">
          <div style="font-size:11px;font-weight:700;color:#0284c7;text-transform:uppercase;letter-spacing:0.06em;">
            ${isVi ? "Chuyên đề Vật lí 12 · Kết nối tri thức với cuộc sống" : "Physics 12 · Diagnostic X-Ray Optics"}
          </div>
          <h1 style="font-size:20px;font-weight:800;margin:4px 0 4px;color:#0f172a;">
            ${isVi ? "Tài liệu học tập: Cải thiện độ sắc nét hình ảnh chụp X-quang" : "Study Guide: Improving X-Ray Image Sharpness & Contrast"}
          </h1>
          <div style="font-size:11px;color:#475569;">
            ${isVi ? "Tổng hợp lý thuyết cốt lõi, hệ phương trình vật lý, ảnh mô phỏng hiện tại, sơ đồ minh họa và nguồn trích dẫn chuẩn." : "Complete theory, unified physics equations, live simulation snapshot, reference diagrams, and full citations."}
          </div>
        </div>

        <h2 style="${h2Style}">${isVi ? "I. Chuỗi nhân quả & Mục tiêu cải thiện ảnh X-quang" : "I. Causal Imaging Chain & Clinical Objectives"}</h2>
        <div style="${boxStyle}">
          <strong>${isVi ? "Chuỗi nhân quả:" : "Causal chain:"}</strong>
          Catốt ($e^-$) → Anốt quay $19^\\circ$ (Tiêu điểm $s$) → Khẩu độ chuẩn trực Chì → Cơ thể (Lồng ngực – Tim – Mạch vành) → Tán xạ Compton → Lưới Chì–Nhôm → Detector.<br/>
          • <strong>${isVi ? "Độ sắc nét (Sharpness):" : "Spatial Sharpness:"}</strong> ${isVi ? "Giảm vùng nhòe biên bóng nửa tối Ug để thấy rõ nhánh mạch vành cỡ milimet (Hình 6.4)." : "Minimize geometric penumbra Ug to resolve millimeter coronary branches (Fig. 6.4)."}<br/>
          • <strong>${isVi ? "Độ tương phản (Contrast):" : "Image Contrast:"}</strong> ${isVi ? "Tăng chênh lệch tín hiệu giữa mô mềm, xương và mạch máu chứa thuốc cản quang Iod (Z=53), đồng thời chặn tia tán xạ." : "Increase attenuation difference using Iodine contrast (Z=53) and reject Compton scatter fog."}
        </div>

        <h2 style="${h2Style}">${isVi ? "II. Lý thuyết trọng tâm (3 cơ chế vật lý chính)" : "II. Core Theory (3 Physical Mechanisms)"}</h2>
        <div style="font-size:11.5px;line-height:1.55;color:#1e293b;">
          <p style="margin:0 0 6px;"><strong>1. ${isVi ? "Quang hình học & Vùng bóng nửa tối (Hình 6.5):" : "Projection Geometry & Penumbra (Fig. 6.5):"}</strong> ${isVi ? "Tia X truyền thẳng từ mọi điểm trên tiêu điểm kích thước s. Theo định lý Talet, bề rộng bóng nửa tối Ug = s · (d₂ / d₁) và độ phóng đại hình học M = (d₁ + d₂) / d₁. Muốn ảnh nét cần thu hẹp s, đặt vật sát bộ thu (d₂ nhỏ) và nguồn đủ xa (d₁ lớn)." : "Straight-line projection from a finite focal spot s produces penumbra Ug = s · (d₂ / d₁) and magnification M = (d₁ + d₂) / d₁. Small s, small d₂, and large d₁ maximize sharpness."}</p>
          <p style="margin:0 0 6px;"><strong>2. ${isVi ? "Anode quay, Nguyên lý tiêu điểm đường (19°) & Chuẩn trực (Hình 6.6):" : "Rotating Anode, Line Focus (19°) & Collimation (Fig. 6.6):"}</strong> ${isVi ? "~99% động năng electron Wđ = e|U| chuyển thành nhiệt trên bia Vonfram–Rheni, chỉ ~1% sinh bức xạ X. Đĩa Anode quay 360° phân bố nhiệt trên vòng tròn (focal track), kết hợp mặt vát 19° (s_thực = s / sin 19°) giữ tiêu điểm biểu kiến nhỏ mà không nóng chảy. Khẩu độ lá Chì ở cửa sổ thoát giới hạn trường chiếu để giảm thể tích mô sinh tán xạ." : "~99% of electron kinetic energy turns into heat. Spinning the 19°-beveled Tungsten–Rhenium target distributes heat along a circular focal track while preserving a small effective spot. Lead collimators limit the illuminated volume."}</p>
          <p style="margin:0 0 6px;"><strong>3. ${isVi ? "Lưới chống tán xạ Chì–Nhôm (Hình 6.7) & Cản quang:" : "Pb–Al Anti-Scatter Grid (Fig. 6.7) & Attenuation:"}</strong> ${isVi ? "Lưới gồm lá Chì (Z=82, hấp thụ mạnh theo Z³) xen kẽ khe Nhôm (Z=13, bền cơ học và truyền tia tốt). Vách Chì chặn tia tán xạ đi lệch hướng, giữ lại tia sơ cấp đi thẳng giúp giảm tỉ phần tán xạ SF và nâng rõ rệt độ tương phản." : "Alternating Lead septa (Z=82) and Aluminum interspacers (Z=13) absorb oblique Compton scatter while transmitting primary rays, drastically lowering scatter fraction SF and boosting contrast."}</p>
        </div>

        <h2 style="${h2Style}">${isVi ? "III. Ảnh chụp Detector & Thông số mô phỏng hiện tại" : "III. Live Simulation Snapshot & Computed Metrics"}</h2>
        <div style="display:flex;gap:14px;align-items:center;${boxStyle}">
          ${detectorDataUrl ? `<img src="${detectorDataUrl}" style="width:136px;height:136px;border-radius:4px;border:1px solid #94a3b8;flex-shrink:0;" />` : ""}
          <div style="flex:1;font-size:11px;line-height:1.55;">
            <div><strong>${isVi ? "Đầu vào:" : "Inputs:"}</strong> s = ${params.s.toFixed(1)} mm · d₁ = ${params.d1} cm · d₂ = ${params.d2} cm · U = ${params.U} kV · I = ${params.mA} mA</div>
            <div><strong>${isVi ? "Cấu hình:" : "Hardware:"}</strong> Anode ${params.anodeRotating ? (isVi ? "QUAY" : "ROTATING") : (isVi ? "ĐỨNG YÊN" : "STATIONARY")} · ${isVi ? "Chuẩn trực" : "Collimator"} ${params.collimatorNarrow ? "HẸP" : "MỞ"} · ${isVi ? "Lưới Pb–Al" : "Grid"} ${params.gridEnabled ? "ON" : "OFF"} · Iod ${params.contrastAgent ? "ON" : "OFF"}</div>
            <div><strong>${isVi ? "Kết quả đo:" : "Measured Outputs:"}</strong> U<sub>g</sub> = <strong>${metrics.Ug.toFixed(3)} mm</strong> · M = <strong>${metrics.magnification.toFixed(2)}×</strong> · SF = <strong>${metrics.scatterFractionPct.toFixed(1)}%</strong> · SPR = <strong>${metrics.scatterToPrimaryPct.toFixed(0)}%</strong></div>
            <div><strong>${isVi ? "Năng lượng & Nhiệt:" : "Energy & Thermal:"}</strong> W<sub>đ</sub> = ${metrics.WdKeV} keV · λ<sub>min</sub> = ${metrics.lambdaMinPm.toFixed(1)} pm · s<sub>thực</sub> = ${metrics.actualFocalSpotMm.toFixed(2)} mm · T<sub>đỉnh</sub> ≈ ${metrics.anodePeakTempC}°C</div>
          </div>
        </div>
      </div>
      <div style="font-size:10px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:6px;display:flex;justify-content:space-between;">
        <span>${isVi ? "Trang 1 / 4 · Tài liệu học tập Quang học X-quang (Vật lí 12)" : "Page 1 / 4 · X-Ray Optics Study Guide (Physics 12)"}</span>
        <span>${new Date().toLocaleDateString(isVi ? "vi-VN" : "en-US")}</span>
      </div>
    </div>
  `;

  const page2Html = `
    <div style="${pageStyle}">
      <div>
        <h2 style="${h2Style}">${isVi ? "IV. Bảng công thức Vật lý đầy đủ & Thế số trực tiếp" : "IV. Complete Physics Equations & Live Substitution"}</h2>
        <table style="width:100%;border-collapse:collapse;font-size:11px;margin-bottom:14px;">
          <thead>
            <tr style="background:#f1f5f9;text-align:left;">
              <th style="padding:7px;border:1px solid #cbd5e1;">${isVi ? "Đại lượng" : "Quantity"}</th>
              <th style="padding:7px;border:1px solid #cbd5e1;">${isVi ? "Công thức" : "Formula"}</th>
              <th style="padding:7px;border:1px solid #cbd5e1;">${isVi ? "Giá trị hiện tại" : "Current Value"}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding:7px;border:1px solid #cbd5e1;">${isVi ? "Bề rộng bóng nửa tối (Talet)" : "Geometric Penumbra (Ug)"}</td>
              <td style="padding:7px;border:1px solid #cbd5e1;font-family:monospace;">U_g = s · (d₂ / d₁)</td>
              <td style="padding:7px;border:1px solid #cbd5e1;font-family:monospace;">${metrics.Ug.toFixed(3)} mm</td>
            </tr>
            <tr>
              <td style="padding:7px;border:1px solid #cbd5e1;">${isVi ? "Độ phóng đại hình học" : "Geometric Magnification (M)"}</td>
              <td style="padding:7px;border:1px solid #cbd5e1;font-family:monospace;">M = (d₁ + d₂) / d₁</td>
              <td style="padding:7px;border:1px solid #cbd5e1;font-family:monospace;">${metrics.magnification.toFixed(2)}×</td>
            </tr>
            <tr>
              <td style="padding:7px;border:1px solid #cbd5e1;">${isVi ? "Động năng cực đại electron" : "Electron Kinetic Energy"}</td>
              <td style="padding:7px;border:1px solid #cbd5e1;font-family:monospace;">W_đ = e · |U|</td>
              <td style="padding:7px;border:1px solid #cbd5e1;font-family:monospace;">${metrics.WdKeV} keV (${(metrics.WdJoules * 1e14).toFixed(2)}×10⁻¹⁴ J)</td>
            </tr>
            <tr>
              <td style="padding:7px;border:1px solid #cbd5e1;">${isVi ? "Bước sóng giới hạn Duane–Hunt" : "Duane–Hunt Cutoff Wavelength"}</td>
              <td style="padding:7px;border:1px solid #cbd5e1;font-family:monospace;">λ_min = (h·c) / (e·|U|)</td>
              <td style="padding:7px;border:1px solid #cbd5e1;font-family:monospace;">${metrics.lambdaMinPm.toFixed(1)} pm</td>
            </tr>
            <tr>
              <td style="padding:7px;border:1px solid #cbd5e1;">${isVi ? "Nguyên lý tiêu điểm đường (19°)" : "Line Focus Principle (19°)"}</td>
              <td style="padding:7px;border:1px solid #cbd5e1;font-family:monospace;">s_thực = s / sin(19°)</td>
              <td style="padding:7px;border:1px solid #cbd5e1;font-family:monospace;">${metrics.actualFocalSpotMm.toFixed(2)} mm (T ≈ ${metrics.anodePeakTempC}°C)</td>
            </tr>
            <tr>
              <td style="padding:7px;border:1px solid #cbd5e1;">${isVi ? "Định luật suy giảm Beer–Lambert" : "Exponential Attenuation"}</td>
              <td style="padding:7px;border:1px solid #cbd5e1;font-family:monospace;">I = I₀ · e^(−μ(E_eff)·x)</td>
              <td style="padding:7px;border:1px solid #cbd5e1;font-family:monospace;">Mô: ${metrics.softTransmissionPct.toFixed(1)}% · Mạch: ${metrics.vesselTransmissionPct.toFixed(1)}% · Pb: ${metrics.leadScatterTransmissionPct.toFixed(2)}%</td>
            </tr>
            <tr>
              <td style="padding:7px;border:1px solid #cbd5e1;">${isVi ? "Tỉ phần tán xạ & Tỉ số SPR" : "Scatter Fraction & SPR"}</td>
              <td style="padding:7px;border:1px solid #cbd5e1;font-family:monospace;">SF = I_s/(I_p+I_s) · SPR = I_s/I_p</td>
              <td style="padding:7px;border:1px solid #cbd5e1;font-family:monospace;">SF = ${metrics.scatterFractionPct.toFixed(1)}% · SPR = ${metrics.scatterToPrimaryPct.toFixed(0)}%</td>
            </tr>
          </tbody>
        </table>

        <h2 style="${h2Style}">${isVi ? "V. Tư liệu trực tiếp SGK Vật lí 12 (Hình 6.4 – 6.7)" : "V. Textbook Reference Plates (Physics 12, Figs. 6.4–6.7)"}</h2>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div style="border:1px solid #cbd5e1;border-radius:6px;padding:8px;background:#f8fafc;">
            ${imgMap["/assets/aistudio/image_fa742968.png"] ? `<img src="${imgMap["/assets/aistudio/image_fa742968.png"]}" style="width:100%;height:260px;object-fit:contain;background:#fff;" />` : ""}
            <div style="font-size:10.5px;font-weight:600;margin-top:6px;">${isVi ? "SGK Trang 1: Ảnh mạch vành (H.6.4), bóng nửa tối (H.6.5), tiêu điểm Anode (H.6.6)" : "Textbook Page 1: Coronary angiogram (Fig. 6.4), penumbra (Fig. 6.5), anode focus (Fig. 6.6)"}</div>
          </div>
          <div style="border:1px solid #cbd5e1;border-radius:6px;padding:8px;background:#f8fafc;">
            ${imgMap["/assets/aistudio/image_2c0bcc6a.png"] ? `<img src="${imgMap["/assets/aistudio/image_2c0bcc6a.png"]}" style="width:100%;height:260px;object-fit:contain;background:#fff;" />` : ""}
            <div style="font-size:10.5px;font-weight:600;margin-top:6px;">${isVi ? "SGK Trang 2: Tấm chống tán xạ Chì–Nhôm (H.6.7) và câu hỏi tổng kết" : "Textbook Page 2: Pb–Al anti-scatter grid (Fig. 6.7) & summary question"}</div>
          </div>
        </div>
      </div>
      <div style="font-size:10px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:6px;display:flex;justify-content:space-between;">
        <span>${isVi ? "Trang 2 / 4 · Hệ công thức & Hình ảnh SGK" : "Page 2 / 4 · Formulas & Textbook Figures"}</span>
        <span>Vật lí 12</span>
      </div>
    </div>
  `;

  const page3Html = `
    <div style="${pageStyle}">
      <div>
        <h2 style="${h2Style}">${isVi ? "VI. Bộ hình ảnh nguyên lý kỹ thuật chuyên sâu" : "VI. Engineering & Medical Physics Diagrams"}</h2>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div style="border:1px solid #cbd5e1;border-radius:6px;padding:8px;background:#f8fafc;">
            ${imgMap["/assets/aistudio/image_b5f9847a.png"] ? `<img src="${imgMap["/assets/aistudio/image_b5f9847a.png"]}" style="width:100%;height:190px;object-fit:contain;background:#fff;" />` : ""}
            <div style="font-size:10.5px;font-weight:600;margin-top:6px;">1. ${isVi ? "Tổng hợp cơ chế bóng nửa tối & chuẩn trực" : "Penumbra geometry & collimation summary"}</div>
          </div>
          <div style="border:1px solid #cbd5e1;border-radius:6px;padding:8px;background:#f8fafc;">
            ${imgMap["/assets/aistudio/image_b051b556.png"] ? `<img src="${imgMap["/assets/aistudio/image_b051b556.png"]}" style="width:100%;height:190px;object-fit:contain;background:#fff;" />` : ""}
            <div style="font-size:10.5px;font-weight:600;margin-top:6px;">2. ${isVi ? "Cấu tạo ống tia X với Anode quay & bộ lọc" : "X-ray glass tube, rotating anode & collimators"}</div>
          </div>
          <div style="border:1px solid #cbd5e1;border-radius:6px;padding:8px;background:#f8fafc;">
            ${imgMap["/assets/aistudio/image_b9ce44ce.png"] ? `<img src="${imgMap["/assets/aistudio/image_b9ce44ce.png"]}" style="width:100%;height:190px;object-fit:contain;background:#fff;" />` : ""}
            <div style="font-size:10.5px;font-weight:600;margin-top:6px;">3. ${isVi ? "Nguyên lý tiêu điểm đường (Line Focus Principle)" : "Line Focus Principle (Actual vs Effective spot)"}</div>
          </div>
          <div style="border:1px solid #cbd5e1;border-radius:6px;padding:8px;background:#f8fafc;">
            ${imgMap["/assets/aistudio/image_c1737011.png"] ? `<img src="${imgMap["/assets/aistudio/image_c1737011.png"]}" style="width:100%;height:190px;object-fit:contain;background:#fff;" />` : ""}
            <div style="font-size:10.5px;font-weight:600;margin-top:6px;">4. ${isVi ? "Bản đồ phân bố nhiệt trên vòng tròn tiêu điểm" : "Focal track temperature distribution"}</div>
          </div>
          <div style="border:1px solid #cbd5e1;border-radius:6px;padding:8px;background:#f8fafc;">
            ${imgMap["/assets/aistudio/image_f05d0476.png"] ? `<img src="${imgMap["/assets/aistudio/image_f05d0476.png"]}" style="width:100%;height:190px;object-fit:contain;background:#fff;" />` : ""}
            <div style="font-size:10.5px;font-weight:600;margin-top:6px;">5. ${isVi ? "Phổ bức xạ hãm & đỉnh đặc trưng Vonfram" : "Bremsstrahlung & Tungsten characteristic spectrum"}</div>
          </div>
          <div style="border:1px solid #cbd5e1;border-radius:6px;padding:8px;background:#f8fafc;">
            ${imgMap["/assets/aistudio/image_381edc13.png"] ? `<img src="${imgMap["/assets/aistudio/image_381edc13.png"]}" style="width:100%;height:190px;object-fit:contain;background:#fff;" />` : ""}
            <div style="font-size:10.5px;font-weight:600;margin-top:6px;">6. ${isVi ? "Ảnh hưởng của tia tán xạ lên tín hiệu Detector" : "Scatter impact on Detector signal contrast"}</div>
          </div>
        </div>
      </div>
      <div style="font-size:10px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:6px;display:flex;justify-content:space-between;">
        <span>${isVi ? "Trang 3 / 4 · Sơ đồ vật lý kỹ thuật" : "Page 3 / 4 · Technical Physics Diagrams"}</span>
        <span>Vật lí 12</span>
      </div>
    </div>
  `;

  const citationsRows = CITATIONS.map(
    (c, idx) => `
      <div style="border:1px solid #cbd5e1;border-radius:6px;padding:8px 10px;background:#f8fafc;margin-bottom:8px;font-size:10.5px;line-height:1.45;">
        <div style="font-weight:700;color:#0f172a;">[${idx + 1}] ${escapeHtml(isVi ? c.titleVi : c.titleEn)}</div>
        <div style="color:#0369a1;font-weight:600;">${escapeHtml(c.authors)} · <em>${escapeHtml(c.source)}</em></div>
        <div style="color:#334155;"><strong>${isVi ? "Vị trí tham khảo:" : "Reference:"}</strong> ${escapeHtml(isVi ? c.locationVi : c.locationEn)}</div>
        <div style="color:#475569;">${escapeHtml(isVi ? c.noteVi : c.noteEn)}</div>
        ${c.url ? `<div style="color:#64748b;font-family:monospace;font-size:9.5px;word-break:break-all;">${escapeHtml(c.url)}</div>` : ""}
      </div>
    `
  ).join("");

  const page4Html = `
    <div style="${pageStyle}">
      <div>
        <h2 style="${h2Style}">${isVi ? "VII. Danh mục nguồn trích dẫn & Tác giả tham khảo chuẩn" : "VII. Academic Citations & Authoritative References"}</h2>
        ${citationsRows}
      </div>
      <div style="font-size:10px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:6px;display:flex;justify-content:space-between;">
        <span>${isVi ? "Trang 4 / 4 · Nguồn trích dẫn & Tác giả" : "Page 4 / 4 · Academic Bibliography"}</span>
        <span>Vật lí 12</span>
      </div>
    </div>
  `;

  const host = document.createElement("div");
  host.style.position = "fixed";
  host.style.left = "-9999px";
  host.style.top = "0";
  host.style.width = "794px";
  host.style.zIndex = "-1";
  host.innerHTML = page1Html + page2Html + page3Html + page4Html;
  document.body.appendChild(host);

  try {
    const pdf = new jsPDF({ orientation: "p", unit: "mm", format: "a4" });
    const pageEls = Array.from(host.children) as HTMLElement[];

    for (let i = 0; i < pageEls.length; i++) {
      const canvas = await html2canvas(pageEls[i], {
        scale: 2,
        backgroundColor: "#ffffff",
        useCORS: true,
        logging: false,
      });
      const imgData = canvas.toDataURL("image/jpeg", 0.92);
      if (i > 0) pdf.addPage();
      pdf.addImage(imgData, "JPEG", 0, 0, 210, 297);
    }

    pdf.save(
      isVi ? "Tai_lieu_hoc_tap_X_Quang_Vat_Ly_12.pdf" : "XRay_Physics_12_Study_Guide.pdf"
    );
  } finally {
    document.body.removeChild(host);
  }
}
