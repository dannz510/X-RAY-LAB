import { GoogleGenAI } from "@google/genai";

interface VercelReq {
  method?: string;
  body?: Record<string, unknown>;
}

interface VercelRes {
  status(code: number): VercelRes;
  json(body: unknown): void;
  setHeader(name: string, value: string): void;
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    res.status(405).json({ error: "Method Not Allowed" });
    return;
  }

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

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({ error: "GEMINI_API_KEY is not configured on Vercel Environment Variables." });
      return;
    }

    const decisionsAi = new GoogleGenAI({
      apiKey,
      apiVersion: "v1beta",
    });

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
    res.status(502).json({ error: message });
  }
}
