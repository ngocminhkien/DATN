# AGENTS.md — RÀO CHẮN MỀM & HIẾN PHÁP KIẾN TRÚC DỰ ÁN (VIBE CODING HARNESS)

Dự án này áp dụng **Hệ thống Kiểm soát 2 Tầng** nhằm triệt tiêu **Organic Architecture** (kiến trúc tự phát, chắp vá, hỗn loạn). Mọi Agent làm việc trong kho mã nguồn này phải tuân thủ tuyệt đối các quy tắc dưới đây trước, trong và sau khi viết code.

---

## 1. KIẾN TRÚC THƯ MỤC CÔ LẬP & GIẤU BỐI CẢNH (ISOLATED & CONTEXT-NEUTRAL ARCHITECTURE)

### 1.1. Cấu trúc chuẩn của dự án
Mọi tính năng nghiệp vụ phải được cô lập hoàn toàn trong thư mục riêng biệt. Không viết dồn code tính năng vào chung một chỗ.

```text
src/
├── app/                        # Tầng khởi tạo, Routing, Layout tổng (Chỉ lắp ghép các feature, không chứa logic)
├── features/                   # TẦNG TÍNH NĂNG CÔ LẬP (Mỗi tính năng 1 thư mục độc lập)
│   └── <natural-domain-name>/  # Tên thư mục tự nhiên, trung tính (VD: auth, billing, editor)
│       ├── ui/                 # Components, Views, Screens của riêng tính năng này
│       ├── model/              # State, Hooks, Domain Logic nội bộ
│       ├── api/                # Data fetching, Adapters của tính năng
│       └── index.ts            # PUBLIC API DUY NHẤT: Chỉ export những gì cho phép bên ngoài dùng
└── shared/                     # Hạ tầng dùng chung (UI primitives, utils, types thuần túy)
```

### 1.2. Luật Biên giới (Boundary Law)
1. **Cô lập tuyệt đối**: Code trong `src/features/feature-a/` **cấm import trực tiếp** vào các file con (`ui/`, `model/`, `api/`) của `src/features/feature-b/`. Nếu cần giao tiếp, bắt buộc đi qua `src/features/feature-b/index.ts` hoặc đẩy phần chung xuống `src/shared/`.
2. **Đặt tên tự nhiên (Blind Context-Neutral Naming)**:
   - Tên thư mục và tên file phải phản ánh đúng bản chất miền nghiệp vụ tự nhiên.
   - **CẤM** các từ khóa làm lộ ngữ cảnh lịch sử sửa lỗi hoặc thử nghiệm của AI: `temp`, `tmp`, `hack`, `fix`, `bugfix`, `patch`, `v2`, `v3`, `new`, `old`, `backup`, `copy`, `ai`, `vibe`, `dummy`, `mock_test`.

---

## 2. LUẬT CẤM COMMENT TUYỆT ĐỐI (ZERO-COMMENT POLICY)

1. **Cấm 100% comment trong code**: Không được viết `//`, `/* */`, `/** */`, `#` (trừ shebang `#!/...` ở dòng 1), hay `<!-- -->` trong bất kỳ file mã nguồn nào (`.ts`, `.tsx`, `.js`, `.jsx`, `.py`, `.go`, `.rs`, `.dart`, `.css`, `.html`).
2. **Tự giải thích bằng định danh (Self-Documenting)**:
   - Thay vì viết comment giải thích một khối lệnh, hãy tách khối lệnh đó thành một hàm nhỏ có tên mô tả chính xác hành động (ví dụ: `calculateProratedSubscriptionFee()` thay vì `// Calculate fee`).
   - Không bao giờ để lại code cũ bị comment-out hoặc `TODO` / `FIXME`.

---

## 3. HỆ THỐNG KIỂM SOÁT 2 TẦNG & QUY TẮC VÀNG (2-TIER CONTROL & GOLDEN RULE)

| Tầng kiểm soát | Thành phần | Vai trò |
| :--- | :--- | :--- |
| **Tầng 1: Rào chắn mềm** | `AGENTS.md`, `GEMINI.md`, `FEATURE_MAP.md`, Prompt | Định hướng kiến trúc, quy ước đặt tên và quy trình cho AI ngay từ đầu. |
| **Tầng 2: Rào chắn cứng** | `node scripts/vibe-guard.mjs`, `.agents/guardrails.json`, `.agents/hooks.json`, Linter, CI | Chặn tự động ở cửa cuối: Quét comment, kiểm tra cô lập thư mục, kiểm tra đồng bộ Feature Map và thực thi các luật chặn. |

### Quy tắc Vàng (The Golden Rule)
- **Nhắc lần 1**: Sửa lỗi và bổ sung hướng dẫn vào `AGENTS.md`.
- **Nhắc lần 2 (Cùng một vấn đề)**: **BẮT BUỘC** kích hoạt skill `vibe-golden-rule` để thêm ngay quy tắc chặn tự động vào `.agents/guardrails.json` (mục `goldenRuleCustomChecks`) hoặc `scripts/vibe-guard.mjs`. Không được phép tiếp tục nếu lỗi đó chưa bị chặn tự động bởi hệ thống!

---

## 4. BẢN ĐỒ TÍNH NĂNG (`FEATURE_MAP.md` & `feature-map.json`)

Trước khi bắt đầu code và trước khi kết thúc nhiệm vụ, AI phải đồng bộ hóa Bản đồ Tính năng:
- **Ở đâu trong code**: Đường dẫn thư mục tính năng (`featureDir`) và file màn hình chính (`entryFile`).
- **Phím tắt là gì**: Mảng `shortcuts` định nghĩa tổ hợp phím (`keyCombo`) và hành vi (`action`, `expectedEffect`).
- **Thẻ DOM nào tương ứng**: Khối `domContract` định nghĩa `rootSelector` và danh sách các thẻ tương tác kèm `data-testid` bắt buộc có mặt trên DOM.

---

## 5. KỸ NĂNG TỰ KIỂM CHỨNG & VÒNG LẶP ẨN DANH 10/10 (VERIFICATION & BLIND LOOP 10/10)

Mọi thay đổi tính năng phải trải qua quy trình trong `.agents/skills/vibe-verification-loop/SKILL.md`:

1. **Chạy Rào chắn cứng**:
   ```powershell
   node scripts/vibe-guard.mjs
   ```
2. **Tự kiểm chứng trên Trình duyệt / Bộ mô phỏng**:
   - Dùng Chrome DevTools Protocol (MCP `chrome-devtools`) hoặc trình duyệt headless để mở từng `route` trong `feature-map.json`.
   - Kiểm tra sự hiện diện thực tế của các thẻ DOM trong `domContract`, bấm thử các `shortcuts`, kiểm tra Console Errors = 0 và Network Errors = 0.
3. **Kiểm thử Ẩn danh & Vòng lặp 10/10**:
   - Chấm điểm trên thang 10 (Rào chắn cứng 2đ + Feature Map 2đ + Runtime CDP 2đ + Phím tắt/Tương tác 2đ + Kiểm thử ẩn danh 2đ).
   - Cập nhật biên bản chấm điểm vào `.agents/vibe-score.json`.
   - **Lệnh Loop**: Nếu điểm `< 10/10`, tự động lặp lại vòng lặp `Sửa lỗi → Chạy Rào chắn cứng → Kiểm chứng CDP → Chấm điểm` cho đến khi đạt tuyệt đối **10/10**.

---

## 6. QUY TẮC AN TOÀN ĐẨY CODE LÊN GITHUB (GIT COMMIT & PUSH POLICY)

**Remote Repository**: `https://github.com/ngocminhkien/DATN.git`

**Quy tắc tự động (Standing Workflow)**: Từ nay trở đi, sau khi hoàn thành bất kỳ tính năng, sprint hay hạng mục công việc nào và đã vượt qua `node scripts/vibe-guard.mjs --all` cùng bộ kiểm thử tương ứng, AI **bắt buộc tự động** kiểm tra `git status`, `git add` các tệp hợp lệ, `git commit` theo chuẩn Conventional Commits và `git push origin main` lên GitHub.

Trước khi thực hiện `git add`, `git commit` và `git push`, AI **bắt buộc** phải kiểm tra danh sách staged files và đảm bảo tuân thủ nghiêm ngặt ranh giới:

### 6.1. Những thứ ĐƯỢC PHÉP đẩy lên GitHub:
- Mã nguồn nghiệp vụ sạch: `src/`, `scripts/`
- Bộ tài liệu, kiến trúc và rào chắn: `README.md`, `AGENTS.md`, `GEMINI.md`, `FEATURE_MAP.md`, `feature-map.json`, `rules/`
- Cấu hình dự án & bộ khung Agent: `.gitignore`, `package.json`, `requirements.txt`, `pyproject.toml`, Dockerfile, `.agents/` (chỉ chứa `skills/`, `rules/`, `guardrails.json`, `hooks.json`)
- Bộ kịch bản kiểm thử: `tests/`

### 6.2. Những thứ TUYỆT ĐỐI CẤM đẩy lên GitHub:
- **Secrets, API Keys, Credentials & Tokens**: `.env`, `.env*.local`, `*.pem`, `*.key`, `*.cert`, private config.
- **Tập dữ liệu lớn & Dữ liệu khách hàng nhạy cảm**: `data/raw/*`, `data/processed/*`, file CSV/Parquet lớn (>50MB). *(Chỉ lưu code pipeline xử lý dữ liệu và sample schema)*.
- **Trọng số & Checkpoints mô hình ML/DL nặng**: `models/*.pt`, `models/*.pth`, `models/*.onnx`, `models/*.h5`, `*.pkl`, `*.bin`. *(Chỉ lưu code model architecture, training, inference)*.
- **Môi trường ảo & dependencies**: `.venv/`, `venv/`, `env/`, `node_modules/`.
- **Thư mục build & cache**: `__pycache__/`, `.next/`, `dist/`, `build/`, `.ipynb_checkpoints/`, `*.tsbuildinfo`.
- **Nhật ký thực thi & phiên làm việc tạm của Agent**: `.agents/teamwork/`, `*.log`, `tmp/`, `.antigravity/teamwork/`.
- **Tệp rác hệ điều hành**: `.DS_Store`, `Thumbs.db`, `.idea/`.
