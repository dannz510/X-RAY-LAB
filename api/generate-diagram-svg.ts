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
    const { prompt } = req.body ?? {};
    if (typeof prompt !== "string" || prompt.trim().length < 4) {
      res.status(400).json({ error: "Vui lòng nhập mô tả sơ đồ cần tạo." });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({ error: "GEMINI_API_KEY is not configured on Vercel Environment Variables." });
      return;
    }

    const ai = new GoogleGenAI({ apiKey });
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
    res.status(502).json({ error: message });
  }
}
