import { describe, it, expect, vi } from 'vitest';
import { sinhMaNhiemVu } from './sinh-ma-nhiem-vu.js';

describe('sinhMaNhiemVu', () => {
  const taoMockPrisma = (danhSachMa: string[]) => ({
    nhiemVu: {
      findMany: vi
        .fn()
        .mockResolvedValue(danhSachMa.map((ma) => ({ ma }))),
    },
  });

  it('trả về NV-{nam}-001 khi chưa có mã nào', async () => {
    const prisma = taoMockPrisma([]);

    const ma = await sinhMaNhiemVu(prisma as never, 2026);

    expect(ma).toBe('NV-2026-001');
  });

  it('trả về 006 khi đã có 001 và 005', async () => {
    const prisma = taoMockPrisma(['NV-2026-001', 'NV-2026-005']);

    const ma = await sinhMaNhiemVu(prisma as never, 2026);

    expect(ma).toBe('NV-2026-006');
  });

  it('bỏ qua các mã có đuôi không phải số', async () => {
    const prisma = taoMockPrisma([
      'NV-2026-abc',
      'NV-2026-002',
      'NV-2026-12a',
    ]);

    const ma = await sinhMaNhiemVu(prisma as never, 2026);

    expect(ma).toBe('NV-2026-003');
  });

  it('trả về 1000 khi mã lớn nhất hiện tại là 999', async () => {
    const prisma = taoMockPrisma(['NV-2026-999']);

    const ma = await sinhMaNhiemVu(prisma as never, 2026);

    expect(ma).toBe('NV-2026-1000');
  });
});
