import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

function getDecisionsClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function getStandardClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  // Calibrated Q&A Rubric Evaluation via Gemini Decisions API (gemini-decision-1)
  app.post("/api/evaluate-answer", async (req, res) => {
    try {
      const { question, answer } = req.body ?? {};
      if (typeof question !== "string" || typeof answer !== "string") {
        res.status(400).json({ error: "Thiếu dữ liệu câu hỏi hoặc câu trả lời hợp lệ." });
        return;
      }

      const trimmedQuestion = question.trim().slice(0, 600);
      const trimmedAnswer = answer.trim().slice(0, 2500);
      if (trimmedQuestion.length < 5 || trimmedAnswer.length < 5) {
        res.status(400).json({ error: "Vui lòng nhập câu trả lời đầy đủ hơn (ít nhất 5 ký tự)." });
        return;
      }

      const decisionsAi = getDecisionsClient();
      const payload = {
        question: trimmedQuestion,
        student_answer: trimmedAnswer,
        curriculum_reference:
          "Vật lí 12 Kết nối tri thức - Chuyên đề Phần II Mục 1: Cải thiện độ sắc nét ảnh X-quang. Hai điều kiện cốt lõi: (1) Tạo chùm tia X song song, hẹp (giảm kích thước tiêu điểm Anode s, thu hẹp chùm electron, điều chỉnh khẩu độ tấm chì tại cửa sổ thoát để giảm bóng nửa tối Ug = s*d2/d1); (2) Hấp thụ tia X tán xạ bằng tấm chống tán xạ gồm các lá chì (Z=82, hấp thụ mạnh) xen kẽ nhôm (Z=13, cho tia đi thẳng xuyên qua) đặt ngay trên bộ thu tín hiệu.",
      };

      const rubricCriteria = [
        "Incomplete: Answer misses the core physical principles or contains major physics errors.",
        "Partial: Answer addresses only one mechanism (either narrow beam OR anti-scatter grid) without explaining geometry or materials.",
        "Textbook Standard: Answer accurately states both core conditions (narrow/parallel beam at source/collimator AND anti-scatter grid above detector) without traps.",
        "Mastery & Engineering Depth: States both core conditions accurately AND deepens with physical reasoning (Ug = s*d2/d1, Lead Z=82 vs Aluminum Z=13, Compton scatter, or Anode thermal trade-off).",
      ];

      const result = await decisionsAi.decisions.create({
        model: "gemini-decision-1",
        input: [{ type: "text", text: JSON.stringify(payload) }],
        questions: {
          mentions_narrow_beam: {
            type: "noul",
            instructions:
              "Does `student_answer` clearly address creating a narrow or parallel X-ray beam (e.g., narrow electron beam/focal spot on Anode, collimator lead aperture, or reducing penumbra Ug)?",
            criteria: {
              true_description: "Explicitly mentions narrow focal spot, parallel/narrow X-ray beam, collimator, or reducing penumbra.",
              false_description: "Does not mention beam narrowing, focal spot size, collimation, or penumbra.",
            },
          },
          mentions_antiscatter: {
            type: "noul",
            instructions:
              "Does `student_answer` clearly address blocking or absorbing scattered X-rays using an anti-scatter grid (lead and aluminum strips placed above the detector)?",
            criteria: {
              true_description: "Explicitly mentions blocking/absorbing scattered X-rays or using the lead-aluminum anti-scatter grid.",
              false_description: "Omits scattered X-ray filtering or the anti-scatter grid.",
            },
          },
          avoids_physics_traps: {
            type: "noul",
            instructions:
              "Is `student_answer` free of major physics errors such as claiming X-rays are streams of electrons, confusing the pre-patient collimator with the post-patient anti-scatter grid, or claiming aluminum absorbs more X-rays than lead?",
            criteria: {
              true_description: "Scientifically accurate with no conflation of electrons/X-rays or collimator/grid roles.",
              false_description: "Contains a factual physics misconception or role inversion.",
            },
          },
          rubric_tier: {
            type: "score",
            instructions:
              "Evaluate the overall pedagogical completeness and accuracy of `student_answer` for `question` on the 4-level Vietnamese Physics 12 rubric.",
            criteria: rubricCriteria,
          },
        },
      });

      if (!result.answers) {
        res.status(400).json({
          error: "Không thể đánh giá nội dung này do bộ lọc an toàn.",
          details: result.prompt_feedback ?? null,
        });
        return;
      }

      res.json({
        answers: result.answers,
        rubricLabels: rubricCriteria,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Lỗi máy chủ khi gọi Decisions API.";
      const status = message.includes("GEMINI_API_KEY") ? 500 : 502;
      res.status(status).json({ error: message });
    }
  });

  // Layered SVG Generator using standard Gemini model (gemini-4-hydrogen)
  app.post("/api/generate-diagram-svg", async (req, res) => {
    try {
      const { prompt } = req.body ?? {};
      if (typeof prompt !== "string" || prompt.trim().length < 4) {
        res.status(400).json({ error: "Vui lòng nhập mô tả sơ đồ cần tạo." });
        return;
      }

      const ai = getStandardClient();
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Tạo một sơ đồ SVG kỹ thuật Vật lý 12 sạch sẽ, kích thước viewBox="0 0 800 460", nền trắng (#ffffff), phục vụ bài giảng về cải thiện độ sắc nét ảnh X-quang.
Yêu cầu người dùng: ${prompt.trim().slice(0, 500)}

QUY TẮC BẮT BUỘC:
1. Chỉ trả về mã XML thuần bắt đầu bằng <svg ...> và kết thúc bằng </svg>, KHÔNG bọc trong markdown \`\`\`svg.
2. Chia cấu trúc thành 4 đến 6 nhóm <g id="..." data-layer-name="..."> rõ ràng (ví dụ: Khung và Trục, Thiết bị phát / Vật chắn, Chùm tia X, Nhãn chú thích, Công thức).
3. Mọi chữ nhãn phải dùng thẻ <text> bằng tiếng Việt rõ ràng, font-family="Plus Jakarta Sans, sans-serif", màu chữ đậm tương phản cao (#0f172a hoặc #475569).
4. Không sử dụng <script>, onload, foreignObject hay URL ngoài.`,
      });

      const raw = (response.text ?? "").trim();
      const svgMatch = raw.match(/<svg[\s\S]*<\/svg>/i);
      if (!svgMatch) {
        res.status(502).json({ error: "Mô hình không trả về cấu trúc SVG hợp lệ. Vui lòng thử lại." });
        return;
      }

      res.json({ svg: svgMatch[0] });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Lỗi khi tạo sơ đồ SVG.";
      const status = message.includes("GEMINI_API_KEY") ? 500 : 502;
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexHtml = path.join(distDir, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Build not found");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
