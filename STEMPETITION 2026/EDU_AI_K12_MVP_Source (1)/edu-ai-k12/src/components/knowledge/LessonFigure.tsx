// Schematic drawings use the same notation as the lesson.
type Diagram = [
  caption: string,
  strokes: string,
  labels: [number, number, string][],
];
const figures: Record<string, Diagram> = {
  "kb-math-01": [
    "Đáy hình hộp có hai cạnh a, b; chiều cao là h.",
    "M35 52h110v55H35z M35 52l30 -25h110l-30 25 M175 27v55l-30 25",
    [
      [84, 123, "a"],
      [165, 105, "b"],
      [19, 82, "h"],
    ],
  ],
  "kb-math-02": [
    "Cạnh huyền c nằm đối diện góc vuông.",
    "M35 18V100H180Z M35 87h13v13",
    [
      [96, 119, "a"],
      [16, 65, "b"],
      [108, 49, "c"],
    ],
  ],
  "kb-math-03": [
    "BH là hình chiếu của BS trên đáy.",
    "M15 105l45 -34h128l-45 34z M62 86V12l78 74z M62 76h10v10",
    [
      [50, 15, "S"],
      [49, 99, "H"],
      [140, 91, "B"],
    ],
  ],
  "kb-math-04": [
    "Đường cao SH hạ xuống tâm H của đáy.",
    "M35 78l144 0 -85 36z M99 8L35 78 M99 8l80 70 M99 8l-5 106 M99 8v82",
    [
      [100, 12, " S"],
      [101, 104, "H"],
      [21, 83, "A"],
    ],
  ],
  "kb-math-05": [
    "Hai xe tiến lại gần, khoảng cách giảm.",
    "M18 88h175 M32 65h52l-8 -5m8 5l-8 5 M180 65h-52l8 -5m-8 5l8 5",
    [
      [23, 47, "Xe A"],
      [145, 47, "Xe B"],
      [81, 108, "60 km"],
    ],
  ],
  "kb-math-09": [
    "Hai cạnh b, c kẹp góc A; a nằm đối diện.",
    "M30 98l58 -73 94 73z",
    [
      [15, 108, "A"],
      [43, 56, "c"],
      [104, 116, "b"],
      [137, 55, "a"],
    ],
  ],
  "kb-math-14": [
    "Phần giữa đường thẳng và parabol trên [0, 1].",
    "M30 16v89h157 M30 105l140 -83 Q100 105 30 105",
    [
      [17, 120, "0"],
      [164, 120, "1"],
      [62, 57, "y = x"],
      [114, 93, "y = x²"],
    ],
  ],
  "kb-math-15": [
    "Khoảng cách đo theo phương vuông góc.",
    "M26 100l37 -39h122l-37 39z M100 18v64h13v-10h-13",
    [
      [106, 22, "M"],
      [109, 96, "H"],
    ],
  ],
  "kb-phys-01": [
    "Độ dốc của đồ thị vận tốc là gia tốc.",
    "M32 18v87h150 M32 90l131 -62",
    [
      [10, 23, "v"],
      [184, 111, "t"],
    ],
  ],
  "kb-phys-02": [
    "Quỹ đạo khi bỏ qua lực cản của không khí.",
    "M20 105h175 M23 103Q105 -59 187 103 M105 23h38l-7 -4m7 4l-7 4",
    [
      [145, 29, "vₓ"],
      [82, 122, "mặt đất"],
    ],
  ],
  "kb-phys-03": [
    "Trọng lực hướng thẳng đứng trên mặt nghiêng.",
    "M20 105l157 -83v83z M77 66l32 -17 11 21 -32 17z M99 69v45l-5 -9m5 9l5 -9",
    [[108, 115, "P"]],
  ],
  "kb-phys-05": [
    "Lò xo kéo vật về vị trí cân bằng.",
    "M20 35v54 M20 62h12l6 -10 9 20 9 -20 9 20 9 -20 9 20 7 -10h18 M108 44h43v36h-43z M107 95H68l7 -4m-7 4l7 4",
    [
      [115, 67, "m"],
      [76, 115, "F"],
    ],
  ],
  "kb-phys-06": [
    "Hai sóng đi những quãng đường khác nhau tới M.",
    "M30 95l94 -72 59 72",
    [
      [16, 117, "S₁"],
      [177, 117, "S₂"],
      [120, 19, "M"],
      [64, 55, "d₁"],
      [159, 55, "d₂"],
    ],
  ],
  "kb-phys-08": [
    "Hai điện trở nằm trên cùng đường dòng điện.",
    "M10 60h30v-10h42v20H40v-10 M82 60h36v-10h42v20h-42v-10 M160 60h35",
    [
      [49, 42, "R₁"],
      [126, 42, "R₂"],
    ],
  ],
  "kb-phys-10": [
    "Tia tới song song trục chính đi qua tiêu điểm ảnh.",
    "M10 85h186 M101 13v99 M95 22l6 -9 6 9 M18 46h83l87 65",
    [
      [146, 104, "F′"],
      [84, 104, "O"],
    ],
  ],
  "kb-chem-02": [
    "Hai liên kết O–H tạo hình gấp khúc.",
    "M55 86l48 -39 51 39",
    [
      [39, 99, "H"],
      [97, 43, "O"],
      [157, 99, "H"],
    ],
  ],
  "kb-chem-03": [
    "Vòng sáu carbon với electron π phân bố trên vòng.",
    "M65 35l36 -20 36 20v42l-36 21 -36 -21z M122 56a21 21 0 1 1 -42 0a21 21 0 1 1 42 0",
    [],
  ],
  "kb-bio-02": [
    "Hai mạch DNA bổ sung và ngược chiều.",
    "M45 50h120 M45 80h120 M62 52v26 M91 52v26 M120 52v26 M149 52v26",
    [
      [12, 47, "5′"],
      [12, 97, "3′"],
      [46, 44, " A     T     G     C"],
      [46, 98, " T     A     C     G"],
      [177, 47, "3′"],
      [177, 97, "5′"],
    ],
  ],
};
// Short visual sequences for processes, timelines and worked comparisons.
const sequences: Record<string, string[]> = {
  "kb-math-06": ["x² − 9", "x² − 3²", "(x − 3)(x + 3)"],
  "kb-math-07": ["x + y = 5", "x − y = 1", "Cộng: 2x = 6", "x = 3, y = 2"],
  "kb-math-08": ["Nghiệm 2 và 3", "Tổng 5, tích 6", "x² − 5x + 6 = 0"],
  "kb-math-10": ["4 lựa chọn đầu", "3 lựa chọn sau", "12 thứ tự", "6 cặp"],
  "kb-math-11": ["3", "7", "11", "15", "19"],
  "kb-math-12": ["y = x²", "x < 0: giảm", "x = 0: cực tiểu", "x > 0: tăng"],
  "kb-math-13": ["log₂(x − 1) = 3", "x − 1 = 2³", "x = 9"],
  "kb-phys-04": [
    "Trước: A → · B đứng yên",
    "Va chạm đàn hồi, hai khối lượng bằng nhau",
    "Sau: A đứng yên · B →",
  ],
  "kb-phys-07": ["Khí: 6 L, 100 kPa", "Nén đẳng nhiệt", "Khí: 4 L, 150 kPa"],
  "kb-phys-09": [
    "Từ thông thay đổi",
    "Suất điện động cảm ứng",
    "Dòng cảm ứng trong vòng kín",
  ],
  "kb-phys-11": [
    "Thể tích chìm",
    "Trọng lượng chất lỏng bị chiếm chỗ",
    "Độ lớn lực đẩy",
  ],
  "kb-phys-12": [
    "Sơ cấp: 1000 vòng · 12 V",
    "Từ thông biến thiên trong lõi",
    "Thứ cấp: 250 vòng · 3 V",
  ],
  "kb-phys-13": ["Ban đầu: N₀", "Sau T: N₀/2", "Sau 2T: N₀/4", "Sau 3T: N₀/8"],
  "kb-chem-01": ["Na⁺ · Cl⁻ · Na⁺", "Cl⁻ · Na⁺ · Cl⁻", "Na⁺ · Cl⁻ · Na⁺"],
  "kb-chem-04": ["Saccharose + nước", "Thủy phân", "Glucose + fructose"],
  "kb-chem-05": [
    "0,2 mol chất tan",
    "250 mL = 0,25 L",
    "0,2 ÷ 0,25 = 0,8 mol/L",
  ],
  "kb-chem-06": [
    "Mg: số oxi hóa 0",
    "Nhường 2 electron",
    "Mg²⁺: số oxi hóa +2",
  ],
  "kb-chem-07": [
    "Điện lượng Q",
    "Số mol electron: Q/F",
    "Dùng tỉ lệ bán phản ứng",
  ],
  "kb-bio-01": [
    "Một tế bào 2n",
    "Giảm phân I: hai tế bào n",
    "Giảm phân II: bốn tế bào n",
  ],
  "kb-bio-03": ["Aa × Aa", "Mỗi bên cho A hoặc a", "AA · Aa · Aa · aa"],
  "kb-cs-01": ["1101₂", "8 + 4 + 0 + 1", "13₁₀"],
  "kb-cs-02": ["2 · 4 · 7 · 9 · 12", "Tìm 9: xét 7", "Giữ 9 · 12", "Gặp 9"],
  "kb-cs-03": ["FROM: chọn bảng", "WHERE: lọc dòng", "SELECT: lấy cột"],
  "kb-lit-01": [
    "“Hàng tre thì thầm”",
    "Hoạt động của người",
    "Tre như đang trò chuyện",
  ],
  "kb-lit-02": [
    "Luận điểm",
    "Chi tiết trong tác phẩm",
    "Giải thích mối liên hệ",
  ],
  "kb-eng-01": [
    "since 2020",
    "Hành động bắt đầu trước đây",
    "Liên hệ tới hiện tại",
  ],
  "kb-eng-02": [
    "If I had left earlier",
    "Giả thiết quá khứ",
    "I would have caught the bus",
  ],
  "kb-hist-01": [
    "1945 · Thành lập nước",
    "1975 · Giải phóng miền Nam",
    "1976 · Thống nhất về nhà nước",
    "1986 · Đổi mới",
  ],
  "kb-hist-02": [
    "Sau năm 1945",
    "Hai cực Hoa Kỳ và Liên Xô",
    "1991 · Liên Xô tan rã",
  ],
  "kb-geo-01": ["300 000 người", "Chia cho 1 500 km²", "200 người/km²"],
  "kb-civ-01": [
    "Muốn bán 100 kg",
    "Muốn mua 70 kg cùng mức giá",
    "Dư cung 30 kg",
  ],
  "kb-civ-02": ["Chỉ số giá 120", "Tăng lên 126", "Tăng 6/120 = 5%"],
  "kb-civ-03": [
    "950 người có việc",
    "50 người thất nghiệp",
    "Tỉ lệ: 50/1000 = 5%",
  ],
  "kb-civ-04": ["Thu ngân sách", "Phân bổ theo dự toán", "Chi cho giáo dục"],
  "kb-civ-05": [
    "Nhận diện chủ thể",
    "Xác định quyền và nghĩa vụ",
    "Đề xuất cách ứng xử",
  ],
};
export function LessonFigure({ id }: { id: string }) {
  const figure = figures[id];
  if (!figure) {
    const steps = sequences[id];
    if (!steps) return null;
    return (
      <figure
        className="flex max-w-full flex-wrap items-center justify-center gap-2"
        aria-label="Sơ đồ minh họa"
      >
        {steps.map((step, i) => (
          <span key={i} className="inline-flex items-center gap-2">
            {i > 0 && (
              <span aria-hidden="true" className="text-slate-400">
                ·
              </span>
            )}
            <span className="rounded-lg border border-teal-100 bg-teal-50 px-3 py-2 text-sm text-teal-950">
              {step}
            </span>
          </span>
        ))}
      </figure>
    );
  }
  const [caption, path, labels] = figure;
  return (
    <figure className="max-w-64 text-center">
      <svg
        aria-hidden="true"
        className="mx-auto h-36 w-full"
        viewBox="0 0 210 130"
      >
        <path
          d={path}
          fill="none"
          stroke="#0f766e"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {labels.map(([x, y, text], i) => (
          <text
            key={i}
            x={x}
            y={y}
            xmlSpace="preserve"
            fill="#243348"
            fontSize="13"
          >
            {text}
          </text>
        ))}
      </svg>
      <figcaption className="text-xs text-slate-600">{caption}</figcaption>
    </figure>
  );
}
