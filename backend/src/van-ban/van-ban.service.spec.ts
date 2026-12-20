import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { VanBanService } from './van-ban.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { StorageService } from '../storage/storage.service.js';
import { PermissionService } from '../permission/permission.service.js';
import { TrangThaiVanBan } from '../generated/prisma/enums.js';

const SO_NGAY_AN = 30;

type FakeVanBan = {
  id: string;
  boPhanQuanLyId: string | null;
  trangThai: TrangThaiVanBan;
  anLuc: Date | null;
  trichYeu?: string;
  nhiemVu?: unknown[];
  deTai?: unknown[];
};

function createFakeVanBanPrisma(initialRows: FakeVanBan[] = []) {
  let rows = [...initialRows];

  const matchesWhere = (row: FakeVanBan, where: any): boolean => {
    if (!where) return true;
    if (where.id !== undefined && row.id !== where.id) return false;
    if (where.trangThai !== undefined && row.trangThai !== where.trangThai) return false;
    if (where.anLuc?.lt) {
      if (!row.anLuc || !(row.anLuc < where.anLuc.lt)) return false;
    }
    if (where.nhiemVu?.none && (row.nhiemVu?.length ?? 0) > 0) return false;
    if (where.deTai?.none && (row.deTai?.length ?? 0) > 0) return false;
    return true;
  };

  return {
    getRows: () => rows,
    vanBan: {
      findUnique: vi.fn(async ({ where }: any) => rows.find((r) => r.id === where.id) ?? null),
      update: vi.fn(async ({ where, data }: any) => {
        const idx = rows.findIndex((r) => r.id === where.id);
        if (idx === -1) return null;
        const current = rows[idx];
        const updated: FakeVanBan = {
          ...current,
          ...Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined)),
        };
        rows[idx] = updated;
        return updated;
      }),
      findMany: vi.fn(async ({ where }: any) => rows.filter((r) => matchesWhere(r, where))),
      deleteMany: vi.fn(async ({ where }: any) => {
        const before = rows.length;
        rows = rows.filter((r) => !matchesWhere(r, where));
        return { count: before - rows.length };
      }),
    },
  };
}

describe('VanBanService', () => {
  let service: VanBanService;
  let prismaMock: ReturnType<typeof createFakeVanBanPrisma>;
  let permissionMock: {
    laAdmin: ReturnType<typeof vi.fn>;
    coQuyenTrongBoPhan: ReturnType<typeof vi.fn>;
    kiemTraQuyenTrongBoPhan: ReturnType<typeof vi.fn>;
  };

  const buildModule = async (initialRows: FakeVanBan[] = []) => {
    prismaMock = createFakeVanBanPrisma(initialRows);
    permissionMock = {
      laAdmin: vi.fn().mockResolvedValue(false),
      coQuyenTrongBoPhan: vi.fn().mockResolvedValue(true),
      kiemTraQuyenTrongBoPhan: vi.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VanBanService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: StorageService, useValue: {} },
        { provide: PermissionService, useValue: permissionMock },
        { provide: ConfigService, useValue: { getOrThrow: () => SO_NGAY_AN } },
      ],
    }).compile();

    service = module.get<VanBanService>(VanBanService);
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    await buildModule();
  });

  describe('update và ghi anLuc', () => {
    it('đổi sang DA_AN thì ghi anLuc là Date', async () => {
      await buildModule([
        {
          id: 'vb-1',
          boPhanQuanLyId: 'bp-1',
          trangThai: TrangThaiVanBan.CON_HIEU_LUC,
          anLuc: null,
        },
      ]);

      const res = await service.update('vb-1', { trangThai: TrangThaiVanBan.DA_AN }, 'user-1');

      expect(prismaMock.vanBan.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'vb-1' },
          data: expect.objectContaining({
            trangThai: TrangThaiVanBan.DA_AN,
            anLuc: expect.any(Date),
          }),
        }),
      );
      expect(res.anLuc).toBeInstanceOf(Date);
    });

    it('bỏ ẩn (từ DA_AN sang CON_HIEU_LUC) thì anLuc về null', async () => {
      await buildModule([
        {
          id: 'vb-1',
          boPhanQuanLyId: 'bp-1',
          trangThai: TrangThaiVanBan.DA_AN,
          anLuc: new Date('2026-01-01T00:00:00.000Z'),
        },
      ]);

      const res = await service.update(
        'vb-1',
        { trangThai: TrangThaiVanBan.CON_HIEU_LUC },
        'user-1',
      );

      expect(prismaMock.vanBan.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            trangThai: TrangThaiVanBan.CON_HIEU_LUC,
            anLuc: null,
          }),
        }),
      );
      expect(res.anLuc).toBeNull();
    });

    it('sửa trichYeu khi đang ẩn thì anLuc giữ nguyên (không bị reset về null)', async () => {
      const mocAnCu = new Date('2026-01-01T00:00:00.000Z');
      await buildModule([
        {
          id: 'vb-1',
          boPhanQuanLyId: 'bp-1',
          trangThai: TrangThaiVanBan.DA_AN,
          anLuc: mocAnCu,
          trichYeu: 'Cũ',
        },
      ]);

      const res = await service.update('vb-1', { trichYeu: 'Mới' }, 'user-1');

      expect(prismaMock.vanBan.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            trichYeu: 'Mới',
            anLuc: undefined,
          }),
        }),
      );
      expect(res.anLuc).toEqual(mocAnCu);
      expect(res.trichYeu).toBe('Mới');
    });

    it('PATCH DA_AN lần hai thì không reset mốc anLuc', async () => {
      const mocAnCu = new Date('2026-01-01T00:00:00.000Z');
      await buildModule([
        {
          id: 'vb-1',
          boPhanQuanLyId: 'bp-1',
          trangThai: TrangThaiVanBan.DA_AN,
          anLuc: mocAnCu,
        },
      ]);

      const res = await service.update('vb-1', { trangThai: TrangThaiVanBan.DA_AN }, 'user-1');

      expect(prismaMock.vanBan.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            trangThai: TrangThaiVanBan.DA_AN,
            anLuc: undefined,
          }),
        }),
      );
      expect(res.anLuc).toEqual(mocAnCu);
    });
  });

  describe('donVanBanAn', () => {
    it('xóa văn bản DA_AN quá hạn không liên kết, giữ lại văn bản chưa quá hạn và văn bản có liên kết', async () => {
      const now = Date.now();
      const quaHan = new Date(now - (SO_NGAY_AN + 2) * 24 * 60 * 60 * 1000);
      const chuaQuaHan = new Date(now - 5 * 24 * 60 * 60 * 1000);

      await buildModule([
        {
          id: 'vb-xoa',
          boPhanQuanLyId: 'bp-1',
          trangThai: TrangThaiVanBan.DA_AN,
          anLuc: quaHan,
          nhiemVu: [],
          deTai: [],
        },
        {
          id: 'vb-chua-qua-han',
          boPhanQuanLyId: 'bp-1',
          trangThai: TrangThaiVanBan.DA_AN,
          anLuc: chuaQuaHan,
          nhiemVu: [],
          deTai: [],
        },
        {
          id: 'vb-co-nhiem-vu',
          boPhanQuanLyId: 'bp-1',
          trangThai: TrangThaiVanBan.DA_AN,
          anLuc: quaHan,
          nhiemVu: [{ id: 'nv-1' }],
          deTai: [],
        },
        {
          id: 'vb-co-de-tai',
          boPhanQuanLyId: 'bp-1',
          trangThai: TrangThaiVanBan.DA_AN,
          anLuc: quaHan,
          nhiemVu: [],
          deTai: [{ id: 'dt-1' }],
        },
      ]);

      const res = await service.donVanBanAn();

      expect(res).toEqual({ don: 1 });
      expect(prismaMock.getRows().map((r) => r.id)).toEqual([
        'vb-chua-qua-han',
        'vb-co-nhiem-vu',
        'vb-co-de-tai',
      ]);
    });
  });

  describe('coQuyenCapNhat khi boPhanQuanLyId là null', () => {
    it('chặn user không phải ADMIN (ném ForbiddenException)', async () => {
      await buildModule([
        {
          id: 'vb-chung',
          boPhanQuanLyId: null,
          trangThai: TrangThaiVanBan.CON_HIEU_LUC,
          anLuc: null,
        },
      ]);
      permissionMock.laAdmin.mockResolvedValue(false);

      await expect(
        service.update('vb-chung', { trichYeu: 'Sửa' }, 'user-thuong'),
      ).rejects.toThrow(ForbiddenException);

      expect(permissionMock.laAdmin).toHaveBeenCalledWith('user-thuong');
      expect(permissionMock.coQuyenTrongBoPhan).not.toHaveBeenCalled();
      expect(prismaMock.vanBan.update).not.toHaveBeenCalled();
    });

    it('cho phép ADMIN cập nhật', async () => {
      await buildModule([
        {
          id: 'vb-chung',
          boPhanQuanLyId: null,
          trangThai: TrangThaiVanBan.CON_HIEU_LUC,
          anLuc: null,
          trichYeu: 'Cũ',
        },
      ]);
      permissionMock.laAdmin.mockResolvedValue(true);

      const res = await service.update('vb-chung', { trichYeu: 'Mới' }, 'admin-1');

      expect(permissionMock.laAdmin).toHaveBeenCalledWith('admin-1');
      expect(permissionMock.coQuyenTrongBoPhan).not.toHaveBeenCalled();
      expect(res.trichYeu).toBe('Mới');
    });
  });
});
