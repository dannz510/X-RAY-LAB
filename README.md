# Quang Học X-Quang · Phòng Thí Nghiệm Vật Lý 3D (Vật lí 12)

Ứng dụng web mô phỏng vật lý 3D tương tác phục vụ thuyết trình và thực hành **Chuyên đề học tập Vật lí 12 – Kết nối tri thức với cuộc sống (Chuyên đề 3, Bài 6, Phần II – Mục 1: Cải thiện độ sắc nét ảnh chụp X-quang)**.

Toàn bộ sân khấu 3D, ảnh X-quang 2D trên Detector, bảng thông số định lượng, đồ thị tán xạ, bản đồ nhiệt Anode và phổ năng lượng đều tính toán đồng bộ từ một mô hình vật lý thống nhất theo chuỗi nhân quả:

> **Catốt ($e^-$) $\rightarrow$ Anốt quay vát $19^\circ$ (Tiêu điểm $s$) $\rightarrow$ Chuẩn trực Chì (khẩu độ rỗng chuẩn lâm sàng) $\rightarrow$ Cơ thể (Lồng ngực $\rightarrow$ Phổi & Xương sườn $\rightarrow$ Tim & Mạch vành) $\rightarrow$ Tán xạ Compton $\rightarrow$ Lưới Chì–Nhôm $\rightarrow$ Detector (FPD)**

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

### 1. Mô phỏng 3D Máy X-Quang Lâm Sàng (`Mô phỏng 3D`)
- **Hệ máy X-quang chuẩn thực tế (Three.js PBR):**
  - Đế máy cố định sàn kèm ray định vị, trụ gantry thẳng đứng có thước đo góc nghiêng, đầu bóng cắt lớp vỏ bọc Chì, cánh tản nhiệt, cặp cáp cao áp và cuộn stator cảm ứng bằng đồng.
  - Đĩa **Anode quay Vonfram–Rheni vát $19^\circ$** quay tròn đều $360^\circ$ quanh trục cố định (không đảo lắc), hỗ trợ bật/tắt **QUAY / ĐỨNG YÊN** để quan sát vệt nhiệt tập trung cục bộ.
  - **Hộp chuẩn trực rỗng tâm (Open-Aperture Collimator):** Khung vỏ 4 mặt rỗng giữa với hai lá Chì trượt đối xứng và thước chia mm gắn ở mặt trước (`z = +1.71`) cùng 2 núm xoay điều chỉnh — tia X đi thẳng qua khe sáng trung tâm xuống khung chiếu đèn trên Detector.
  - **Khung đỡ Carbon xuyên thấu & Giải phẫu cơ thể:** Lồng ngực $\rightarrow$ 2 lá phổi & khung sườn $\rightarrow$ quả tim $\rightarrow$ động mạch vành bám trên bề mặt tim, cho phép kéo thả trực tiếp theo phương thẳng đứng để thay đổi $d_2$.
  - **Khay Bucky lưới Chì–Nhôm & Flat-Panel Detector:** Lưới Pb–Al trượt mượt vào đúng vị trí phía trên tấm thu ảnh số, lọc tia tán xạ Compton lệch hướng.
- **3 Kịch bản chuẩn SGK & 5 thanh trượt khóa biên:** `1. Nguồn rộng`, `2. Nguồn hẹp + Chuẩn trực`, `3. Có lưới chống tán xạ`, kèm nút bật/tắt **Cản quang Iod ($Z=53$)** và **Cử động / Nín thở**.

### 2. Giao diện Thích ứng, Dark/Light Mode, Đa ngôn ngữ & Xuất PDF
- **Responsive toàn diện:** Tự động thích nghi bố cục trên điện thoại (`< 640px`), máy tính bảng (`md/lg`) và màn hình laptop/desktop (`xl`).
- **Dark / Light Mode & Tiếng Việt / English:** Chuyển đổi tức thì toàn bộ giao diện, nhãn 3D, đồ thị và bảng chú thích (`localStorage` lưu tùy chọn người dùng).
- **Xuất tài liệu học tập PDF 4 trang A4 (`Tài liệu & PDF`):** Tổng hợp lý thuyết, chuỗi nhân quả, ảnh chụp Detector X-quang thực tế từ Lab, bảng 7 công thức vật lý, hình đối chiếu kỹ thuật và toàn bộ danh mục trích dẫn.

### 3. So sánh, Đồ thị vật lý & Checklist kiểm thử (`So sánh & Công thức`)
- Đồ thị 3 đường tách biệt tia sơ cấp $I_p$, nền tán xạ $I_s$ và tổng hợp $I_T = I_p + I_s$.
- Bản đồ nhiệt vòng Anode ($0^\circ\text{–}360^\circ$) đối chiếu ngưỡng nóng chảy Vonfram ($3422^\circ\text{C}$).
- Phổ năng lượng tia X Kramers ($kV, mA$, $E_{\text{eff}}$, $E_{\max}$, $K_\alpha/K_\beta$).
- So sánh ảnh Trước/Sau, Checklist 10 tiêu chí kiểm thử và danh mục **Nguồn trích dẫn học thuật**.

### 4. Sơ đồ tách lớp SVG & Thuyết trình Phản biện (`Sơ đồ tách lớp SVG` · `Thuyết trình & Q&A`)
- Ẩn/hiện từng lớp `<g>` cho Hình 6.5, 6.6, 6.7 và xuất file `.svg`, hỗ trợ tạo sơ đồ kỹ thuật bằng AI (`/api/generate-diagram-svg`).
- Kịch bản 5 slide, 5 câu hỏi phản biện $<45\text{s}$, Mini Lab 4 câu tình huống và chấm phản biện 4 mức qua Gemini Decisions API (`/api/evaluate-answer`).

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

## Nguồn trích dẫn & Tài liệu tham khảo chuẩn

1. **Sách giáo khoa chính khóa (Việt Nam):**
   - **Tác giả:** Vũ Văn Hùng (Tổng chủ biên), Ngô Thái Hà, Nguyễn Thị Hạnh, Trần Ngọc Thắng.
   - **Tài liệu:** *Chuyên đề học tập Vật lí 12 — Bộ sách Kết nối tri thức với cuộc sống*, NXB Giáo dục Việt Nam.
   - **Vị trí trích dẫn:** Chuyên đề 3 · Bài 6: *Cải thiện hình ảnh chụp X-quang*, Phần II – Mục 1 (*Cải thiện độ sắc nét*), Hình 6.4 – 6.7, **trang 58–60**.

2. **Tài liệu Vật lý Y khoa Quốc tế (IAEA):**
   - **Tác giả / Chủ biên:** D. R. Dance, S. Christofides, A. D. A. Maidment, I. D. McLean, K. H. Ng.
   - **Tài liệu:** *Diagnostic Radiology Physics: A Handbook for Teachers and Students*, International Atomic Energy Agency (IAEA), Vienna, 2014 (`STI/PUB/1564`).
   - **Vị trí trích dẫn:** Chương 2, Chương 3 (*Ống tia X & Anode quay*, **trang 55–82**), Chương 6 (*Hình học chiếu, độ sắc nét & lưới chống tán xạ*, **trang 125–156**).
   - **URL:** https://www-pub.iaea.org/mtcd/publications/pdf/pub1564webnew-74666420.pdf#page=125

3. **Giáo trình Chuẩn Hình ảnh Y khoa (Bushberg et al.):**
   - **Tác giả:** J. T. Bushberg, J. A. Seibert, E. M. Leidholdt Jr., J. M. Boone.
   - **Tài liệu:** *The Essential Physics of Medical Imaging* (Ấn bản thứ 4), Wolters Kluwer / Lippincott Williams & Wilkins, 2020.
   - **Vị trí trích dẫn:** Chương 6–7 (*Bóng nửa tối $U_g$, Phóng đại $M$, Nguyên lý tiêu điểm đường, Lưới Pb–Al*), **trang 171–248**.

4. **Cơ sở dữ liệu Y sinh NCBI StatPearls:**
   - **Tác giả:** T. M. Tafti, A. Maani.
   - **Tài liệu:** *X-ray Image Production Equipment Operation*, National Center for Biotechnology Information (NBK564423).
   - **URL:** https://www.ncbi.nlm.nih.gov/sites/books/NBK564423/

5. **Tài liệu & Hình minh họa chuyên ngành:**
   - **ARPANSA (Chính phủ Úc):** *X-rays — Phổ bức xạ hãm & vạch đặc trưng Vonfram 100 kV*, https://www.arpansa.gov.au/understanding-radiation/what-is-radiation/ionising-radiation/x-ray
   - **P. E. Christian & K. M. Waterstram-Rich (JNMT, Vol. 33, No. 1):** *Figure 8: Intensity Profile Without Scatter vs With Scatter*, https://tech.snmjournals.org/content/33/1/3/F8
   - **MTA-R.de:** *Brennbahn-Temperaturverteilung (Bản đồ nhiệt vành tiêu điểm 70 kW, 200 Hz)*, https://www.mta-r.de/blog/die-rontgenrohre-im-medizinischen-einsatzbereich-3/
   - **Mitaya Manufacturing Co. / ClinicalPub / @radJoja:** *Anti-scatter Grid Technical Information & Line Focus Principle*, https://www.mitaya.co.jp/english/technicalinformation_en.html

---

## Tư liệu SGK Vật lí 12 đi kèm

| SGK Trang 1 (Hình 6.4, 6.5, 6.6) | SGK Trang 2 (Hình 6.7 & Tổng kết) |
| :---: | :---: |
| ![SGK Vật lí 12 Trang 1](public/assets/aistudio/image_fa742968.png) | ![SGK Vật lí 12 Trang 2](public/assets/aistudio/image_2c0bcc6a.png) |

---

## Cấu trúc mã nguồn

```text
.
├── vercel.json                        # Cấu hình build Vite SPA + API Serverless cho Vercel
├── api/
│   ├── evaluate-answer.ts             # Vercel Serverless endpoint chấm điểm phản biện (Gemini Decisions API)
│   └── generate-diagram-svg.ts        # Vercel Serverless endpoint tạo sơ đồ SVG kỹ thuật
├── server.ts                          # Máy chủ Express + Vite middleware dùng khi chạy local
├── public/assets/aistudio/            # Tư liệu ảnh SGK Vật lí 12 và sơ đồ đối chiếu kỹ thuật
├── src/
│   ├── data/citations.ts              # Danh mục trích dẫn học thuật chuẩn (tác giả, trang, URL)
│   ├── i18n/                          # Ngữ cảnh Đa ngôn ngữ (VI/EN) & Dark/Light Mode
│   ├── physics/xrayPhysics.ts         # Mô hình vật lý thống nhất, preset SGK và điều kiện biên
│   ├── utils/exportStudyPdf.ts        # Trình xuất tài liệu học tập PDF 4 trang A4
│   └── components/
│       ├── XRayLab3D.tsx              # Sân khấu 3D Three.js chuẩn lâm sàng (Timer + PCFShadowMap)
│       ├── DetectorCanvas.tsx         # Kết xuất ảnh X-quang ngực – tim – mạch vành 2D thời gian thực
│       ├── ComparisonCalculator.tsx   # Đồ thị Ip/Is/It, bản đồ nhiệt Anode, phổ X-quang & Trích dẫn
│       ├── LayeredSvgStudio.tsx       # Trình xem/chỉnh sửa sơ đồ tách lớp SVG và xuất tệp .svg
│       ├── PresentationDefense.tsx    # Kịch bản 5 slide, Q&A, Mini Lab 4 câu & chấm điểm Rubric
│       ├── StudyGuideModal.tsx        # Hộp xem trích dẫn & tải PDF học tập
│       └── PresentationNotesModal.tsx # Hộp ghi chú nhanh dùng khi trình chiếu trên lớp
└── package.json
```

---

## Cài đặt và chạy cục bộ (Local Development)

### Yêu cầu môi trường
- Node.js `>= 20` (khuyên dùng `v22`)
- `GEMINI_API_KEY` trong `.env` (tùy chọn — chỉ cần nếu dùng 2 nút AI trong tab Sơ đồ SVG và Q&A)

```bash
# 1. Cài đặt các gói phụ thuộc
npm install

# 2. Tạo tệp biến môi trường (tùy chọn)
cp .env.example .env

# 3. Chạy máy chủ phát triển (cổng 3000)
npm run dev

# 4. Kiểm tra TypeScript và đóng gói sản xuất
npm run lint
npm run build
```

---

## Hướng dẫn Deploy lên Vercel thông qua GitHub

Dự án đã tích hợp sẵn **`vercel.json`** và thư mục **`/api/`** để hoạt động trơn tru trên Vercel mà không cần cấu hình thêm máy chủ Express riêng.

### Bước 1: Tạo repository trên GitHub & Push mã nguồn bằng Git CLI

Mở Terminal tại thư mục gốc của dự án và chạy tuần tự các lệnh sau (thay `<GITHUB_USERNAME>` và `<REPO_NAME>` bằng tên repo của bạn):

```bash
# 1. Khởi tạo Git cục bộ (bỏ qua nếu đã có .git)
git init

# 2. Kiểm tra các tệp sẽ đưa lên (node_modules và .env đã được .gitignore loại trừ)
git status

# 3. Đưa toàn bộ mã nguồn vào vùng chuẩn bị và tạo commit đầu tiên
git add .
git commit -m "Upgrade 3D X-Ray Lab: clinical hardware, Dark/Light, VI/EN, PDF & Vercel config"

# 4. Đổi tên nhánh chính thành main và gắn địa chỉ GitHub remote
git branch -M main
git remote add origin https://github.com/<GITHUB_USERNAME>/<REPO_NAME>.git

# 5. Đẩy mã nguồn lên GitHub
git push -u origin main
```

*(Nếu trước đó đã gắn `origin`, bạn chỉ cần chạy `git add . && git commit -m "Update" && git push`.)*

### Bước 2: Kết nối GitHub với Vercel để tự động Deploy

1. Đăng nhập **[vercel.com](https://vercel.com)** bằng tài khoản GitHub.
2. Bấm **Add New... → Project** và chọn **Import** repository `<REPO_NAME>`.
3. Kiểm tra thông số nhận diện từ `vercel.json`:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. *(Tùy chọn)* Mở mục **Environment Variables**, thêm biến `GEMINI_API_KEY` nếu muốn bật tính năng AI chấm phản biện và tạo sơ đồ SVG trên bản deploy.
5. Bấm **Deploy**. Mỗi khi bạn chạy `git push`, Vercel sẽ tự động build lại bản mới.

> **Lưu ý về thông báo `[vite] failed to connect to websocket` khi xem trước:**  
> Lỗi này chỉ xuất hiện trong môi trường sandbox AI Studio Preview vì HMR WebSocket của Vite bị tắt có chủ đích (`DISABLE_HMR=true`). Khi build và deploy lên Vercel bằng `npm run build`, tệp `@vite/client` không còn tồn tại trong bản production nên sẽ **không bao giờ phát sinh lỗi WebSocket**.
