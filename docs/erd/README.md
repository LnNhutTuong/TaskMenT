# Sơ đồ ERD v1 & Mô tả các nhóm bảng — Hệ thống Quản trị công việc Trường Đại Học An Giang

Tài liệu này tổng hợp sơ đồ Thực thể – Kết hợp (ERD v1) được xuất trực tiếp từ [schema.prisma](../../backend/prisma/schema.prisma) (**40 bảng**, **19 enum**).

## Quy ước định dạng ảnh
- `svg/`: Định dạng vector (`.svg`), phóng to không vỡ nét — khuyến nghị dùng cho **LaTeX** hoặc **Word** (phiên bản mới).
- `png/`: Ảnh raster độ phân giải cao (tỷ lệ 2x, nền trắng) — dùng trực tiếp cho **Word / Google Docs / PowerPoint**.
- `mmd/`: Mã nguồn Mermaid (`.mmd`) để chỉnh sửa nhanh khi cập nhật schema.

## Danh sách sơ đồ ERD

| STT | Nhóm | Số bảng | Sơ đồ PNG | Sơ đồ SVG | Mã nguồn |
|---|---|---|---|---|---|
| 0 | Tổng quan toàn hệ thống | 40 | [00-tong-quan-he-thong.png](./png/00-tong-quan-he-thong.png) | [00-tong-quan-he-thong.svg](./svg/00-tong-quan-he-thong.svg) | [00-tong-quan-he-thong.mmd](./mmd/00-tong-quan-he-thong.mmd) |
| 1 | Nhóm A: Tổ chức và phân quyền | 7 | [01-nhom-a-to-chuc-phan-quyen.png](./png/01-nhom-a-to-chuc-phan-quyen.png) | [01-nhom-a-to-chuc-phan-quyen.svg](./svg/01-nhom-a-to-chuc-phan-quyen.svg) | [01-nhom-a-to-chuc-phan-quyen.mmd](./mmd/01-nhom-a-to-chuc-phan-quyen.mmd) |
| 2 | Nhóm B: Tệp và văn bản | 5 | [02-nhom-b-tep-van-ban.png](./png/02-nhom-b-tep-van-ban.png) | [02-nhom-b-tep-van-ban.svg](./svg/02-nhom-b-tep-van-ban.svg) | [02-nhom-b-tep-van-ban.mmd](./mmd/02-nhom-b-tep-van-ban.mmd) |
| 3 | Nhóm C: Đề tài/đề án và nhiệm vụ | 8 | [03-nhom-c-de-tai-nhiem-vu.png](./png/03-nhom-c-de-tai-nhiem-vu.png) | [03-nhom-c-de-tai-nhiem-vu.svg](./svg/03-nhom-c-de-tai-nhiem-vu.svg) | [03-nhom-c-de-tai-nhiem-vu.mmd](./mmd/03-nhom-c-de-tai-nhiem-vu.mmd) |
| 4 | Nhóm D: Quy trình trạng thái | 3 | [04-nhom-d-quy-trinh-trang-thai.png](./png/04-nhom-d-quy-trinh-trang-thai.png) | [04-nhom-d-quy-trinh-trang-thai.svg](./svg/04-nhom-d-quy-trinh-trang-thai.svg) | [04-nhom-d-quy-trinh-trang-thai.mmd](./mmd/04-nhom-d-quy-trinh-trang-thai.mmd) |
| 5 | Nhóm E: OKR theo bộ phận | 3 | [05-nhom-e-okr-bo-phan.png](./png/05-nhom-e-okr-bo-phan.png) | [05-nhom-e-okr-bo-phan.svg](./svg/05-nhom-e-okr-bo-phan.svg) | [05-nhom-e-okr-bo-phan.mmd](./mmd/05-nhom-e-okr-bo-phan.mmd) |
| 6 | Nhóm F: KPI động | 4 | [06-nhom-f-kpi-dong.png](./png/06-nhom-f-kpi-dong.png) | [06-nhom-f-kpi-dong.svg](./svg/06-nhom-f-kpi-dong.svg) | [06-nhom-f-kpi-dong.mmd](./mmd/06-nhom-f-kpi-dong.mmd) |
| 7 | Nhóm G: Đánh giá | 8 | [07-nhom-g-danh-gia.png](./png/07-nhom-g-danh-gia.png) | [07-nhom-g-danh-gia.svg](./svg/07-nhom-g-danh-gia.svg) | [07-nhom-g-danh-gia.mmd](./mmd/07-nhom-g-danh-gia.mmd) |
| 8 | Nhóm H: Thông báo và import Excel | 2 | [08-nhom-h-thong-bao-import-excel.png](./png/08-nhom-h-thong-bao-import-excel.png) | [08-nhom-h-thong-bao-import-excel.svg](./svg/08-nhom-h-thong-bao-import-excel.svg) | [08-nhom-h-thong-bao-import-excel.mmd](./mmd/08-nhom-h-thong-bao-import-excel.mmd) |

## Mô tả tóm tắt các nhóm bảng

1. **Nhóm A — Tổ chức và phân quyền (7 bảng):** Quản lý tài khoản người dùng không mật khẩu (`NguoiDung`), cây cơ cấu tổ chức từ Ban Giám hiệu trở xuống (`BoPhan`), thành viên kiêm nhiệm nhiều bộ phận (`ThanhVienBoPhan`), hệ thống vai trò theo phạm vi/loại bộ phận (`VaiTro`) và phân quyền RBAC (`QuyenHan`, `VaiTroQuyenHan`, `NguoiDungVaiTro`).
2. **Nhóm B — Tệp và văn bản (5 bảng):** Quản lý khóa lưu trữ tệp tin đám mây (`TepTin`), danh mục loại văn bản (`LoaiVanBan`), văn bản hành chính (`VanBan`) và liên kết văn bản căn cứ tới nhiệm vụ (`VanBanNhiemVu`) hoặc đề tài/đề án (`VanBanDeTai`).
3. **Nhóm C — Đề tài/đề án và nhiệm vụ (8 bảng):** Quản lý đề tài/đề án (`DeTaiDeAn`), bộ phận phối hợp (`DeTaiBoPhan`), thành viên đề tài (`ThanhVienDeTai`), nhiệm vụ phân cấp (`NhiemVu`), phân công người thực hiện theo từng bộ phận (`NhiemVuNguoiThucHien`), luồng phê duyệt giao ngang/tự đăng ký (`PheDuyetNhiemVu`), đầu ra (`DauRaNhiemVu`) và minh chứng (`MinhChung`).
4. **Nhóm D — Quy trình trạng thái (3 bảng):** Cho phép mỗi bộ phận cấu hình quy trình xử lý công việc riêng (`QuyTrinh`), các bước trạng thái (`BuocQuyTrinh`) và quy tắc chuyển bước (`ChuyenBuoc`).
5. **Nhóm E — OKR theo bộ phận (3 bảng):** Quản lý mục tiêu theo bộ phận (`MucTieu`), kết quả chính (`KetQuaChinh`) và liên kết đóng góp từ nhiệm vụ (`NhiemVuKetQuaChinh`).
6. **Nhóm F — KPI động (4 bảng):** Cho phép từng bộ phận định nghĩa chỉ số (`ChiSo`), công thức tính cấp nhiệm vụ và cấp kỳ (`CongThuc`), lưu giá trị chỉ số theo người thực hiện (`GiaTriChiSo`) và bản chụp kết quả chốt KPI (`KpiChot`).
7. **Nhóm G — Đánh giá (8 bảng):** Quản lý kỳ đánh giá toàn trường (`KyDanhGia`), cấu hình tỷ trọng và công thức theo bộ phận (`CauHinhKyBoPhan`), tiêu chí phân cấp (`TieuChiDanhGia`), thang xếp loại (`QuyTacXepLoai`), phiếu đánh giá (`PhieuDanhGia`), kết quả tự đánh giá (`KetQuaTuDanhGia`), chuỗi người chấm/xác nhận (`NguoiChamPhieu`) và điểm chấm chi tiết (`DiemChamTieuChi`).
8. **Nhóm H — Thông báo và import Excel (2 bảng):** Lưu thông báo trong ứng dụng và trạng thái gửi email (`ThongBao`), cùng phiên nhập Excel có bước xem trước và kiểm lỗi trước khi duyệt (`PhienNhapExcel`).

Xem chi tiết toàn bộ cột, ràng buộc và quy tắc nghiệp vụ tại [dac-ta-he-thong.md](../dac-ta-he-thong.md).
