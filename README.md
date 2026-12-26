# STEMPETITION 2026 — EDU AI K-12

Dự án web hỗ trợ học tập và chấm điểm **EDU AI K-12**.

- **Nhánh hiện tại:** `Hoang's_Nhanh`
- **Demo / Deploy:** https://stempetition-2026edu-ai-k-12.vercel.app
- **Thư mục mã nguồn:** `STEMPETITION 2026/EDU_AI_K12_MVP_Source (1)/edu-ai-k12`

## Cấu trúc chính

```text
STEMPETITION 2026/
└── EDU_AI_K12_MVP_Source (1)/
    └── edu-ai-k12/
        ├── api/                 # API endpoints
        ├── backend/             # Backend (Python)
        ├── frontend/            # Frontend
        ├── src/                 # Ứng dụng React + TypeScript + Vite
        ├── scripts/             # Tiện ích (vd: export roadmap catalog)
        ├── tests/               # Kiểm thử
        ├── ARCHITECTURE.md      # Thiết kế kiến trúc
        ├── ROADMAP_DESIGN.md    # Thiết kế lộ trình học tập (roadmap)
        ├── SECURITY.md          # Ghi chú bảo mật
        ├── vercel.json          # Cấu hình triển khai Vercel
        └── package.json         # Dependencies & scripts
```

## Công nghệ chính

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, KaTeX, Three.js, Motion
- **AI & Tài liệu:** `@google/genai`, `@mlc-ai/web-llm`, `pdfjs-dist`, `tesseract.js`, `mammoth`, `xlsx`
- **Backend / API:** Express & Python (`requirements.txt`, `pyproject.toml`)
- **Deploy:** Vercel

## Chạy cục bộ (Local)

```bash
cd "STEMPETITION 2026/EDU_AI_K12_MVP_Source (1)/edu-ai-k12"
npm install
# Sao chép .env.example sang .env.local và điền GEMINI_API_KEY
npm run dev
```

Các lệnh hữu ích khác:

```bash
npm run build             # Build production
npm run lint              # Kiểm tra kiểu TypeScript (tsc --noEmit)
npm run roadmap:catalog   # Xuất roadmap catalog
```

---

*README này được thêm ở thư mục gốc của nhánh `Hoang's_Nhanh` để giới thiệu nhanh cấu trúc và cách chạy dự án. Không ghi đè file `README.md` bên trong `edu-ai-k12/`.*