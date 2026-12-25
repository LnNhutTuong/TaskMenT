# Hệ thống Quản trị công việc Trường Đại Học An Giang - Đặc tả hệ thống

**Phiên bản:** v1.2 | **Ngày:** 20/12/2026 | **Chủ dự án:** Lâm Nguyễn Nhựt Tường dz

Tài liệu này là nguồn sự thật chung cho toàn bộ dự án. Đọc phần 0 trước. Phần nào ghi "(đề xuất)" là đề xuất chưa chốt rõ; phần "(đã chốt)" là đã xác nhận.

## 0. Cách dùng và cập nhật tài liệu

- Đính kèm file này khi bắt đầu phiên làm việc mới. Nói rõ sprint và mã việc, ví dụ "Sprint 4, việc S4-09".
- Kế hoạch sprint nằm ở file `KeHoach_Sprint_TaskMenT.xlsx` (24 sprint, 2/11/2026 đến 13/4/2027).
- Khi đổi quyết định, cập nhật phiên bản mới (v1.2, v1.3...) kèm dòng ở mục "Nhật ký thay đổi" cuối file.

## 1. Mục tiêu và phạm vi

- **Hệ thống Quản trị công việc Trường Đại Học An Giang**, quản lý **từ Ban Giám hiệu trở xuống** (các việc của Ban Giám hiệu ở cấp trên nhà trường nằm ngoài hệ thống).
- Người dùng: cán bộ, giảng viên, nhân viên dùng email `@agu.edu.vn` (sinh viên dùng đuôi khác, không vào hệ thống). Dự kiến dưới 200 người.
- Chức năng chính: cơ cấu tổ chức và phân quyền, văn bản, OKR, nhiệm vụ và giao việc, đề tài/đề án, KPI động, đánh giá theo kỳ, thông báo (trong ứng dụng và email), import/export Excel, AI gợi ý tạo nhiệm vụ (co giãn).
- Mốc: **7/3/2027** hệ thống chạy 100% để báo cáo giai đoạn 1; **13/4/2027** báo cáo khóa luận.

## 2. Công nghệ và hạ tầng

| Phần            | Lựa chọn                                                                                                                                       |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend         | NestJS 12, Prisma 7 (adapter-pg), PostgreSQL, vitest, oxlint, mathjs (engine công thức), Postman/newman                                        |
| Frontend        | Next.js 16, React 19, `@auth0/nextjs-auth0` v4, TanStack Query, shadcn/Radix, react-hook-form, zod, sonner                                     |
| Đăng nhập       | Auth0 Passwordless (OTP qua email) và Google OAuth bằng email trường. Next.js xác minh OTP, backend cấp JWT riêng (xem 3.1)                    |
| Deploy miễn phí | Frontend: Vercel Hobby. Backend: Render (gói free, ngủ sau 15 phút). Database: Neon (0,5 GB)                                                   |
| Lưu file        | Cloud miễn phí qua `StorageService` trừu tượng: Backblaze B2 nếu đăng ký không đòi thẻ, nếu không thì Supabase Storage. Không dùng Cloudflare  |
| Email           | Brevo (đề xuất, 300 email mỗi ngày). Chưa có tên miền riêng, cần kiểm tra việc gửi tới người dùng thật ở S16                                   |
| AI              | Model nhỏ chạy local (laptop Ubuntu 24, RAM 12 GB, không GPU rời), gọi qua HTTP, địa chỉ ở biến môi trường. Phần co giãn, cắt đầu tiên khi trễ |

Hệ quả của Render free: server ngủ nên **tác vụ theo lịch không chạy khi ngủ** (dùng GitHub Actions gọi endpoint) và lần gọi đầu rất chậm (đánh thức server trước khi demo).

Biến môi trường đề xuất (chỉ tên, không ghi giá trị): `DATABASE_URL`, `JWT_SECRET`, `INTERNAL_API_KEY` (khóa bí mật giữa server Next.js và backend), `ALLOWED_EMAIL_DOMAINS`, `AUTH0_*`, `GOOGLE_*`, `STORAGE_*`, `BREVO_API_KEY`, `AI_BASE_URL`.

## 3. Đăng nhập và tài khoản (đã chốt)

### 3.1 Luồng

1. Người dùng nhập email trên Next.js. Server Next.js gọi Auth0 để gửi và xác minh OTP (hoặc đăng nhập Google).
2. Sau khi xác minh, server Next.js gọi endpoint đăng nhập của backend **kèm `INTERNAL_API_KEY`**. Không có khóa thì backend từ chối.
3. Backend cấp JWT riêng, lưu trong cookie httpOnly ở Next.js.

### 3.2 Quy tắc cho phép đăng nhập

- Cho vào nếu email thuộc **tên miền được phép HOẶC email đã có sẵn trong bảng `NguoiDung`** (ví dụ admin hoặc tài khoản test do admin tạo trước).
- Tên miền được phép đặt trong `ALLOWED_EMAIL_DOMAINS`. Production: `agu.edu.vn`. Môi trường test có thể thêm tên miền khác.
- Lần đăng nhập đầu tiên với email hợp lệ chưa có tài khoản: tạo `NguoiDung` mới **không có quyền và chưa thuộc bộ phận nào** cho đến khi ADMIN gán.
- Bỏ hẳn mật khẩu: không còn cột `password`, không còn trang đăng ký hay đăng nhập admin bằng mật khẩu.
- Seed chỉ tạo **ADMIN** (email test), cùng quyền, vai trò và loại văn bản. Bộ phận và người dùng do ADMIN nhập qua giao diện hoặc Excel.

## 4. Cơ cấu tổ chức (đã chốt)

### 4.1 Cây tổ chức

```
Ban Giám hiệu (gốc, không thuộc nhóm nào)
 |- Khoa (nhóm Đào tạo)  |- Bộ môn của Khoa
 |- Bộ môn độc lập (Giáo dục thể chất, Giáo dục quốc phòng; nhóm Đào tạo)
 |- Phòng (nhóm Chức năng)
 |- Trung tâm, Viện, Trường phổ thông (nhóm Sự nghiệp; có một Trung tâm thuộc nhóm Chức năng)
 |- Thư viện (nhóm Chức năng)
```

- Ba "đơn vị" (Đào tạo, Chức năng, Sự nghiệp) **chỉ là nhãn phân loại cố định** (enum `NhomDonVi`), không phải nút có người phụ trách. Đổi nhãn thì sửa enum.
- Mọi ô trong cây là một dòng của bảng `BoPhan`.
- Mỗi bộ phận có **đúng 1 Trưởng và có Phó** (Phó là bắt buộc). Ban Giám hiệu có thể có 2 Phó Hiệu trưởng.
- Thư viện và Trường phổ thông thực hành chưa có danh mục chức vụ nên **chưa tạo hai bộ phận này**. Thêm sau chỉ là thêm vai trò và bộ phận.

### 4.2 Danh mục vai trò theo loại bộ phận

Vai trò **không dùng chung** giữa các loại bộ phận. Mỗi vai trò có bộ quyền riêng. Cột `capBac` (`TRUONG`, `PHO`, `THANH_VIEN`) chỉ để thuật toán nhận biết cấp bậc, không để chia sẻ quyền.

| Loại bộ phận               | Trưởng                 | Phó                                    | Thành viên      |
| -------------------------- | ---------------------- | -------------------------------------- | --------------- |
| Ban Giám hiệu              | Hiệu trưởng (tối đa 1) | Phó Hiệu trưởng (tối đa 2, chỉnh được) | (không có)      |
| Khoa                       | Trưởng khoa            | Phó khoa                               | Giảng viên      |
| Bộ môn                     | Trưởng bộ môn          | Phó bộ môn                             | Giảng viên      |
| Phòng                      | Trưởng phòng           | Phó phòng                              | Nhân viên       |
| Viện                       | Trưởng viện            | Phó viện                               | Nhân viên       |
| Trung tâm                  | Trưởng trung tâm       | Phó trung tâm                          | Nhân viên       |
| Thư viện, Trường phổ thông | chưa định nghĩa        | chưa định nghĩa                        | chưa định nghĩa |

Vai trò ngoài bộ phận: `ADMIN` (phạm vi hệ thống); `CHU_NHIEM` và `THANH_VIEN_DE_TAI` (phạm vi đề tài/đề án). Khoa có thêm vai trò nhân viên hoặc giáo vụ không: chưa có thông tin, thêm sau nếu cần.

Một người có thể thuộc nhiều bộ phận (kiêm nhiệm), mỗi bộ phận một vai trò riêng. Quyền của họ ở mỗi bộ phận lấy từ vai trò tại bộ phận đó.

## 5. Quy ước đặt tên

- Model: PascalCase tiếng Việt không dấu (`NhiemVu`). Trường: camelCase tiếng Việt không dấu (`boPhanId`, `hanHoanThanh`), riêng `id`, `createdAt`, `updatedAt`, `deletedAt` giữ tiếng Anh.
- Giá trị enum: viết hoa không dấu, nối bằng gạch dưới (`DAO_TAO`).
- Từ "đơn vị đo" dùng `donViDo` để không nhầm với "đơn vị" (nhóm).
- Mã ngắn (`ma`) của bộ phận, đề tài, nhiệm vụ: duy nhất, dùng làm khóa tham chiếu trong Excel. Bộ phận nhập tay khi tạo; **đề tài và nhiệm vụ tự sinh** (ví dụ `DT-2026-001`).
- **Xóa mềm** (`deletedAt`): `NguoiDung`, `NhiemVu`, `DeTaiDeAn`, `MucTieu`, `PhieuDanhGia`. `BoPhan` dùng `ngungHoatDong`. `VanBan` dùng cột `trangThai`. Các bảng phụ trợ và bảng nối xóa cứng theo cascade.

## 6. Danh sách 40 bảng

Sơ đồ ERD v1 (tách theo từng nhóm và sơ đồ tổng quan) được lưu tại thư mục [`docs/erd/`](./erd/README.md).

### 6.1 Enum (19 enum trong `schema.prisma`)

- `NhomDonVi`: `DAO_TAO`, `CHUC_NANG`, `SU_NGHIEP`
- `LoaiBoPhan`: `BAN_GIAM_HIEU`, `KHOA`, `BO_MON`, `PHONG`, `VIEN`, `TRUNG_TAM`, `THU_VIEN`, `TRUONG`
- `CapBac`: `TRUONG`, `PHO`, `THANH_VIEN`
- `PhamViVaiTro`: `HE_THONG`, `BO_PHAN`, `DE_TAI`
- `MucUuTien`: `THAP`, `TRUNG_BINH`, `CAO`, `KHAN_CAP`
- `NguonTaoNhiemVu`: `TU_DANG_KY`, `DUOC_GIAO`
- `LoaiDeTai`: `DE_TAI`, `DE_AN`
- `LoaiDauRa`: `TAI_LIEU`, `LIEN_KET`, `KHAC`
- `TrangThaiMinhChung`: `CHO_DUYET`, `DA_CHAP_NHAN`, `BI_TRA_LAI`
- `TrangThaiVanBan`: `CON_HIEU_LUC`, `HET_HIEU_LUC`, `DA_AN` (đã chốt)
- `LoaiPheDuyet`: `GIAO_NGANG`, `DANG_KY`
- `TrangThaiPheDuyet`: `CHO_DUYET`, `DA_DUYET`, `TU_CHOI`
- `NhomChiSo`: `MUC_TIEU`, `KET_QUA`
- `CapApDungCongThuc`: `NHIEM_VU`, `KY`
- `KieuChamTieuChi`: `NHI_PHAN` (đảm bảo hoặc không), `DIEM`
- `TrangThaiPhieu`: `NHAP`, `DA_NOP`, `DANG_CHAM`, `CHO_XAC_NHAN`, `HOAN_TAT`
- `LoaiNguoiCham`: `CHAM`, `XAC_NHAN`
- `LoaiNhapExcel`: `BO_PHAN`, `NGUOI_DUNG`, `NHIEM_VU`, `DE_TAI`
- `TrangThaiPhienNhap`: `XEM_TRUOC`, `DA_DUYET`, `DA_HUY`, `LOI`

### 6.2 Nhóm A - Tổ chức và phân quyền (7 bảng)

| Bảng              | Cột chính và quan hệ                                                                                                         | Ghi chú                                                                                                                                                                          |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NguoiDung`       | `id`, `email` (duy nhất), `ten`, `anhDaiDien`, `ngaySinh`, `deletedAt`                                                       | Không có password. Không lưu chức vụ Đảng và đoàn thể (nhạy cảm; chỉ có chỗ ký trên mẫu xuất)                                                                                    |
| `BoPhan`          | `id`, `ma` (duy nhất), `ten`, `loai`, `nhom` (null cho Ban Giám hiệu), `boPhanChaId`, `ngungHoatDong`, `thongTinThem` (Json) | Cây, chặn vòng lặp. Nhóm của bộ môn lấy theo Khoa cha (đề xuất)                                                                                                                  |
| `ThanhVienBoPhan` | khóa `(nguoiDungId, boPhanId)`, `vaiTroId`, `capBac`, `ngayThamGia`, `ngayKetThuc`                                           | Đổi vai trò là sửa dòng, không lưu lịch sử vai trò. `capBac` là bản sao từ `VaiTro.capBac` (service điền khi gán) để chỉ mục "1 Trưởng mỗi bộ phận" kiểm tra được trong một bảng |
| `VaiTro`          | `id`, `ma` (duy nhất), `ten` (chính là chức vụ hiển thị), `phamVi`, `loaiBoPhan`, `capBac`, `soLuongToiDa`                   | `loaiBoPhan` và `capBac` bắt buộc khi phạm vi `BO_PHAN`                                                                                                                          |
| `QuyenHan`        | `id`, `ma` (duy nhất, ví dụ `van_ban.tai_len`), `moTa`                                                                       |                                                                                                                                                                                  |
| `VaiTroQuyenHan`  | khóa `(vaiTroId, quyenHanId)`                                                                                                | Quyền gắn cho vai trò, không gắn trực tiếp cho người                                                                                                                             |
| `NguoiDungVaiTro` | khóa `(nguoiDungId, vaiTroId)`                                                                                               | Chỉ vai trò hệ thống (`ADMIN`)                                                                                                                                                   |

### 6.3 Nhóm B - Tệp và văn bản (5 bảng)

| Bảng            | Cột chính và quan hệ                                                                                                                            | Ghi chú                                                                                                       |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `TepTin`        | `id`, `tenGoc`, `mimeType`, `kichThuoc`, `khoaLuuTru`, `nhaCungCap`, `nguoiTaiLenId`, `taiLenLuc`                                               | Lưu khóa lưu trữ, không lưu URL đầy đủ. Dùng chung cho văn bản và minh chứng                                  |
| `LoaiVanBan`    | `id`, `ma`, `ten`, `moTa`, `thuTu`, `dangDung`                                                                                                  | Danh sách cố định, người có thẩm quyền thêm bớt. Không xóa loại đang dùng (chỉ tắt)                           |
| `VanBan`        | `id`, `soHieu`, `trichYeu`, `loaiVanBanId`, `coQuanBanHanh`, `ngayBanHanh`, `boPhanQuanLyId`, `tepTinId`, `trangThai`, `nguoiTaiLenId`, `anLuc` | Mọi người xem được; tải lên cần quyền. Hiệu lực và phiên bản nằm trong file PDF, hệ thống chỉ giữ `trangThai` |
| `VanBanNhiemVu` | khóa `(vanBanId, nhiemVuId)`                                                                                                                    | Văn bản căn cứ giao việc, không bắt buộc với nhiệm vụ lẻ                                                      |
| `VanBanDeTai`   | khóa `(vanBanId, deTaiId)`                                                                                                                      | Bắt buộc ít nhất 1 văn bản để kích hoạt đề tài/đề án (đã chốt, dạng cờ cấu hình)                              |

### 6.4 Nhóm C - Đề tài/đề án và nhiệm vụ (8 bảng)

| Bảng                   | Cột chính và quan hệ                                                                                                                                                                                                                                                          | Ghi chú                                                                               |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `DeTaiDeAn`            | `id`, `ma` (tự sinh), `ten`, `moTa`, `loai`, `boPhanChuTriId`, `ngayBatDau`, `ngayKetThuc`, `daKichHoat`, `thongTinThem` (Json), `deletedAt`                                                                                                                                  | Một bảng cho cả đề tài và đề án; trường riêng nằm trong Json. `daKichHoat` là đề xuất |
| `DeTaiBoPhan`          | khóa `(deTaiId, boPhanId)`                                                                                                                                                                                                                                                    | Các bộ phận phối hợp (đề tài liên bộ phận)                                            |
| `ThanhVienDeTai`       | khóa `(deTaiId, nguoiDungId)`, `vaiTroId`                                                                                                                                                                                                                                     | Đúng 1 chủ nhiệm                                                                      |
| `NhiemVu`              | `id`, `ma` (tự sinh), `tieuDe`, `moTa`, `mucUuTien`, `hanHoanThanh`, `nguonTao`, `moTaKpi`, `thongTinThem` (Json), `boPhanQuanLyId`, `deTaiId` (null = nhiệm vụ lẻ), `nhiemVuChaId`, `nguoiTaoId`, `congThucId`, `buocQuyTrinhId` (trạng thái tổng), `coHieuLuc`, `deletedAt` | `moTaKpi` mô tả KPI bằng chữ. `coHieuLuc` là đề xuất: false khi đang chờ duyệt        |
| `NhiemVuNguoiThucHien` | khóa `(nhiemVuId, nguoiDungId)`, `boPhanId` (làm thay mặt bộ phận nào), `buocQuyTrinhId` (trạng thái riêng), `nguoiGiaoId`, `ngayGiao`, `ngayHoanThanh`                                                                                                                       | Trạng thái và KPI theo từng người                                                     |
| `PheDuyetNhiemVu`      | `id`, `nhiemVuId`, `loai`, `boPhanGiaoId`, `boPhanNhanId`, `boPhanDuyetId`, `trangThai`, `nguoiYeuCauId`, `nguoiDuyetId`, `lyDo`, `thoiGianYeuCau`, `thoiGianXuLy`                                                                                                            | Lưu lịch sử từng lần (từ chối rồi gửi lại)                                            |
| `DauRaNhiemVu`         | `id`, `nhiemVuId`, `tieuDe`, `moTa`, `loaiDauRa`                                                                                                                                                                                                                              |                                                                                       |
| `MinhChung`            | `id`, `dauRaId`, `tepTinId`, `trangThai`, `ghiChuDuyet`, `nguoiNopId`, `nopLuc`, `nguoiDuyetId`, `duyetLuc`                                                                                                                                                                   | Không xóa khi đã `DA_CHAP_NHAN`                                                       |

### 6.5 Nhóm D - Quy trình trạng thái (3 bảng)

| Bảng           | Cột chính                                                                    | Ghi chú                                                                                                                       |
| -------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `QuyTrinh`     | `id`, `ten`, `moTa`, `boPhanId` (duy nhất)                                   | Mỗi bộ phận một quy trình, tự cấu hình. `boPhanId` null = bản mẫu của ADMIN để sao chép khi tạo bộ phận mới (đề xuất, chờ D2) |
| `BuocQuyTrinh` | `id`, `quyTrinhId`, `ten`, `nhan`, `laBuocDau`, `laBuocCuoi`, `mau`, `thuTu` | Không xóa bước đang có nhiệm vụ dùng                                                                                          |
| `ChuyenBuoc`   | `id`, `quyTrinhId` (bắt buộc), `tuBuocId`, `denBuocId`, `nhan`               | Duy nhất `(quyTrinhId, tuBuocId, denBuocId)`                                                                                  |

### 6.6 Nhóm E - OKR theo bộ phận (3 bảng)

| Bảng                 | Cột chính                                                                                        | Ghi chú |
| -------------------- | ------------------------------------------------------------------------------------------------ | ------- |
| `MucTieu`            | `id`, `tieuDe`, `moTa`, `ngayBatDau`, `ngayKetThuc`, `boPhanId`, `deletedAt`                     |         |
| `KetQuaChinh`        | `id`, `mucTieuId`, `tieuDe`, `moTa`, `giaTriBatDau`, `giaTriHienTai`, `giaTriMucTieu`, `donViDo` |         |
| `NhiemVuKetQuaChinh` | khóa `(nhiemVuId, ketQuaChinhId)`                                                                |         |

### 6.7 Nhóm F - KPI động (4 bảng)

| Bảng          | Cột chính                                                                                                                                                                  | Ghi chú                                                                                                                                                                                   |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ChiSo`       | `id`, `boPhanId`, `khoa`, `ten`, `moTa`, `donViDo`, `nhom`                                                                                                                 | Duy nhất `(boPhanId, khoa)`. `nhom`: `MUC_TIEU` nhập khi tạo nhiệm vụ (ví dụ `muc_tieu`), `KET_QUA` nhập khi hoàn thành (ví dụ `thuc_te`). Không xóa khi đang dùng                        |
| `CongThuc`    | `id`, `boPhanId`, `ten`, `bieuThuc`, `bieuThucToiDa`, `moTa`, `phienBan`, `capApDung`                                                                                      | `bieuThucToiDa` là đề xuất (xem mục 9, câu mở số 1)                                                                                                                                       |
| `GiaTriChiSo` | `id`, `nhiemVuId`, `nguoiDungId`, `chiSoId`, `giaTri`                                                                                                                      | Duy nhất `(nhiemVuId, nguoiDungId, chiSoId)`. Khóa ngoại ghép `(nhiemVuId, nguoiDungId)` tới `NhiemVuNguoiThucHien`. Mục tiêu nhập một lần cho nhiệm vụ rồi chép cho từng người (đề xuất) |
| `KpiChot`     | `id`, `nhiemVuId`, `nguoiDungId`, `diemDat`, `diemToiDa`, `bieuThuc` (bản chụp), `bieuThucToiDa` (bản chụp, đề xuất), `phienBan`, `giaTriChiSo` (Json bản chụp), `tinhLuc` | Duy nhất `(nhiemVuId, nguoiDungId)`. Khóa ngoại ghép tới `NhiemVuNguoiThucHien`, `onDelete: Restrict`: không gỡ người đã có KPI chốt                                                      |

### 6.8 Nhóm G - Đánh giá (8 bảng)

| Bảng              | Cột chính                                                                                                                                                                         | Ghi chú                                                                                            |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `KyDanhGia`       | `id`, `ten`, `ngayBatDau`, `ngayKetThuc`, `tyTrongKpiMacDinh`, `tyTrongTieuChiMacDinh`                                                                                            | Kỳ dùng chung toàn trường. Nháp 0,6 và 0,4, sửa được (mẫu 1D tham khảo dùng 70 và 30)              |
| `CauHinhKyBoPhan` | khóa `(kyId, boPhanId)`, `tyTrongKpi`, `tyTrongTieuChi`, `congThucKyId`                                                                                                           | Tổng hai tỷ trọng bằng 1. `congThucKyId` là công thức tổng hợp KPI kỳ                              |
| `TieuChiDanhGia`  | `id`, `kyId`, `boPhanId`, `tieuChiChaId`, `ten`, `moTa`, `kieuCham`, `diemToiDa`, `thuTu`                                                                                         | Phân cấp (nhóm tiêu chí và tiêu chí)                                                               |
| `QuyTacXepLoai`   | `id`, `boPhanId`, `grade`, `nhan`, `diemTu`, `diemDen`, `moTa`                                                                                                                    | Ví dụ 4 mức: hoàn thành xuất sắc, tốt, hoàn thành, không hoàn thành. Ngưỡng điểm do ADMIN cấu hình |
| `PhieuDanhGia`    | `id`, `kyId`, `nguoiDungId`, `boPhanId`, `trangThai`, `diemKpi`, `diemTieuChi`, `diemTong`, `xepLoai`, `tuNhanXet`, `nguoiXacNhanId`, `xacNhanLuc`, `nhanXetXacNhan`, `deletedAt` | Duy nhất `(kyId, nguoiDungId, boPhanId)`: người kiêm nhiệm 2 bộ phận có 2 phiếu                    |
| `KetQuaTuDanhGia` | khóa `(phieuId, tieuChiId)`, `diemTuCham`, `damBao`, `nhanXet`                                                                                                                    |                                                                                                    |
| `NguoiChamPhieu`  | `id`, `phieuId`, `nguoiChamId`, `loai`, `nhanXet`, `chamLuc`                                                                                                                      | Duy nhất `(phieuId, nguoiChamId, loai)`. Lưu lại người chấm đã được suy ra từ cây                  |
| `DiemChamTieuChi` | khóa `(nguoiChamPhieuId, tieuChiId)`, `diem`, `nhanXet`                                                                                                                           |                                                                                                    |

### 6.9 Nhóm H - Thông báo và import Excel (2 bảng)

| Bảng             | Cột chính                                                                                                                                     | Ghi chú                                              |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `ThongBao`       | `id`, `nguoiNhanId`, `loai`, `tieuDe`, `noiDung`, `duongDan`, `daDoc`, `daGuiEmail`, `taoLuc`                                                 | Thông báo trong ứng dụng; email gửi kèm theo sự kiện |
| `PhienNhapExcel` | `id`, `loai`, `nguoiTaoId`, `tenFile`, `trangThai`, `duLieuXemTruoc` (Json), `loi` (Json), `tomTat` (Json), `taoLuc`, `hetHanLuc`, `duyetLuc` | Giữ dữ liệu giữa bước xem trước và bước duyệt        |

## 7. Quy tắc nghiệp vụ

### 7.1 Tổ chức

- Cây `BoPhan` không có vòng lặp. Ban Giám hiệu là gốc duy nhất.
- Mỗi bộ phận đúng 1 Trưởng còn hiệu lực. Ràng buộc cứng ở DB bằng chỉ mục duy nhất có điều kiện viết tay trong migration (Prisma không biểu diễn được), dựa vào cột `capBac` của `ThanhVienBoPhan` (câu SQL nằm ở đầu file `schema.prisma`).
- Số lượng tối đa theo từng vai trò nằm ở `VaiTro.soLuongToiDa` (Trưởng 1, Phó 1, riêng Phó Hiệu trưởng 2). Kiểm tra ở service, không khóa cứng ở DB.
- Phó bắt buộc: kiểm tra khi **mở kỳ đánh giá** và hiển thị cảnh báo; không chặn lúc tạo bộ phận vì phải có bộ phận trước rồi mới thêm người.
- Vai trò gán cho thành viên phải có `loaiBoPhan` khớp loại của bộ phận.

### 7.2 Giao việc

- **Nội bộ:** người giao và người nhận cùng bộ phận quản lý.
- **Giao xuống:** bộ phận người giao là tổ tiên của bộ phận nhận.
- **Giao ngang** (không thuộc hai trường hợp trên, ví dụ Phòng Đào tạo giao Khoa CNTT): tạo `PheDuyetNhiemVu`; người duyệt là người có quyền ở **bộ phận tổ tiên chung gần nhất** của hai bên (nhiều trường hợp là Ban Giám hiệu). Chưa duyệt thì người nhận chưa thấy việc.
- **Tự đăng ký:** nhiệm vụ do cá nhân tự đăng ký cần người có quyền ở bộ phận quản lý xác nhận.
- Người được giao có thể thuộc nhiều bộ phận; mỗi dòng giao ghi bộ phận mà người đó làm thay mặt.
- Mỗi người thực hiện có **trạng thái riêng** theo quy trình của bộ phận quản lý nhiệm vụ. Trạng thái tổng của nhiệm vụ: đề xuất "hoàn thành khi mọi người đạt bước cuối và bộ phận quản lý xác nhận" (chờ chốt D1).
- Nhiệm vụ chạy theo quy trình của **bộ phận quản lý**.
- Nhập giá trị chỉ số (mục tiêu, kết quả): do người có quyền ở bộ phận quản lý nhiệm vụ (người giao hoặc trưởng bộ phận, phân quyền bằng permission).

### 7.3 Đề tài/đề án

- Một bảng cho cả hai loại, có thể liên bộ phận. Có chủ trì, bộ phận phối hợp, thành viên và đúng 1 chủ nhiệm.
- Cần ít nhất 1 văn bản căn cứ trước khi kích hoạt (cờ cấu hình).
- Nhiệm vụ có thể thuộc đề tài hoặc đứng riêng (`deTaiId` null).

### 7.4 KPI động

- Cách tính KPI **không cố định**: mỗi nhiệm vụ chọn một công thức và các chỉ số riêng. Ví dụ:
  - Lập thời khóa biểu cho một lớp: KPI là hoàn thành hay chưa (`diem_chuan * hoan_thanh`, hoàn thành là 0 hoặc 1).
  - Từ thiện đạt chỉ tiêu: KPI là đạt bao nhiêu so với mục tiêu (`diem_chuan * min(thuc_te / muc_tieu, 1)`).
- Công thức dùng engine mathjs có danh sách hàm cho phép; cần kiểm tra có `min`, `max`, điều kiện (S7).
- Mỗi công thức phải quy về thang chung (điểm đạt và điểm tối đa) để cộng được nhiều loại nhiệm vụ.
- **Hai tầng công thức:** (1) công thức cấp nhiệm vụ cho từng người, (2) công thức tổng hợp cấp kỳ. Mặc định tổng hợp là tổng điểm đạt chia tổng điểm tối đa nhân tỷ trọng KPI; có thể cấu hình qua `CongThuc` cấp `KY`.
- Chỉ số tiến độ, chất lượng, điểm chuẩn, hệ số độ khó **đều động**, do bộ phận định nghĩa. Giá trị do người có quyền nhập tay. Việc tự tính tiến độ từ ngày hạn là tính năng thêm, chưa có kế hoạch.
- Với công thức cấp nhiệm vụ, biến trong biểu thức phải tham chiếu tới chỉ số KPI đã khai báo của cùng bộ phận. Khi tạo/sửa công thức, người dùng chọn chỉ số theo tên; hệ thống lưu khóa nội bộ để tính toán, không hiển thị khóa trong giao diện. Danh sách chỉ số cần nhập cho nhiệm vụ được suy ra từ các chỉ số được tham chiếu trong công thức.
- Giao diện tạo công thức cấp nhiệm vụ ưu tiên hai mẫu có hướng dẫn: (1) tỷ lệ kết quả/mục tiêu, giới hạn từ 0 đến 100%; (2) đạt/chưa đạt với chỉ số kết quả 0 hoặc 1. Người dùng chọn chỉ số theo tên và nhập điểm tối đa; hệ thống tự sinh biểu thức điểm đạt và biểu thức điểm tối đa. Chế độ tự ghép biểu thức dành cho trường hợp đặc biệt.
- Ví dụ mẫu tỷ lệ: mục tiêu 10, kết quả 5, điểm tối đa 10 thì điểm đạt là 5; kết quả vượt 10 vẫn chỉ được 10 điểm. Mục tiêu bằng hoặc nhỏ hơn 0 thì điểm đạt là 0.
- Khóa nội bộ của chỉ số được sinh từ tên khi tạo và không cho sửa/xóa nếu đang được công thức tham chiếu. Đổi tên chỉ số không làm thay đổi tham chiếu trong công thức.
- Công thức cấp kỳ là công thức tổng hợp KPI kỳ; phạm vi biến của nó tách biệt với chỉ số cấp nhiệm vụ.
- Mỗi lần chốt lưu bản chụp công thức, phiên bản và các giá trị chỉ số (`KpiChot`).

### 7.5 Đánh giá

- Kỳ chung toàn trường; tỷ trọng, tiêu chí, công thức tổng hợp và thang xếp loại cấu hình theo **bộ phận** trong từng kỳ.
- Tiêu chí phân cấp, kiểu chấm nhị phân (đảm bảo hoặc không, đạt tối đa hoặc 0) hoặc theo điểm.
- Mỗi người **tự đánh giá trước**, nộp, sau khi nộp bị khóa. Sau đó người có thẩm quyền chấm lại nếu cần.
- Mỗi người có một phiếu cho **mỗi bộ phận** họ thuộc.
- **Chuỗi người chấm** (suy ra từ cây và cấp bậc, lưu vào `NguoiChamPhieu`):

| Người được đánh giá      | Người chấm             | Xác nhận cuối          |
| ------------------------ | ---------------------- | ---------------------- |
| Thành viên               | Phó của bộ phận đó     | Trưởng bộ phận đó      |
| Phó                      | Trưởng bộ phận đó      | Trưởng bộ phận đó      |
| Trưởng (không phải gốc)  | Trưởng của bộ phận cha | Trưởng của bộ phận cha |
| Trưởng gốc (Hiệu trưởng) | Không có               | Không có               |

Khi người chấm cũng là người xác nhận, giữ hai trạng thái riêng nhưng cho cùng một người làm liền hai bước. Phiếu của Hiệu trưởng: nộp xong là `HOAN_TAT`, sau đó xuất phiếu ra để nộp ngoài đời.

- Luồng trạng thái phiếu: `NHAP`, `DA_NOP`, `DANG_CHAM`, `CHO_XAC_NHAN`, `HOAN_TAT`.
- Chấm theo **từng tiêu chí** cộng nhận xét chung; KPI do hệ thống tự tính, người chấm không chấm lại; xếp loại do hệ thống tính theo thang của bộ phận. Nếu muốn đổi sang chỉ chấm tổng điểm, vẫn làm được mà không phải đổi bảng.
- "Đảng ủy hoặc tập thể lãnh đạo xác nhận" chỉ là **chỗ ký trên mẫu xuất ra**, không có trong hệ thống.

### 7.6 Excel

- Template có cột theo cấu trúc dữ liệu, dùng khóa dễ đọc (mã bộ phận, email, mã nhiệm vụ) thay vì ID.
- Quy trình: tải mẫu, điền, tải lên, **xem trước**, **duyệt** thì mới ghi vào hệ thống.
- File có **bất kỳ lỗi nào thì chặn cả file**, hiển thị lỗi theo dòng và cột để người dùng sửa và làm lại.
- Dòng đã tồn tại (theo mã hoặc email) thì **cập nhật**, chưa có thì **tạo mới**.
- Quyền import: Trưởng của bộ phận hoặc người có thẩm quyền khác.
- Các mẫu import: bộ phận (theo loại), người dùng/thành viên/vai trò, nhiệm vụ (cột chỉ số sinh theo công thức chọn), đề tài/đề án (nhiều sheet, phần co giãn).
- Các mẫu xuất: danh sách nhiệm vụ theo bộ lọc, và các mẫu dạng 1A, 1B, 1C, 1D (danh mục nhiệm vụ, bảng tính KPI, phiếu tự đánh giá có chỗ ký) với cột lấy theo cấu hình của bộ phận. Chỉ **nhập** danh mục nhiệm vụ, không nhập điểm đánh giá từ Excel.

### 7.7 Thông báo

- Thông báo trong ứng dụng và email. Sự kiện đề xuất (chờ chốt D4): được giao việc, cần duyệt giao ngang, kết quả duyệt, minh chứng được nhận hoặc trả lại, sắp đến hạn hoặc quá hạn, được thêm vào đề tài, kỳ đánh giá mở, có phiếu cần chấm.
- Cắt theo thứ tự khi trễ: AI, nhắc hạn tự động, email (giữ thông báo trong ứng dụng), import đề tài.

## 8. Code hiện có (tham chiếu kiến trúc)

| Nhóm                                           | Gồm                                                                                                                                                                                                                                 |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Giữ gần như nguyên                             | `formula-engine` (mathjs, danh sách hàm cho phép, có test), kết nối Prisma 7, ValidationPipe và CORS, dọn dẹp theo lịch, vitest, oxlint, Postman CI; frontend: các component shadcn, trang đăng nhập OTP, hai route start và verify |
| Chỉnh vừa (đổi khóa từ workspace sang bộ phận) | metric, formula, classification-rule, objective, key-result, task-output, evidence, task-metric-value, kpi, evaluation-period, workflow                                                                                             |
| Viết lại                                       | workspace thành `BoPhan`, project thành `DeTaiDeAn`, `PermissionService` và guard, auth (bỏ mật khẩu), task, seed                                                                                                                   |
| Làm mới                                        | văn bản và tệp tin, thông báo, import/export Excel, AI, đánh giá                                                                                                                                                                    |

Các tệp nền tảng đã có theo đặc tả: `backend/prisma/schema.prisma` (40 bảng), `backend/prisma/seed.ts` (ADMIN, quyền, vai trò, loại văn bản), `backend/src/permission/constants/quyen-han.constants.ts` (84 quyền, vai trò theo loại bộ phận, bộ quyền khởi đầu theo cấp bậc).

## 9. Việc còn mở (xem thêm sheet "Quyết định" trong file Excel)

Câu hỏi mở về thiết kế:

1. **Điểm tối đa của mỗi nhiệm vụ lấy từ đâu?** Đã chốt dùng `CongThuc.bieuThucToiDa`; với hai mẫu hướng dẫn, đây là số điểm tối đa người quản trị nhập, hệ thống tự sinh biểu thức hằng số tương ứng. Chỉ số riêng cho điểm tối đa không dùng trong luồng cơ bản.
2. D1: trạng thái tổng của nhiệm vụ khi nhiều người làm (đề xuất ở 7.2). Chốt trước S7.
3. D2: bộ phận mới lấy bộ cấu hình mẫu (quy trình, chỉ số, tiêu chí, xếp loại) từ ADMIN rồi tự chỉnh. Chốt trước S7.
4. D3: `thongTinThem` của nhiệm vụ có giữ hai mẫu cũ ACADEMIC và OPERATIONAL không (đề xuất tạm bỏ). Chốt trước S7.
5. D4: danh sách sự kiện gửi thông báo. Chốt trước S9.
6. Các cột lõi của mẫu Excel nhiệm vụ. Chốt trước S10.
7. Ngưỡng điểm 4 mức xếp loại. Trước S13.
8. Cloud lưu file: B2 hay Supabase. Chốt ở S4 sau khi kiểm tra B2 có đòi thẻ.
9. Gửi email cho người dùng thật khi chưa có tên miền riêng. Kiểm tra ở S16.
10. Mẫu khóa luận của khoa, hạn nộp, giáo viên hướng dẫn. Trước S19.
11. Chức vụ bổ sung cho Khoa (nhân viên, giáo vụ), và vai trò của Thư viện, Trường phổ thông.

## 10. Nhật ký thay đổi

| Phiên bản | Ngày       | Thay đổi                                                                                                                                                                                                                       |
| --------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| v1.0      | 31/10/2026 | Bản đầu tiên: 40 bảng, quy tắc nghiệp vụ, danh mục vai trò, các quyết định đã chốt và việc còn mở                                                                                                                              |
| v1.1      | 31/10/2026 | Viết `schema.prisma`, `seed.ts`, `quyen-han.constants.ts`. Thêm `ThanhVienBoPhan.capBac` (để chỉ mục 1 Trưởng mỗi bộ phận hoạt động được), thêm `KpiChot.bieuThucToiDa`, ghi rõ khóa ngoại ghép của `GiaTriChiSo` và `KpiChot` |
| v1.2      | 20/12/2026 | Đổi tên hệ thống thành "Hệ thống Quản trị công việc Trường Đại Học An Giang", đối chiếu khớp `schema.prisma` (bổ sung `VanBan.anLuc`), xuất bộ ERD v1 và mô tả nhóm bảng tại `docs/erd/`                                       |
