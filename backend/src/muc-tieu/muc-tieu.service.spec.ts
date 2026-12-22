import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { MucTieuService } from './muc-tieu.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PermissionService } from '../permission/permission.service.js';
import { QUYEN } from '../permission/constants/quyen-han.constants.js';

type FakeMucTieu = {
  id: string;
  boPhanId: string;
  tieuDe: string;
  moTa?: string | null;
  ngayBatDau: Date;
  ngayKetThuc: Date;
  deletedAt: Date | null;
  boPhan?: {
    id: string;
    ten: string;
    ma: string;
    ngungHoatDong?: boolean;
  };
  ketQuaChinh?: unknown[];
  _count?: {
    ketQuaChinh: number;
  };
};

type FakeNhiemVuKetQuaChinh = {
  id: string;
  mucTieuId: string;
};

function createFakeMucTieuPrisma(
  initialMucTieu: FakeMucTieu[] = [],
  initialLienKet: FakeNhiemVuKetQuaChinh[] = [],
) {
  const rows = [...initialMucTieu];
  const lienKetRows = [...initialLienKet];

  const matchesWhere = (row: FakeMucTieu, where: Record<string, unknown> = {}): boolean => {
    if (where.id !== undefined && row.id !== where.id) return false;
    if (where.deletedAt === null && row.deletedAt !== null) return false;

    const boPhanFilter = where.boPhan as { ngungHoatDong?: boolean } | undefined;
    if (boPhanFilter?.ngungHoatDong !== undefined) {
      if ((row.boPhan?.ngungHoatDong ?? false) !== boPhanFilter.ngungHoatDong) return false;
    }

    const boPhanIdFilter = where.boPhanId as string | { in?: string[] } | undefined;
    if (typeof boPhanIdFilter === 'string' && row.boPhanId !== boPhanIdFilter) return false;
    if (boPhanIdFilter && typeof boPhanIdFilter === 'object' && boPhanIdFilter.in) {
      if (!boPhanIdFilter.in.includes(row.boPhanId)) return false;
    }

    return true;
  };

  return {
    getRows: () => rows,
    boPhan: {
      findUnique: vi.fn(
        async ({ where }: { where: { id: string; ngungHoatDong?: boolean } }) => {
          return {
            id: where.id,
            ngungHoatDong: where.ngungHoatDong ?? false,
          };
        },
      ),
    },
    mucTieu: {
      findFirst: vi.fn(async ({ where }: { where: Record<string, unknown> }) => {
        return rows.find((r) => matchesWhere(r, where)) ?? null;
      }),
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
        return rows.find((r) => r.id === where.id) ?? null;
      }),
      findMany: vi.fn(async ({ where }: { where?: Record<string, unknown> }) => {
        return rows.filter((r) => matchesWhere(r, where));
      }),
      count: vi.fn(async ({ where }: { where?: Record<string, unknown> }) => {
        return rows.filter((r) => matchesWhere(r, where)).length;
      }),
      create: vi.fn(async ({ data }: { data: Omit<FakeMucTieu, 'id' | 'deletedAt'> }) => {
        const created: FakeMucTieu = {
          id: `mt-${rows.length + 1}`,
          deletedAt: null,
          ...data,
        };
        rows.push(created);
        return created;
      }),
      update: vi.fn(
        async ({ where, data }: { where: { id: string }; data: Partial<FakeMucTieu> }) => {
          const idx = rows.findIndex((r) => r.id === where.id);
          if (idx === -1) return null;
          const cleaned = Object.fromEntries(
            Object.entries(data).filter(([, v]) => v !== undefined),
          );
          const updated: FakeMucTieu = {
            ...rows[idx],
            ...cleaned,
          };
          rows[idx] = updated;
          return updated;
        },
      ),
    },
    nhiemVuKetQuaChinh: {
      findFirst: vi.fn(
        async ({ where }: { where: { ketQuaChinh?: { mucTieuId?: string } } }) => {
          const mucTieuId = where?.ketQuaChinh?.mucTieuId;
          return lienKetRows.find((r) => r.mucTieuId === mucTieuId) ?? null;
        },
      ),
    },
  };
}

describe('MucTieuService', () => {
  let service: MucTieuService;
  let prismaMock: ReturnType<typeof createFakeMucTieuPrisma>;
  let permissionMock: {
    laAdmin: ReturnType<typeof vi.fn>;
    layBoPhanCoQuyen: ReturnType<typeof vi.fn>;
    kiemTraQuyenTrongBoPhan: ReturnType<typeof vi.fn>;
  };

  const buildModule = async (
    initialMucTieu: FakeMucTieu[] = [],
    initialLienKet: FakeNhiemVuKetQuaChinh[] = [],
  ) => {
    prismaMock = createFakeMucTieuPrisma(initialMucTieu, initialLienKet);
    permissionMock = {
      laAdmin: vi.fn().mockResolvedValue(false),
      layBoPhanCoQuyen: vi.fn().mockResolvedValue([]),
      kiemTraQuyenTrongBoPhan: vi.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MucTieuService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: PermissionService, useValue: permissionMock },
      ],
    }).compile();

    service = module.get<MucTieuService>(MucTieuService);
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    await buildModule();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('tạo mục tiêu hợp lệ khi có quyền và ngày hợp lệ', async () => {
      const dto = {
        boPhanId: 'bp-1',
        tieuDe: 'Mục tiêu Q1',
        moTa: 'Mô tả',
        ngayBatDau: new Date('2026-01-01'),
        ngayKetThuc: new Date('2026-03-31'),
      };

      const res = await service.create(dto, 'user-1');

      expect(permissionMock.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith(
        'user-1',
        QUYEN.MUC_TIEU_TAO,
        'bp-1',
      );
      expect(prismaMock.mucTieu.create).toHaveBeenCalledWith({
        data: {
          ...dto,
          ngayBatDau: expect.any(Date),
          ngayKetThuc: expect.any(Date),
        },
      });
      expect(res.tieuDe).toBe('Mục tiêu Q1');
    });

    it('ném BadRequestException khi ngày kết thúc trước ngày bắt đầu', async () => {
      const dto = {
        boPhanId: 'bp-1',
        tieuDe: 'Mục tiêu lỗi ngày',
        ngayBatDau: new Date('2026-05-10'),
        ngayKetThuc: new Date('2026-05-01'),
      };

      await expect(service.create(dto, 'user-1')).rejects.toThrow(BadRequestException);
      expect(prismaMock.mucTieu.create).not.toHaveBeenCalled();
    });

    it('ném ForbiddenException và không gọi prisma.create khi không có quyền tạo', async () => {
      permissionMock.kiemTraQuyenTrongBoPhan.mockRejectedValue(new ForbiddenException());

      await expect(
        service.create(
          {
            boPhanId: 'bp-1',
            tieuDe: 'Mục tiêu không quyền',
            ngayBatDau: new Date('2026-01-01'),
            ngayKetThuc: new Date('2026-03-31'),
          },
          'user-1',
        ),
      ).rejects.toThrow(ForbiddenException);
      expect(prismaMock.mucTieu.create).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('admin xem được tất cả mục tiêu đang hoạt động', async () => {
      await buildModule([
        {
          id: 'mt-1',
          boPhanId: 'bp-1',
          tieuDe: 'MT 1',
          ngayBatDau: new Date('2026-01-01'),
          ngayKetThuc: new Date('2026-03-31'),
          deletedAt: null,
          boPhan: { id: 'bp-1', ten: 'BP 1', ma: 'BP1', ngungHoatDong: false },
        },
        {
          id: 'mt-2',
          boPhanId: 'bp-2',
          tieuDe: 'MT 2',
          ngayBatDau: new Date('2026-01-01'),
          ngayKetThuc: new Date('2026-03-31'),
          deletedAt: null,
          boPhan: { id: 'bp-2', ten: 'BP 2', ma: 'BP2', ngungHoatDong: false },
        },
        {
          id: 'mt-deleted',
          boPhanId: 'bp-1',
          tieuDe: 'MT đã xóa',
          ngayBatDau: new Date('2026-01-01'),
          ngayKetThuc: new Date('2026-03-31'),
          deletedAt: new Date('2026-02-01'),
          boPhan: { id: 'bp-1', ten: 'BP 1', ma: 'BP1', ngungHoatDong: false },
        },
      ]);
      permissionMock.laAdmin.mockResolvedValue(true);

      const res = await service.findAll({}, 'admin-1');

      expect(permissionMock.laAdmin).toHaveBeenCalledWith('admin-1');
      expect(permissionMock.layBoPhanCoQuyen).not.toHaveBeenCalled();
      expect(res.count).toBe(2);
      expect(res.data.map((m) => m.id)).toEqual(['mt-1', 'mt-2']);
    });

    it('user thường chỉ xem được mục tiêu thuộc bộ phận có quyền', async () => {
      await buildModule([
        {
          id: 'mt-1',
          boPhanId: 'bp-1',
          tieuDe: 'MT 1',
          ngayBatDau: new Date('2026-01-01'),
          ngayKetThuc: new Date('2026-03-31'),
          deletedAt: null,
          boPhan: { id: 'bp-1', ten: 'BP 1', ma: 'BP1', ngungHoatDong: false },
        },
        {
          id: 'mt-2',
          boPhanId: 'bp-2',
          tieuDe: 'MT 2',
          ngayBatDau: new Date('2026-01-01'),
          ngayKetThuc: new Date('2026-03-31'),
          deletedAt: null,
          boPhan: { id: 'bp-2', ten: 'BP 2', ma: 'BP2', ngungHoatDong: false },
        },
      ]);
      permissionMock.laAdmin.mockResolvedValue(false);
      permissionMock.layBoPhanCoQuyen.mockResolvedValue(['bp-1']);

      const res = await service.findAll({}, 'user-1');

      expect(permissionMock.layBoPhanCoQuyen).toHaveBeenCalledWith('user-1', QUYEN.MUC_TIEU_XEM);
      expect(res.count).toBe(1);
      expect(res.data.map((m) => m.id)).toEqual(['mt-1']);
    });

    it('chặn khi lọc theo boPhanId nhưng không có quyền', async () => {
      permissionMock.kiemTraQuyenTrongBoPhan.mockRejectedValue(new ForbiddenException());

      await expect(service.findAll({ boPhanId: 'bp-khac' }, 'user-1')).rejects.toThrow(
        ForbiddenException,
      );
      expect(prismaMock.mucTieu.findMany).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('trả về mục tiêu khi tìm thấy', async () => {
      await buildModule([
        {
          id: 'mt-1',
          boPhanId: 'bp-1',
          tieuDe: 'MT 1',
          ngayBatDau: new Date('2026-01-01'),
          ngayKetThuc: new Date('2026-03-31'),
          deletedAt: null,
          ketQuaChinh: [],
        },
      ]);

      const res = await service.findOne('mt-1', 'user-1');

      expect(permissionMock.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith(
        'user-1',
        QUYEN.MUC_TIEU_XEM,
        'bp-1',
      );
      expect(res?.id).toBe('mt-1');
    });

    it('ném NotFoundException khi không tìm thấy mục tiêu', async () => {
      await expect(service.findOne('mt-khong-ton-tai', 'user-1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('cập nhật mục tiêu thành công', async () => {
      await buildModule([
        {
          id: 'mt-1',
          boPhanId: 'bp-1',
          tieuDe: 'MT cũ',
          ngayBatDau: new Date('2026-01-01'),
          ngayKetThuc: new Date('2026-03-31'),
          deletedAt: null,
        },
      ]);

      const res = await service.update('mt-1', { tieuDe: 'MT mới' }, 'user-1');

      expect(permissionMock.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith(
        'user-1',
        QUYEN.MUC_TIEU_SUA,
        'bp-1',
      );
      expect(res.tieuDe).toBe('MT mới');
    });

    it('ném BadRequestException khi khoảng ngày cập nhật không hợp lệ', async () => {
      await buildModule([
        {
          id: 'mt-1',
          boPhanId: 'bp-1',
          tieuDe: 'MT 1',
          ngayBatDau: new Date('2026-01-01'),
          ngayKetThuc: new Date('2026-03-31'),
          deletedAt: null,
        },
      ]);

      await expect(
        service.update(
          'mt-1',
          {
            ngayBatDau: new Date('2026-06-01'),
            ngayKetThuc: new Date('2026-05-01'),
          },
          'user-1',
        ),
      ).rejects.toThrow(BadRequestException);
      expect(prismaMock.mucTieu.update).not.toHaveBeenCalled();
    });

    it('xét quyền theo boPhanId trong DB (không theo giá trị client gửi) và không cập nhật khi bị từ chối', async () => {
      await buildModule([
        {
          id: 'mt-1',
          boPhanId: 'bp-db',
          tieuDe: 'MT cũ',
          ngayBatDau: new Date('2026-01-01'),
          ngayKetThuc: new Date('2026-03-31'),
          deletedAt: null,
        },
      ]);
      permissionMock.kiemTraQuyenTrongBoPhan.mockRejectedValue(new ForbiddenException());

      const dtoClientGui = {
        tieuDe: 'MT mới',
        boPhanId: 'bp-client',
      } as unknown as Parameters<MucTieuService['update']>[1];

      await expect(service.update('mt-1', dtoClientGui, 'user-1')).rejects.toThrow(
        ForbiddenException,
      );
      expect(permissionMock.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith(
        'user-1',
        QUYEN.MUC_TIEU_SUA,
        'bp-db',
      );
      expect(prismaMock.mucTieu.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('xóa mềm mục tiêu khi không có kết quả chính liên kết nhiệm vụ', async () => {
      await buildModule([
        {
          id: 'mt-1',
          boPhanId: 'bp-1',
          tieuDe: 'MT 1',
          ngayBatDau: new Date('2026-01-01'),
          ngayKetThuc: new Date('2026-03-31'),
          deletedAt: null,
        },
      ]);

      const res = await service.remove('mt-1', 'user-1');

      expect(permissionMock.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith(
        'user-1',
        QUYEN.MUC_TIEU_XOA,
        'bp-1',
      );
      expect(res.deletedAt).toBeInstanceOf(Date);
    });

    it('ném BadRequestException khi có kết quả chính liên kết với nhiệm vụ', async () => {
      await buildModule(
        [
          {
            id: 'mt-1',
            boPhanId: 'bp-1',
            tieuDe: 'MT 1',
            ngayBatDau: new Date('2026-01-01'),
            ngayKetThuc: new Date('2026-03-31'),
            deletedAt: null,
          },
        ],
        [{ id: 'nvkqc-1', mucTieuId: 'mt-1' }],
      );

      await expect(service.remove('mt-1', 'user-1')).rejects.toThrow(BadRequestException);
      expect(prismaMock.mucTieu.update).not.toHaveBeenCalled();
    });

    it('ném ForbiddenException và không xóa mềm khi không có quyền xóa', async () => {
      await buildModule([
        {
          id: 'mt-1',
          boPhanId: 'bp-db',
          tieuDe: 'MT 1',
          ngayBatDau: new Date('2026-01-01'),
          ngayKetThuc: new Date('2026-03-31'),
          deletedAt: null,
        },
      ]);
      permissionMock.kiemTraQuyenTrongBoPhan.mockRejectedValue(new ForbiddenException());

      await expect(service.remove('mt-1', 'user-1')).rejects.toThrow(ForbiddenException);
      expect(permissionMock.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith(
        'user-1',
        QUYEN.MUC_TIEU_XOA,
        'bp-db',
      );
      expect(prismaMock.mucTieu.update).not.toHaveBeenCalled();
    });
  });
});
