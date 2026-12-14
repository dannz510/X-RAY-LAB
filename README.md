# Quang Học X-Quang · Phòng Thí Nghiệm Vật Lý 3D (Vật lí 12)

Ứng dụng web mô phỏng vật lý 3D tương tác phục vụ thuyết trình và thực hành **Chuyên đề học tập Vật lí 12 – Kết nối tri thức với cuộc sống (Phần II, Mục 1: Cải thiện độ sắc nét ảnh chụp X-quang)**.

Thay vì chỉ minh họa tĩnh, toàn bộ cảnh 3D, ảnh X-quang 2D trên Detector, bảng số liệu, bản đồ nhiệt và phổ năng lượng đều được tính toán đồng bộ từ một mô hình vật lý thống nhất theo chuỗi nhân quả:

> **Catốt ($e^-$) $\rightarrow$ Anốt quay vát $19^\circ$ (Tiêu điểm $s$) $\rightarrow$ Chuẩn trực Chì $\rightarrow$ Cơ thể (Lồng ngực $\rightarrow$ Tim & Mạch vành) $\rightarrow$ Tán xạ Compton $\rightarrow$ Lưới Chì–Nhôm $\rightarrow$ Detector**

---

## Tư liệu & Sơ đồ nguyên lý đối chiếu

| Cơ chế quang hình học & SGK Vật lí 12 | Cấu tạo ống tia X & Anode quay |
| :---: | :---: |
| ![Cơ chế quang hình học và SGK Vật lí 12](public/assets/aistudio/image_b5f9847a.png) | ![Cấu tạo ống phát tia X và Anode quay](public/assets/aistudio/image_b051b556.png) |
| *Hình 1: Bóng tối, bóng nửa tối $U_g = s \cdot \frac{d_2}{d_1}$ và ứng dụng nguồn hẹp.* | *Hình 2: Ống chân không, Catốt phát $e^-$, mặt vát Anode quay và khẩu độ chuẩn trực.* |

| Nguyên lý tiêu điểm đường (Line Focus) | Phân bố nhiệt vòng Anode (Focal Track) |
| :---: | :---: |
| ![Nguyên lý tiêu điểm đường Line Focus](public/assets/aistudio/image_b9ce44ce.png) | ![Bản đồ nhiệt vòng tiêu điểm Anode](public/assets/aistudio/image_c1737011.png) |
| *Hình 3: Phân biệt tiêu điểm thực ($s/\sin 19^\circ$) và tiêu điểm biểu kiến ($s$).* | *Hình 4: Quay đĩa $360^\circ$ trải nhiệt đều trên vành khuyên, tránh nóng chảy cục bộ.* |

| Phổ bức xạ tia X (Bremsstrahlung + K-lines) | Lưới chống tán xạ & Tín hiệu Detector ($I_p, I_s, I_T$) |
| :---: | :---: |
| ![Phổ năng lượng tia X](public/assets/aistudio/image_f05d0476.png) | ![Tín hiệu Detector có và không có tán xạ](public/assets/aistudio/image_381edc13.png) |
| *Hình 5: Phổ liên tục phụ thuộc $kV, mA$ và vạch đặc trưng Vonfram ($\ge 69{,}5\text{ keV}$).* | *Hình 6: Tán xạ nâng đường nền $I_s$, làm giảm tương phản tổng $I_T = I_p + I_s$.* |

---

## Tính năng chính của ứng dụng

### 1. Mô phỏng 3D X-Quang tương tác (`Mô phỏng 3D`)
- **Ống phát tia X PBR (Three.js):** Vỏ thủy tinh borosilicate, Catốt kèm dây tóc phát sáng, chùm electron tăng tốc theo $U$ ($\text{kV}$) và $mA$, cụm **Anode quay Vonfram–Rheni mặt vát $19^\circ$** quay tròn $360^\circ$ đồng trục (hỗ trợ bật/tắt trạng thái **QUAY / ĐỨNG YÊN** để quan sát quá nhiệt cục bộ).
- **Hệ chuẩn trực & Giải phẫu cơ thể:** Khẩu độ lá Chì điều chỉnh độ rộng chùm tia phân kỳ (giới hạn trường chiếu để giảm tán xạ), mô hình giải phẫu lồng ngực $\rightarrow$ khung sườn $\rightarrow$ tim $\rightarrow$ hệ động mạch vành có thể kéo trực tiếp lên/xuống để thay đổi khoảng cách $d_2$.
- **Lưới chống tán xạ Chì–Nhôm & Bộ thu:** Tấm lưới Pb–Al trượt mượt phía trên Detector chặn tia tán xạ Compton lệch hướng, cập nhật tức thì vùng bóng tối / bóng nửa tối và **ảnh chụp mạch vành 2D** ở bảng bên phải.
- **3 Kịch bản chuẩn SGK & 5 thanh trượt khóa biên:** `1. Nguồn rộng`, `2. Nguồn hẹp + Chuẩn trực`, `3. Có lưới chống tán xạ`, cùng các nút bật/tắt **Cản quang Iod ($Z=53$)** và **Cử động / Nín thở**.

### 2. So sánh, Đồ thị vật lý & Checklist kiểm thử (`So sánh & Công thức`)
- **Đồ thị tín hiệu Detector tách 3 đường:** Hiển thị đồng thời tia sơ cấp $I_p$, nền tán xạ $I_s$ và tổng hợp $I_T = I_p + I_s$ cắt ngang lòng mạch vành.
- **Bản đồ nhiệt vòng Anode ($0^\circ\text{–}360^\circ$):** So sánh đỉnh nhiệt giữa Anode quay và Anode đứng yên đối chiếu với ngưỡng nóng chảy Vonfram ($3422^\circ\text{C}$).
- **Phổ năng lượng tia X:** Đường cong Kramers phụ thuộc $kV$ và $mA$, đánh dấu năng lượng hiệu dụng $E_{\text{eff}}$, giới hạn $E_{\max} = eU$ và vạch đặc trưng $K_\alpha, K_\beta$.
- **Đối chiếu ảnh Trước / Sau & Checklist 10 tiêu chí:** So sánh trực tiếp hai cấu hình Detector song song và rà soát 10 điều kiện kiểm thử vật lý cùng ảnh chụp trang SGK (`Hình 6.4 – 6.7`).

### 3. Sơ đồ tách lớp SVG (`Sơ đồ tách lớp SVG`)
- Cho phép ẩn/hiện độc lập từng lớp `<g>` (Khung trục, Thiết bị, Chùm tia, Nhãn chú thích, Công thức) cho Hình 6.5, 6.6, 6.7 và xuất trực tiếp ra tệp `.svg`.
- Tích hợp công cụ phác thảo sơ đồ kỹ thuật bằng AI (`/api/generate-diagram-svg`), tự động làm sạch mã SVG qua `DOMPurify`.

### 4. Kịch bản thuyết trình, Mini Lab & Chấm phản biện (`Thuyết trình & Q&A`)
- **Kịch bản 5 slide hoàn chỉnh** gắn với từng góc máy 3D và bộ **5 câu hỏi phản biện mẫu** kèm đáp án chuẩn $<45$ giây.
- **Mini Lab – X-quang:** 4 câu hỏi trắc nghiệm tình huống kiểm tra chuỗi nhân quả *Đầu vào $\rightarrow$ Cơ chế $\rightarrow$ Hệ quả ảnh*.
- **Chấm điểm câu trả lời theo Rubric 4 mức:** Sử dụng Gemini Decisions API (`/api/evaluate-answer`) kiểm tra các ý cốt lõi và bẫy nhầm lẫn vật lý.

---

## Hệ phương trình vật lý trong mô phỏng

| Đại lượng | Công thức | Ý nghĩa trong Lab |
| :--- | :--- | :--- |
| **Độ nhòe hình học** | $U_g = s \cdot \dfrac{d_2}{d_1}$ | Giảm $s$, giảm $d_2$ hoặc tăng $d_1$ giúp giảm vùng bóng nửa tối. |
| **Độ phóng đại hình học** | $M = \dfrac{d_1 + d_2}{d_1}$ | Phóng đại đồng thời ảnh tim – mạch vành trên Detector 2D. |
| **Động năng & Phổ giới hạn** | $W_{\text{đ}} = e\|U\|$, $\quad \lambda_{\min} = \dfrac{hc}{e\|U\|}$ | Tăng $\text{kV}$ làm giảm $\lambda_{\min}$, tăng độ xuyên thấu của chùm tia. |
| **Tiêu điểm đường ($19^\circ$)** | $s_{\text{actual}} = \dfrac{s}{\sin 19^\circ}$ | Chùm $e^-$ đập diện tích thực rộng gấp $\approx 3{,}07$ lần tiêu điểm biểu kiến. |
| **Định luật suy giảm tia X** | $I = I_0 e^{-\mu(E_{\text{eff}}) x}$ | Mô hình hóa suy giảm qua mô mềm, mạch máu có/không Iod, Chì và Nhôm. |
| **Nhiễu tán xạ** | $SF = \dfrac{I_s}{I_p + I_s}$, $\quad SPR = \dfrac{I_s}{I_p}$ | Định lượng tác dụng lọc tia xiên của lưới Pb–Al và thu hẹp chuẩn trực. |

---

## Tư liệu SGK Vật lí 12 đi kèm

| SGK Trang 1 (Hình 6.4, 6.5, 6.6) | SGK Trang 2 (Hình 6.7 & Tổng kết) |
| :---: | :---: |
| ![SGK Vật lí 12 Trang 1](public/assets/aistudio/image_fa742968.png) | ![SGK Vật lí 12 Trang 2](public/assets/aistudio/image_2c0bcc6a.png) |

---

## Cấu trúc mã nguồn

```text
.
├── server.ts                          # Express + Vite middleware, API /evaluate-answer & /generate-diagram-svg
├── public/assets/aistudio/            # Tư liệu ảnh SGK Vật lí 12 và sơ đồ đối chiếu kỹ thuật
├── src/
│   ├── physics/
│   │   └── xrayPhysics.ts             # Mô hình vật lý thống nhất, preset SGK và kiểm tra điều kiện biên
│   ├── components/
│   │   ├── XRayLab3D.tsx              # Sân khấu 3D Three.js, bảng thông số & thanh điều khiển
│   │   ├── DetectorCanvas.tsx         # Kết xuất ảnh X-quang ngực – tim – mạch vành 2D thời gian thực
│   │   ├── ComparisonCalculator.tsx   # Đồ thị Ip/Is/It, bản đồ nhiệt Anode, phổ X-quang & Checklist
│   │   ├── LayeredSvgStudio.tsx       # Trình xem/chỉnh sửa sơ đồ tách lớp SVG và xuất tệp .svg
│   │   ├── PresentationDefense.tsx    # Kịch bản 5 slide, Q&A, Mini Lab 4 câu & chấm điểm Rubric
│   │   └── PresentationNotesModal.tsx # Hộp ghi chú nhanh dùng khi trình chiếu trên lớp
│   └── App.tsx                        # Khung ứng dụng chính 4 tab làm việc
└── package.json
```

---

## Cài đặt và khởi chạy cục bộ

### Yêu cầu môi trường
- Node.js `>= 20` (hoặc `v22`)
- Khóa API Gemini cấu hình trong biến môi trường `GEMINI_API_KEY` (xem `.env.example`) nếu sử dụng tính năng chấm điểm phản biện AI và tạo sơ đồ SVG bằng AI.

### Các bước chạy

```bash
# 1. Cài đặt các gói phụ thuộc
npm install

# 2. Tạo tệp biến môi trường (tùy chọn cho các tính năng AI server-side)
cp .env.example .env

# 3. Chạy máy chủ phát triển (cổng 3000)
npm run dev
```

### Kiểm tra kiểu dữ liệu và đóng gói sản phẩm

```bash
# Kiểm tra TypeScript
npm run lint

# Đóng gói bản build sản xuất
npm run build

# Khởi chạy bản build
npm start
```
