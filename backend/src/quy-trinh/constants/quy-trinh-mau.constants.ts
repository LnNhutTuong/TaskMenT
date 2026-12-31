
/**
 * Thông tin quy trình mẫu mặc định
 */
export const QUY_TRINH_MAU_MAC_DINH = {
  ten: 'Quy trình xử lý công việc',
  moTa: 'Quy trình theo dõi và xử lý công việc từ khi bắt đầu đến khi hoàn thành.',
} as const;

/**
 * Các bước trạng thái mẫu
 */
export const CAC_BUOC_MAU = [
  {
    ma: 'CHUA_LAM',
    ten: 'Chưa làm',
    laBuocDau: true,
    thuTu: 1,
    mau: '#64748b',
  },
  {
    ma: 'DANG_LAM',
    ten: 'Đang làm',
    laBuocDau: false,
    thuTu: 2,
    mau: '#3b82f6',
  },
  {
    ma: 'HOAN_THANH',
    ten: 'Hoàn thành',
    laBuocDau: false,
    laBuocCuoi: true,
    thuTu: 3,
    mau: '#22c55e',
  },
] as const;

/**
 * Các chuyển bước trạng thái mẫu
 */
export const CAC_CHUYEN_BUOC_MAU = [
  {
    tu: 'CHUA_LAM',
    den: 'DANG_LAM',
    nhan: 'Bắt đầu',
  },
  {
    tu: 'DANG_LAM',
    den: 'HOAN_THANH',
    nhan: 'Hoàn thành',
  },
  {
    tu: 'DANG_LAM',
    den: 'CHUA_LAM',
    nhan: 'Hoàn tác',
  },
  {
    tu: 'HOAN_THANH',
    den: 'DANG_LAM',
    nhan: 'Mở lại',
  },
] as const;
