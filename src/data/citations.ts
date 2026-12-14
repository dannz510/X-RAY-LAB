export interface CitationEntry {
  id: string;
  category: "textbook" | "medical_physics" | "diagram";
  authors: string;
  titleVi: string;
  titleEn: string;
  source: string;
  locationVi: string;
  locationEn: string;
  noteVi: string;
  noteEn: string;
  url?: string;
}

export const CITATIONS: CitationEntry[] = [
  {
    id: "sgk-vl12-kntt",
    category: "textbook",
    authors: "Vũ Văn Hùng (Tổng chủ biên), Ngô Thái Hà, Nguyễn Thị Hạnh, Trần Ngọc Thắng",
    titleVi: "Chuyên đề học tập Vật lí 12 — Bộ sách Kết nối tri thức với cuộc sống",
    titleEn: "Physics 12 Specialized Study Topics — Connecting Knowledge with Life",
    source: "Nhà xuất bản Giáo dục Việt Nam (NXB GDVN)",
    locationVi: "Chuyên đề 3 (Ứng dụng vật lí trong một số ngành nghề) · Bài 6: Cải thiện hình ảnh chụp X-quang, Phần II – Mục 1 (Cải thiện độ sắc nét), Hình 6.4–6.7, trang 58–60",
    locationEn: "Topic 3 (Applied Physics) · Lesson 6: Improving X-Ray Image Quality, Part II – Section 1 (Improving Sharpness), Figures 6.4–6.7, pp. 58–60",
    noteVi: "Nguồn gốc cho ảnh mạch vành (H.6.4), nguồn hẹp vs rộng tạo bóng nửa tối (H.6.5), thu hẹp chùm electron/tiêu điểm Anode & chuẩn trực (H.6.6), và tấm chống tán xạ Chì–Nhôm (H.6.7).",
    noteEn: "Primary curriculum source for coronary angiogram (Fig. 6.4), penumbra from wide/narrow source (Fig. 6.5), electron focal spot & collimation (Fig. 6.6), and Pb–Al anti-scatter grid (Fig. 6.7).",
  },
  {
    id: "iaea-2014",
    category: "medical_physics",
    authors: "D. R. Dance, S. Christofides, A. D. A. Maidment, I. D. McLean, K. H. Ng (Editors)",
    titleVi: "Diagnostic Radiology Physics: A Handbook for Teachers and Students",
    titleEn: "Diagnostic Radiology Physics: A Handbook for Teachers and Students",
    source: "International Atomic Energy Agency (IAEA), Vienna, 2014 (STI/PUB/1564)",
    locationVi: "Chương 2 (Tương tác bức xạ – vật chất), Chương 3 (Ống tia X & Anode quay, tr. 55–82), Chương 6 (Hình học chiếu, độ sắc nét & lưới chống tán xạ, tr. 125–156)",
    locationEn: "Chapter 2 (Radiation Interactions), Chapter 3 (X-Ray Tubes & Rotating Anode, pp. 55–82), Chapter 6 (Projection Geometry, Unsharpness & Anti-scatter Grids, pp. 125–156)",
    noteVi: "Chuẩn quốc tế về định luật suy giảm I = I₀e^(−μx), nguyên lý tiêu điểm đường (Line Focus Principle), phân bố nhiệt trên vệt tiêu điểm (focal track) và tỉ phần tán xạ SF.",
    noteEn: "International reference for Beer–Lambert attenuation I = I₀e^(−μx), Line Focus Principle, focal track heat dissipation, and scatter fraction (SF).",
    url: "https://www-pub.iaea.org/mtcd/publications/pdf/pub1564webnew-74666420.pdf#page=125",
  },
  {
    id: "bushberg-2020",
    category: "medical_physics",
    authors: "J. T. Bushberg, J. A. Seibert, E. M. Leidholdt Jr., J. M. Boone",
    titleVi: "The Essential Physics of Medical Imaging (Ấn bản thứ 4)",
    titleEn: "The Essential Physics of Medical Imaging (4th Edition)",
    source: "Wolters Kluwer / Lippincott Williams & Wilkins, 2020",
    locationVi: "Chương 6 (Ống phát tia X & Anode quay), Chương 7 (Ghi hình X-quang: Bóng nửa tối Ug, Phóng đại M, Chuẩn trực & Lưới Pb–Al), tr. 171–248",
    locationEn: "Chapter 6 (X-ray Production & Rotating Anode), Chapter 7 (Projection Radiography: Geometric Unsharpness Ug, Magnification M, Collimation & Grids), pp. 171–248",
    noteVi: "Cơ sở toán học của công thức Ug = s·(d₂/d₁), M = (d₁+d₂)/d₁, định luật Duane–Hunt λ_min = hc/(eU) và bức xạ hãm Kramers.",
    noteEn: "Mathematical basis for Ug = s·(d₂/d₁), M = (d₁+d₂)/d₁, Duane–Hunt cutoff λ_min = hc/(eU), and Kramers Bremsstrahlung spectrum.",
  },
  {
    id: "ncbi-nbk564423",
    category: "medical_physics",
    authors: "T. M. Tafti, A. Maani (StatPearls / NCBI Bookshelf)",
    titleVi: "X-ray Image Production Equipment Operation",
    titleEn: "X-ray Image Production Equipment Operation",
    source: "National Center for Biotechnology Information (NCBI), U.S. National Library of Medicine",
    locationVi: "Mục Equipment Operation & Anode Heat Capacity (NBK564423)",
    locationEn: "Sections on Tube Housing, Rotating Anode Heat Capacity & Line Focus (NBK564423)",
    noteVi: "Đối chiếu tỉ lệ ~99% nhiệt lượng / ~1% bức xạ X khi electron đập bia Vonfram–Rheni và cơ chế quay cảm ứng 3.000–10.000 vòng/phút.",
    noteEn: "Reference for ~99% thermal vs ~1% X-ray conversion efficiency and 3,000–10,000 rpm induction-motor anode rotation.",
    url: "https://www.ncbi.nlm.nih.gov/sites/books/NBK564423/",
  },
  {
    id: "arpansa-spectrum",
    category: "diagram",
    authors: "Australian Radiation Protection and Nuclear Safety Agency (ARPANSA)",
    titleVi: "X-rays — Phổ bức xạ hãm và vạch đặc trưng Vonfram",
    titleEn: "X-rays — Bremsstrahlung & Tungsten Characteristic Spectrum",
    source: "Australian Government (arpansa.gov.au)",
    locationVi: "Mục Understanding Radiation: X-ray Spectrum (100 kV, Tungsten target 13°)",
    locationEn: "Understanding Radiation: Calculated X-ray Spectrum (100 kV, Tungsten target 13°)",
    noteVi: "Minh họa ngưỡng K-edge Vonfram (69,5 keV) làm xuất hiện các đỉnh Kα (~59,3 keV) và Kβ (~67,2 keV) trên phổ liên tục.",
    noteEn: "Illustrates Tungsten K-edge (69.5 keV) generating Kα (~59.3 keV) and Kβ (~67.2 keV) spikes over continuous Bremsstrahlung.",
    url: "https://www.arpansa.gov.au/understanding-radiation/what-is-radiation/ionising-radiation/x-ray",
  },
  {
    id: "jnmt-scatter-fig8",
    category: "diagram",
    authors: "P. E. Christian, K. M. Waterstram-Rich (Journal of Nuclear Medicine Technology)",
    titleVi: "X-Ray Imaging Physics for Technologists, Part 2: X-Ray Interactions and Image Formation",
    titleEn: "X-Ray Imaging Physics for Nuclear Medicine Technologists, Part 2: Image Formation",
    source: "Society of Nuclear Medicine and Molecular Imaging (JNMT, Vol. 33, No. 1)",
    locationVi: "Hình 8 (Figure 8): So sánh đường cong cường độ I_T khi không có tán xạ vs có tán xạ",
    locationEn: "Figure 8: X-Ray Intensity Profile Without Scatter vs With Scatter",
    noteVi: "Cơ sở thiết kế đồ thị tách 3 thành phần Ip, Is và IT = Ip + Is trong tab So sánh & Công thức.",
    noteEn: "Basis for the 3-curve detector intensity decomposition (Ip, Is, and IT = Ip + Is) in the Comparison & Formulas view.",
    url: "https://tech.snmjournals.org/content/33/1/3/F8",
  },
  {
    id: "mta-r-thermal",
    category: "diagram",
    authors: "MTA-R.de · Medizinisch-Technischer Radiologieassistent Fachportal",
    titleVi: "Die Röntgenröhre im medizinischen Einsatzbereich (3): Brennbahn-Temperaturverteilung",
    titleEn: "Medical X-Ray Tube (Part 3): Focal Track Temperature Distribution",
    source: "MTA-R Fachportal (mta-r.de)",
    locationVi: "Mục Brennbahn-Temperaturverteilung (70 kW, 200 Hz, A = 1×12 mm²)",
    locationEn: "Focal Track Temperature Profile at 0.0499 s (~10 revolutions)",
    noteVi: "Tư liệu đối chiếu mô hình phân bố nhiệt độ vòng tròn 0°–360° trên vành tiêu điểm khi Anode quay vs đứng yên.",
    noteEn: "Reference for the 0°–360° circular focal track temperature distribution profile for rotating vs stationary anode.",
    url: "https://www.mta-r.de/blog/die-rontgenrohre-im-medizinischen-einsatzbereich-3/",
  },
  {
    id: "mitaya-grid-clinical",
    category: "diagram",
    authors: "Mitaya Manufacturing Co. & Clinical Tree (clinicalpub.com)",
    titleVi: "Anti-scatter Grid Technical Information & Mammography Physics 101",
    titleEn: "Anti-scatter Grid Technical Information & Mammography Physics 101",
    source: "Mitaya Technical Info / ClinicalPub / @radJoja (Line Focus Principle)",
    locationVi: "Sơ đồ lá Chì–Nhôm (Pb–Al Interspacer) & Line Focus Principle",
    locationEn: "Pb–Al Interspacer Anti-scatter Grid & Line Focus Geometry Diagrams",
    noteVi: "Tư liệu cấu tạo vách Chì xen kẽ khe Nhôm đặt giữa bệnh nhân và Detector, cùng tỷ lệ hình chiếu tiêu điểm đường.",
    noteEn: "Reference for lead septa / aluminum interspacer grid construction and line-focus target projection ratio.",
    url: "https://www.mitaya.co.jp/english/technicalinformation_en.html",
  },
];
