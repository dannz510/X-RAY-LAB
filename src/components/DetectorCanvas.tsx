import { useEffect, useRef } from "react";
import { clamp, type XRayMetrics, type XRayParams } from "../physics/xrayPhysics";

interface DetectorCanvasProps {
  params: XRayParams;
  metrics: XRayMetrics;
}

export function DetectorCanvas({ params, metrics }: DetectorCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // 1. Background thoracic radiograph base (driven directly by primary signal, kV, mA, SDD, and grid)
    const signalExposure = clamp(metrics.primarySoftSignal * 120, 12, 72);
    const bgLum = Math.round(clamp(155 + signalExposure, 148, 232));
    ctx.fillStyle = `rgb(${bgLum}, ${bgLum + 2}, ${bgLum + 6})`;
    ctx.fillRect(0, 0, w, h);

    const blurPx = clamp(metrics.totalBlurMm * 6.5, 0.2, 11.0);
    const magScale = clamp(metrics.magnification / 1.1, 0.88, 1.52);
    const vesselAlpha = params.contrastAgent
      ? clamp(0.42 + (metrics.vesselContrastPct / 100) * 1.15, 0.42, 0.94)
      : clamp(0.11 + (metrics.vesselContrastPct / 100) * 0.65, 0.11, 0.28);

    const drawThoraxAndHeart = (offsetX = 0, alphaScale = 1) => {
      ctx.save();
      ctx.translate(w * 0.5 + offsetX, h * 0.5);
      ctx.scale(magScale, magScale);
      ctx.translate(-w * 0.5, -h * 0.5);
      ctx.filter = `blur(${blurPx.toFixed(2)}px)`;

      // Radiolucent left & right lung fields (darker = more X-ray transmission through air)
      ctx.fillStyle = `rgba(30, 41, 59, ${(0.18 * alphaScale).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(w * 0.3, h * 0.48, 42, 74, 0.08, 0, Math.PI * 2);
      ctx.ellipse(w * 0.7, h * 0.48, 44, 74, -0.08, 0, Math.PI * 2);
      ctx.fill();

      // Thoracic spine shadow (central) & ribcage arcs (higher bone attenuation -> lighter gray)
      ctx.fillStyle = `rgba(248, 250, 252, ${(0.28 * alphaScale).toFixed(2)})`;
      ctx.fillRect(w * 0.45, 10, w * 0.1, h - 20);

      ctx.strokeStyle = `rgba(241, 245, 249, ${(0.36 * alphaScale).toFixed(2)})`;
      ctx.lineWidth = 5;
      for (let i = 0; i < 5; i++) {
        const ry = 38 + i * 32;
        ctx.beginPath();
        ctx.moveTo(w * 0.46, ry);
        ctx.quadraticCurveTo(w * 0.18, ry + 10, w * 0.14, ry + 26);
        ctx.moveTo(w * 0.54, ry);
        ctx.quadraticCurveTo(w * 0.82, ry + 10, w * 0.86, ry + 26);
        ctx.stroke();
      }

      // Distinct Cardiac Silhouette (Bóng tim lệch trái trong lồng ngực)
      ctx.fillStyle = `rgba(148, 163, 184, ${(0.55 * alphaScale).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(w * 0.56, h * 0.54, 48, 58, -0.35, 0, Math.PI * 2);
      ctx.fill();

      // Coronary Artery Tree branching directly across the Cardiac Silhouette (H.6.4)
      ctx.strokeStyle = `rgba(15, 23, 42, ${(vesselAlpha * alphaScale).toFixed(2)})`;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Left Main + LAD along cardiac septum
      ctx.lineWidth = 6.2;
      ctx.beginPath();
      ctx.moveTo(w * 0.47, h * 0.34);
      ctx.quadraticCurveTo(w * 0.54, h * 0.44, w * 0.62, h * 0.58);
      ctx.quadraticCurveTo(w * 0.67, h * 0.68, w * 0.72, h * 0.77);
      ctx.stroke();

      // Left Circumflex (LCx)
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(w * 0.52, h * 0.38);
      ctx.quadraticCurveTo(w * 0.68, h * 0.44, w * 0.74, h * 0.58);
      ctx.stroke();

      // Right Coronary Artery (RCA)
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(w * 0.45, h * 0.36);
      ctx.quadraticCurveTo(w * 0.38, h * 0.52, w * 0.44, h * 0.7);
      ctx.stroke();

      // Fine Diagonal & Septal Branches inside heart shadow (spatial resolution benchmark)
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(w * 0.57, h * 0.48);
      ctx.quadraticCurveTo(w * 0.64, h * 0.54, w * 0.68, h * 0.64);
      ctx.moveTo(w * 0.61, h * 0.56);
      ctx.quadraticCurveTo(w * 0.55, h * 0.65, w * 0.54, h * 0.75);
      ctx.moveTo(w * 0.41, h * 0.54);
      ctx.quadraticCurveTo(w * 0.46, h * 0.62, w * 0.49, h * 0.68);
      ctx.stroke();

      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(w * 0.66, h * 0.64);
      ctx.lineTo(w * 0.61, h * 0.74);
      ctx.moveTo(w * 0.63, h * 0.47);
      ctx.lineTo(w * 0.69, h * 0.54);
      ctx.stroke();

      ctx.restore();
    };

    if (params.patientMotion) {
      drawThoraxAndHeart(-2.5, 0.45);
      drawThoraxAndHeart(2.5, 0.45);
      drawThoraxAndHeart(0, 0.55);
    } else {
      drawThoraxAndHeart(0, 1);
    }

    // Collimator shutter framing when narrow collimation is active
    if (params.collimatorNarrow) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
      ctx.fillRect(0, 0, 18, h);
      ctx.fillRect(w - 18, 0, 18, h);
    }

    // Compton scatter fog & quantum mottle overlay (reduced at higher mA due to more photons)
    const scatterRatio = metrics.scatterFractionPct / 100;
    const quantumNoiseScale = clamp(Math.sqrt(200 / params.mA), 0.65, 1.85);
    if (scatterRatio > 0.04) {
      const fogAlpha = clamp((scatterRatio - 0.03) * 1.18, 0, 0.65);
      ctx.fillStyle = `rgba(241, 245, 249, ${fogAlpha.toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = `rgba(255, 255, 255, ${(fogAlpha * 0.45 * quantumNoiseScale).toFixed(2)})`;
      const dotCount = Math.round(scatterRatio * 300 * quantumNoiseScale);
      for (let i = 0; i < dotCount; i++) {
        const rx = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
        const ry = Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1;
        ctx.fillRect(rx * w, ry * h, 2, 2);
      }
    }
  }, [params, metrics]);

  return (
    <div className="relative w-full aspect-square max-w-[168px] rounded-md border border-slate-300 bg-slate-900 overflow-hidden shrink-0">
      <canvas ref={canvasRef} width={216} height={216} className="w-full h-full block" />
      <div className="absolute bottom-0 inset-x-0 bg-slate-900/80 text-white text-[10px] font-medium text-center py-1 px-1.5">
        Ảnh mạch vành (H.6.4)
      </div>
    </div>
  );
}
