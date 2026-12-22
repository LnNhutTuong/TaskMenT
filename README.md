# TaskMenT — Hệ thống Quản trị công việc Trường Đại học An Giang

Hệ thống quản lý công việc từ Ban Giám hiệu trở xuống: cơ cấu tổ chức & phân quyền, văn bản, mục tiêu (OKR) & kết quả chính, nhiệm vụ/giao việc, đề tài/đề án, nhập Excel và lưu trữ tệp tin.

> Tài liệu chi tiết: [Đặc tả hệ thống](docs/dac-ta-he-thong.md) · [Sơ đồ ERD](docs/erd/README.md)

---

## 1. Công nghệ sử dụng

| Thành phần | Công nghệ chính |
| --- | --- |
| **Backend** | NestJS 12, Prisma 7 (`@prisma/adapter-pg`), PostgreSQL 17, Vitest, Oxlint, ExcelJS, Math.js, AWS SDK S3 |
| **Frontend** | Next.js 16 (App Router), React 19, `@auth0/nextjs-auth0` v4, TanStack Query, Tailwind CSS v4, shadcn/Radix UI, Zod, React Hook Form |
| **Xác thực** | Auth0 Passwordless (OTP qua email) → Next.js xác minh OTP → gọi Backend kèm `INTERNAL_API_KEY` → Backend cấp JWT riêng (lưu trong cookie `httpOnly`) |
| **Lưu trữ tệp** | S3-compatible object storage (Cloudflare R2 / Backblaze B2) qua `StorageService` (khi `NODE_ENV=test` dùng bộ nhớ tạm) |
| **CI / Cron** | GitHub Actions ([`ci.yml`](.github/workflows/ci.yml), [`don-tep-mo-coi.yml`](.github/workflows/don-tep-mo-coi.yml)), Postman/Newman |

---

## 2. Cấu trúc thư mục

```text
TaskMenT/
├── backend/                  # API NestJS (global prefix: /api/v1)
│   ├── prisma/               # schema.prisma, migrations/, seed.ts
│   ├── postman/              # Collection, environment & fixtures cho CI/Newman
│   ├── src/                  # Các module nghiệp vụ (auth, bo-phan, muc-tieu, van-ban, tep-tin, ...)
│   ├── .env.example          # Mẫu biến môi trường cho Backend
│   └── prisma.config.ts      # Cấu hình Prisma 7 (đọc DATABASE_URL)
├── frontend/                 # Ứng dụng Next.js 16
│   ├── app/                  # App Router ((public), (dashboard), api/)
│   ├── components/           # UI & component theo module
│   ├── features/             # Schema, types, logic theo tính năng
│   ├── hooks/                # React Query hooks
│   ├── services/             # Gọi API qua Axios
│   └── .env.example          # Mẫu biến môi trường cho Frontend
├── docs/                     # Đặc tả hệ thống & sơ đồ ERD
└── .github/workflows/        # CI và tác vụ định kỳ dọn rác
```

---

## 3. Yêu cầu môi trường

- **Node.js**: phiên bản **22** trở lên (khớp với CI) và `npm`
- **PostgreSQL**: phiên bản **17** (chạy local hoặc cloud như Neon)
- **Tài khoản Auth0**: đã bật **Passwordless Email** (gửi OTP code)
- **Object Storage (S3-compatible)**: bucket & cặp access key / secret key (Cloudflare R2 hoặc Backblaze B2). *Không bắt buộc nếu chỉ chạy test với `NODE_ENV=test`.*

---

## 4. Hướng dẫn cài đặt và chạy local

### Bước 1: Clone repository

```bash
git clone <URL_REPOSITORY>
cd TaskMenT
```

### Bước 2: Thiết lập và chạy Backend

```bash
cd backend
npm ci
cp .env.example .env
```

Mở `backend/.env` và điền các giá trị thực tế theo bảng ở [Mục 5.1](#51-backend-backendenv).

Sau đó khởi tạo Prisma client, chạy migration và seed dữ liệu nền:

```bash
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
```

> `prisma db seed` là **idempotent** (an toàn khi chạy lại nhiều lần). Lệnh này chỉ tạo danh mục quyền hạn, vai trò, loại văn bản và 1 tài khoản `ADMIN` lấy từ `ADMIN_EMAIL` & `ADMIN_TEN`. Bộ phận và người dùng khác được ADMIN nhập qua giao diện hoặc Excel.

Chạy server ở chế độ phát triển:

```bash
npm run start:dev
```

Mặc định backend lắng nghe tại `http://localhost:8080` (hoặc giá trị `PORT` trong `.env`), prefix là `/api/v1`.

Kiểm tra nhanh trạng thái server:

```bash
curl http://localhost:8080/api/v1/health   # -> {"status":"ok"}
curl http://localhost:8080/api/v1/ready    # -> {"status":"Ready to work"} (kiểm tra kết nối DB)
```

### Bước 3: Thiết lập và chạy Frontend

Mở một terminal khác:

```bash
cd frontend
npm ci
cp .env.example .env
```

Mở `frontend/.env` và điền các giá trị thực tế theo bảng ở [Mục 5.2](#52-frontend-frontendenv).

> Đảm bảo `INTERNAL_API_KEY` ở `frontend/.env` **trùng khớp hoàn toàn** với `INTERNAL_API_KEY` ở `backend/.env`, và `API_URL` có kèm `/api/v1` (ví dụ `http://localhost:8080/api/v1`).

Chạy ứng dụng ở chế độ phát triển:

```bash
npm run dev
```

Mở trình duyệt tại `http://localhost:3000`.

### Bước 4: Build và chạy bản production (tùy chọn kiểm tra)

```bash
# Backend
cd backend
npm run build
npm run start:prod

# Frontend
cd frontend
npm run build
npm run start
```

---

## 5. Danh sách biến môi trường

> **Lưu ý bảo mật:** Không commit file `.env` thật lên Git. Chỉ dùng giá trị giả/mẫu trong `.env.example` và tài liệu.

### 5.1. Backend (`backend/.env`)

| Biến | Bắt buộc | Mặc định / Ví dụ | Mô tả |
| --- | :---: | --- | --- |
| `PORT` | Không | `8080` | Cổng chạy server NestJS |
| `NODE_ENV` | Không | `development` / `production` / `test` | Khi đặt là `test`, hệ thống dùng `MemoryStorageProvider` thay cho S3/R2 |
| `FE_URL` | Có | `http://localhost:3000` | Origin được phép gọi CORS |
| `DATABASE_URL` | Có | `postgresql://user:pass@localhost:5432/taskment` | Chuỗi kết nối PostgreSQL dùng cho Prisma CLI (`prisma.config.ts`), seed và runtime |
| `JWT_SECRET` | Có | Chuỗi ngẫu nhiên dài (≥ 32 ký tự) | Khóa bí mật ký và xác minh JWT do Backend cấp |
| `JWT_ACCESS_TOKEN_EXPIRES_IN` | Không | `15m` hoặc `1h` | Thời hạn hiệu lực của access token (theo định dạng `ms`) |
| `INTERNAL_API_KEY` | Có | Chuỗi ngẫu nhiên dài | Khóa bí mật xác thực giữa Next.js server / GitHub Actions và Backend qua header `x-internal-key` |
| `ALLOWED_EMAIL_DOMAINS` | Khuyến nghị | `agu.edu.vn` | Danh sách tên miền email được phép đăng nhập, phân cách bằng dấu phẩy `,` |
| `ADMIN_EMAIL` | Khi seed | `admin@agu.edu.vn` | Email tài khoản `ADMIN` được tạo khi chạy `npx prisma db seed` |
| `ADMIN_TEN` | Khi seed | `Quản trị viên` | Tên hiển thị của tài khoản `ADMIN` được tạo khi chạy `npx prisma db seed` |
| `STORAGE_BUCKET` | Có* | `taskment-files` | Tên bucket lưu tệp tin |
| `STORAGE_ENDPOINT` | Có* | `https://<account>.r2.cloudflarestorage.com` | Endpoint S3-compatible của nhà cung cấp lưu trữ |
| `STORAGE_REGION` | Có* | `auto` (R2) / `us-west-004` (B2) | Region của bucket |
| `STORAGE_KEY_ID` | Có* | `<access-key-id>` | Access Key ID của bucket |
| `STORAGE_APP_KEY` | Có* | `<secret-access-key>` | Secret Access Key của bucket |
| `STORAGE_MAX_BYTES` | Có | `15728640` | Dung lượng tối đa cho mỗi tệp tải lên tính theo **byte** (`15728640` = 15 MB) |
| `SO_NGAY_VAN_BAN_DUOC_AN` | Có | `7` | Số ngày lưu giữ văn bản đã ẩn trước khi tác vụ dọn dẹp xóa |

*\*Bắt buộc khi `NODE_ENV` khác `test`. Nếu đặt `NODE_ENV=test`, Backend dùng `MemoryStorageProvider` nên không kết nối tới S3/R2 thật.*

> **Mẹo sinh chuỗi bí mật ngẫu nhiên** cho `JWT_SECRET`, `INTERNAL_API_KEY`, `AUTH0_SECRET`:
> ```bash
> openssl rand -hex 32
> ```

### 5.2. Frontend (`frontend/.env`)

| Biến | Bắt buộc | Ví dụ | Mô tả |
| --- | :---: | --- | --- |
| `API_URL` | Có | `http://localhost:8080/api/v1` | URL gốc của Backend API (phải kèm `/api/v1`, không có dấu `/` cuối) |
| `INTERNAL_API_KEY` | Có | *(trùng với Backend)* | Khóa bí mật gửi trong header `x-internal-key` từ API routes Next.js sang Backend |
| `ALLOWED_EMAIL_DOMAINS` | Khuyến nghị | `agu.edu.vn` | Danh sách tên miền email được phép đăng nhập ở phía Frontend |
| `APP_BASE_URL` | Có | `http://localhost:3000` | URL gốc của Frontend (cần đổi sang domain thật khi deploy) |
| `AUTH0_DOMAIN` | Có | `<tenant>.us.auth0.com` | Domain ứng dụng Auth0 |
| `AUTH0_CLIENT_ID` | Có | `<client-id>` | Client ID của Auth0 Application |
| `AUTH0_CLIENT_SECRET` | Có | `<client-secret>` | Client Secret của Auth0 Application |
| `AUTH0_SECRET` | Có | Chuỗi ngẫu nhiên ≥ 32 byte | Secret mã hóa session của `@auth0/nextjs-auth0` |
| `AUTH0_AUDIENCE` | Tùy chọn | `https://api.taskment.local` | Audience nếu Auth0 được cấu hình API identifier riêng |
| `GOOGLE_CLIENT_ID` | Tùy chọn | `<google-client-id>` | Dùng khi bật đăng nhập Google OAuth |
| `GOOGLE_CLIENT_SECRET` | Tùy chọn | `<google-client-secret>` | Dùng khi bật đăng nhập Google OAuth |

### 5.3. GitHub Actions Secrets (tác vụ định kỳ)

Workflow [`.github/workflows/don-tep-mo-coi.yml`](.github/workflows/don-tep-mo-coi.yml) chạy hằng ngày lúc `20:00 UTC` (03:00 giờ VN) để gọi endpoint dọn văn bản đã ẩn và tệp tin mồ côi:

| Secret | Mô tả |
| --- | --- |
| `API_URL` | URL Backend production kèm `/api/v1` (không có dấu `/` cuối) |
| `INTERNAL_API_KEY` | Phải trùng khớp với `INTERNAL_API_KEY` trên Backend |

---

## 6. Kiểm thử và kiểm tra chất lượng

Các lệnh dưới đây tương ứng với pipeline CI tại [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

### Backend

```bash
cd backend
npx prisma validate      # Kiểm tra schema Prisma
npm run lint             # Chạy oxlint
npm run build            # Biên dịch TypeScript / NestJS
npm run test             # Chạy unit test (Vitest)
```

Chạy kiểm thử tích hợp API bằng Postman/Newman (cần DB đã migrate & seed và server đang chạy):

```bash
cd backend
head -c 16000000 /dev/zero > postman/fixtures/lon.pdf
npx newman run postman/backend_ci.postman_collection.json \
  --working-dir postman/fixtures \
  -e postman/backend_ci.postman_environment.json \
  --env-var BASE_URL=http://localhost:8080/api/v1 \
  --env-var INTERNAL_API_KEY="<INTERNAL_API_KEY>" \
  --env-var ADMIN_EMAIL="<ADMIN_EMAIL>" \
  --env-var chayThatSu=1
```

### Frontend

```bash
cd frontend
npm run lint             # Chạy ESLint
npm run build            # Build Next.js kiểm tra lỗi type/compile
```

---

## 7. Hướng dẫn triển khai (Deployment)

### 7.1. Database — Neon (PostgreSQL)

1. Tạo project PostgreSQL trên Neon và lấy connection string.
2. Từ máy local (hoặc CI), áp dụng schema và seed:
   ```bash
   cd backend
   DATABASE_URL="<NEON_DATABASE_URL>" npx prisma migrate deploy
   DATABASE_URL="<NEON_DATABASE_URL>" ADMIN_EMAIL="<email>" ADMIN_TEN="<ten>" npx prisma db seed
   ```

### 7.2. Backend — Render

1. Tạo **Web Service** trỏ vào repository, đặt **Root Directory** là `backend`.
2. Cấu hình:
   - **Build Command:** `npm ci && npx prisma generate && npm run build`
   - **Start Command:** `npm run start:prod`
   - **Health Check Path:** `/api/v1/health`
3. Khai báo toàn bộ biến môi trường bắt buộc ở [Mục 5.1](#51-backend-backendenv), trong đó `FE_URL` là URL production của Frontend (ví dụ `https://taskment.vercel.app`).
4. *Lưu ý:* Gói Render free tự ngủ sau 15 phút không có request nên lần gọi đầu có thể chậm; các tác vụ định kỳ được kích hoạt từ GitHub Actions thay vì cron nội bộ.

### 7.3. Frontend — Vercel

1. Import repository vào Vercel, đặt **Root Directory** là `frontend`.
2. Khai báo toàn bộ biến môi trường ở [Mục 5.2](#52-frontend-frontendenv), trong đó:
   - `API_URL`: URL Backend trên Render kèm `/api/v1` (ví dụ `https://taskment-api.onrender.com/api/v1`)
   - `APP_BASE_URL`: URL Frontend trên Vercel (ví dụ `https://taskment.vercel.app`)
   - `INTERNAL_API_KEY`: trùng khớp với Backend
3. Trong **Auth0 Dashboard**, thêm URL domain production vào **Allowed Callback URLs**, **Allowed Logout URLs** và **Allowed Web Origins** (nếu dùng redirect flow).

### 7.4. Kích hoạt tác vụ dọn rác định kỳ

Vào **GitHub Repository → Settings → Secrets and variables → Actions** và thêm 2 secret `API_URL` và `INTERNAL_API_KEY` theo [Mục 5.3](#53-github-actions-secrets-tác-vụ-định-kỳ). Có thể chạy thử thủ công qua tab **Actions → Dọn rác → Run workflow**.

---

## 8. Lỗi thường gặp (Troubleshooting)

| Hiện tượng | Nguyên nhân phổ biến & cách xử lý |
| --- | --- |
| Backend không khởi động, báo thiếu biến (`STORAGE_*`, `JWT_SECRET`, `SO_NGAY_VAN_BAN_DUOC_AN`, `STORAGE_MAX_BYTES`) | Kiểm tra lại `backend/.env` đã có đủ các biến bắt buộc ở [Mục 5.1](#51-backend-backendenv). Nếu chạy test không dùng R2/B2, đặt `NODE_ENV=test`. |
| Đăng nhập trả về lỗi `401` hoặc `502` từ API route `/api/auth/passwordless/*` | Kiểm tra `API_URL` có đúng prefix `/api/v1` chưa, Backend có đang chạy không, và `INTERNAL_API_KEY` ở FE và BE có trùng nhau không. |
| Email hợp lệ nhưng bị từ chối `403` | Kiểm tra `ALLOWED_EMAIL_DOMAINS` (ví dụ `agu.edu.vn`) hoặc đảm bảo email đã tồn tại trong bảng `NguoiDung`. |
| Chạy `npx prisma db seed` báo lỗi | Kiểm tra `DATABASE_URL`, `ADMIN_EMAIL` và `ADMIN_TEN` trong `backend/.env`, và đảm bảo đã chạy `npx prisma migrate deploy` trước đó. |
| Trình duyệt bị lỗi CORS khi gọi API | Đảm bảo `FE_URL` ở `backend/.env` khớp chính xác với URL Frontend (protocol, host, port, không thừa dấu `/` cuối). |
| `npx prisma` không nhận `DATABASE_URL` | Đảm bảo bạn chạy lệnh trong thư mục `backend/` (nơi có `prisma.config.ts` và `.env`). |
