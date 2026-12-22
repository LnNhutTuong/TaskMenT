import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { KetQuaChinhService } from './ket-qua-chinh.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PermissionService } from '../permission/permission.service.js';
import { QUYEN } from '../permission/constants/quyen-han.constants.js';

type FakeMucTieu = {
  id: string;
  boPhanId: string;
  deletedAt: Date | null;
  boPhan?: { id: string };
};

type FakeKetQuaChinh = {
  id: string;
  mucTieuId: string;
  tieuDe: string;
  moTa?: string | null;
  giaTriBatDau: number;
  giaTriHienTai: number;
  giaTriMucTieu: number;
  donViDo?: string | null;
  createdAt?: Date;
  mucTieu?: {
    id: string;
    boPhanId: string;
    deletedAt: Date | null;
  };
};

type FakeNhiemVuKetQuaChinh = {
  id: string;
  ketQuaChinhId: string;
};

function createFakeKetQuaChinhPrisma(
  initialMucTieu: FakeMucTieu[] = [],
  initialKetQuaChinh: FakeKetQuaChinh[] = [],
  initialLienKet: FakeNhiemVuKetQuaChinh[] = [],
) {
  const mucTieuRows = [...initialMucTieu];
  let kqcRows = [...initialKetQuaChinh];
  const lienKetRows = [...initialLienKet];

  return {
    getRows: () => kqcRows,
    mucTieu: {
      findUnique: vi.fn(
        async ({ where }: { where: { id: string; deletedAt?: Date | null } }) => {
          return (
            mucTieuRows.find(
              (m) =>
                m.id === where.id &&
                (where.deletedAt === undefined || m.deletedAt === where.deletedAt),
            ) ?? null
          );
        },
      ),
    },
    ketQuaChinh: {
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
        const kqc = kqcRows.find((r) => r.id === where.id);
        if (!kqc) return null;
        const mucTieu = mucTieuRows.find((m) => m.id === kqc.mucTieuId);
        return {
          ...kqc,
          mucTieu: mucTieu
            ? { id: mucTieu.id, boPhanId: mucTieu.boPhanId, deletedAt: mucTieu.deletedAt }
            : kqc.mucTieu,
        };
      }),
      findMany: vi.fn(async ({ where }: { where: { mucTieuId: string } }) => {
        return kqcRows.filter((r) => r.mucTieuId === where.mucTieuId);
      }),
      create: vi.fn(
        async ({
          data,
        }: {
          data: Omit<FakeKetQuaChinh, 'id' | 'giaTriBatDau'> & { giaTriBatDau?: number };
        }) => {
          const created: FakeKetQuaChinh = {
            id: `kqc-${kqcRows.length + 1}`,
            giaTriBatDau: data.giaTriBatDau ?? 0,
            ...data,
          };
          kqcRows.push(created);
          return created;
        },
      ),
      update: vi.fn(
        async ({ where, data }: { where: { id: string }; data: Partial<FakeKetQuaChinh> }) => {
          const idx = kqcRows.findIndex((r) => r.id === where.id);
          if (idx === -1) return null;
          const cleaned = Object.fromEntries(
            Object.entries(data).filter(([, v]) => v !== undefined),
          );
          const updated: FakeKetQuaChinh = {
            ...kqcRows[idx],
            ...cleaned,
          };
          kqcRows[idx] = updated;
          return updated;
        },
      ),
      delete: vi.fn(async ({ where }: { where: { id: string } }) => {
        const target = kqcRows.find((r) => r.id === where.id) ?? null;
        kqcRows = kqcRows.filter((r) => r.id !== where.id);
        return target;
      }),
    },
    nhiemVuKetQuaChinh: {
      findFirst: vi.fn(async ({ where }: { where: { ketQuaChinhId: string } }) => {
        return lienKetRows.find((r) => r.ketQuaChinhId === where.ketQuaChinhId) ?? null;
      }),
    },
  };
}

describe('KetQuaChinhService', () => {
  let service: KetQuaChinhService;
  let prismaMock: ReturnType<typeof createFakeKetQuaChinhPrisma>;
  let permissionMock: {
    laAdmin: ReturnType<typeof vi.fn>;
    coQuyenTrongBoPhan: ReturnType<typeof vi.fn>;
    kiemTraQuyenTrongBoPhan: ReturnType<typeof vi.fn>;
  };

  const buildModule = async (
    initialMucTieu: FakeMucTieu[] = [],
    initialKetQuaChinh: FakeKetQuaChinh[] = [],
    initialLienKet: FakeNhiemVuKetQuaChinh[] = [],
  ) => {
    prismaMock = createFakeKetQuaChinhPrisma(initialMucTieu, initialKetQuaChinh, initialLienKet);
    permissionMock = {
      laAdmin: vi.fn().mockResolvedValue(false),
      coQuyenTrongBoPhan: vi.fn().mockResolvedValue(true),
      kiemTraQuyenTrongBoPhan: vi.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        KetQuaChinhService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: PermissionService, useValue: permissionMock },
      ],
    }).compile();

    service = module.get<KetQuaChinhService>(KetQuaChinhService);
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    await buildModule();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('tạo kết quả chính thành công và gán giaTriHienTai bằng giaTriBatDau (mặc định 0)', async () => {
      await buildModule([{ id: 'mt-1', boPhanId: 'bp-1', deletedAt: null }]);

      const res = await service.create(
        {
          mucTieuId: 'mt-1',
          tieuDe: 'Hoàn thành 10 bài',
          giaTriMucTieu: 10,
        },
        'user-1',
      );

      expect(permissionMock.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith(
        'user-1',
        QUYEN.KET_QUA_CHINH_TAO,
        'bp-1',
      );
      expect(prismaMock.ketQuaChinh.create).toHaveBeenCalledWith({
        data: {
          mucTieuId: 'mt-1',
          tieuDe: 'Hoàn thành 10 bài',
          giaTriMucTieu: 10,
          giaTriHienTai: 0,
        },
      });
      expect(res.giaTriHienTai).toBe(0);
    });

    it('ném NotFoundException khi mục tiêu không tồn tại hoặc đã xóa', async () => {
      await expect(
        service.create(
          { mucTieuId: 'mt-khong-ton-tai', tieuDe: 'KR 1', giaTriMucTieu: 10 },
          'user-1',
        ),
      ).rejects.toThrow(NotFoundException);
      expect(prismaMock.ketQuaChinh.create).not.toHaveBeenCalled();
    });

    it('ném ForbiddenException khi không có quyền tạo kết quả chính', async () => {
      await buildModule([{ id: 'mt-1', boPhanId: 'bp-1', deletedAt: null }]);
      permissionMock.kiemTraQuyenTrongBoPhan.mockRejectedValue(new ForbiddenException());

      await expect(
        service.create({ mucTieuId: 'mt-1', tieuDe: 'KR 1', giaTriMucTieu: 10 }, 'user-1'),
      ).rejects.toThrow(ForbiddenException);
      expect(prismaMock.ketQuaChinh.create).not.toHaveBeenCalled();
    });

    it('ném BadRequestException khi giaTriMucTieu bằng giaTriBatDau', async () => {
      await buildModule([{ id: 'mt-1', boPhanId: 'bp-1', deletedAt: null }]);

      await expect(
        service.create(
          { mucTieuId: 'mt-1', tieuDe: 'KR 1', giaTriBatDau: 5, giaTriMucTieu: 5 },
          'user-1',
        ),
      ).rejects.toThrow(BadRequestException);
      expect(prismaMock.ketQuaChinh.create).not.toHaveBeenCalled();
    });
  });

  describe('findAllByMucTieu', () => {
    it('trả về danh sách kết quả chính thuộc mục tiêu', async () => {
      await buildModule(
        [{ id: 'mt-1', boPhanId: 'bp-1', deletedAt: null }],
        [
          {
            id: 'kqc-1',
            mucTieuId: 'mt-1',
            tieuDe: 'KR 1',
            giaTriBatDau: 0,
            giaTriHienTai: 0,
            giaTriMucTieu: 10,
          },
          {
            id: 'kqc-2',
            mucTieuId: 'mt-2',
            tieuDe: 'KR 2',
            giaTriBatDau: 0,
            giaTriHienTai: 0,
            giaTriMucTieu: 5,
          },
        ],
      );

      const res = await service.findAllByMucTieu('mt-1', 'user-1');

      expect(permissionMock.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith(
        'user-1',
        QUYEN.KET_QUA_CHINH_XEM,
        'bp-1',
      );
      expect(res.map((r) => r.id)).toEqual(['kqc-1']);
    });
  });

  describe('findOne', () => {
    it('trả về kết quả chính khi mục tiêu chưa bị xóa', async () => {
      await buildModule(
        [{ id: 'mt-1', boPhanId: 'bp-1', deletedAt: null }],
        [
          {
            id: 'kqc-1',
            mucTieuId: 'mt-1',
            tieuDe: 'KR 1',
            giaTriBatDau: 0,
            giaTriHienTai: 2,
            giaTriMucTieu: 10,
          },
        ],
      );

      const res = await service.findOne('kqc-1', 'user-1');

      expect(permissionMock.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith(
        'user-1',
        QUYEN.KET_QUA_CHINH_XEM,
        'bp-1',
      );
      expect(res?.id).toBe('kqc-1');
    });

    it('ném NotFoundException khi mục tiêu cha đã bị xóa mềm', async () => {
      await buildModule(
        [{ id: 'mt-1', boPhanId: 'bp-1', deletedAt: new Date('2026-01-01') }],
        [
          {
            id: 'kqc-1',
            mucTieuId: 'mt-1',
            tieuDe: 'KR 1',
            giaTriBatDau: 0,
            giaTriHienTai: 0,
            giaTriMucTieu: 10,
          },
        ],
      );

      await expect(service.findOne('kqc-1', 'user-1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('cập nhật kết quả chính thành công', async () => {
      await buildModule(
        [{ id: 'mt-1', boPhanId: 'bp-1', deletedAt: null }],
        [
          {
            id: 'kqc-1',
            mucTieuId: 'mt-1',
            tieuDe: 'KR cũ',
            giaTriBatDau: 0,
            giaTriHienTai: 0,
            giaTriMucTieu: 10,
          },
        ],
      );

      const res = await service.update('kqc-1', { tieuDe: 'KR mới' }, 'user-1');

      expect(permissionMock.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith(
        'user-1',
        QUYEN.KET_QUA_CHINH_SUA,
        'bp-1',
      );
      expect(res.tieuDe).toBe('KR mới');
    });

    it('ném ForbiddenException khi không có quyền sửa', async () => {
      await buildModule(
        [{ id: 'mt-1', boPhanId: 'bp-1', deletedAt: null }],
        [
          {
            id: 'kqc-1',
            mucTieuId: 'mt-1',
            tieuDe: 'KR cũ',
            giaTriBatDau: 0,
            giaTriHienTai: 0,
            giaTriMucTieu: 10,
          },
        ],
      );
      permissionMock.kiemTraQuyenTrongBoPhan.mockRejectedValue(new ForbiddenException());

      await expect(service.update('kqc-1', { tieuDe: 'KR mới' }, 'user-1')).rejects.toThrow(
        ForbiddenException,
      );
      expect(prismaMock.ketQuaChinh.update).not.toHaveBeenCalled();
    });

    it('xét quyền theo boPhanId của MucTieu cha trong DB, không theo giá trị client gửi', async () => {
      await buildModule(
        [
          { id: 'mt-db', boPhanId: 'bp-db', deletedAt: null },
          { id: 'mt-client', boPhanId: 'bp-client', deletedAt: null },
        ],
        [
          {
            id: 'kqc-1',
            mucTieuId: 'mt-db',
            tieuDe: 'KR cũ',
            giaTriBatDau: 0,
            giaTriHienTai: 0,
            giaTriMucTieu: 10,
          },
        ],
      );
      permissionMock.kiemTraQuyenTrongBoPhan.mockRejectedValue(new ForbiddenException());

      const dtoClientGui = {
        tieuDe: 'KR mới',
        mucTieuId: 'mt-client',
        boPhanId: 'bp-client',
      } as unknown as Parameters<KetQuaChinhService['update']>[1];

      await expect(service.update('kqc-1', dtoClientGui, 'user-1')).rejects.toThrow(
        ForbiddenException,
      );
      expect(permissionMock.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith(
        'user-1',
        QUYEN.KET_QUA_CHINH_SUA,
        'bp-db',
      );
      expect(prismaMock.ketQuaChinh.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('xóa kết quả chính khi không có liên kết nhiệm vụ', async () => {
      await buildModule(
        [{ id: 'mt-1', boPhanId: 'bp-1', deletedAt: null }],
        [
          {
            id: 'kqc-1',
            mucTieuId: 'mt-1',
            tieuDe: 'KR 1',
            giaTriBatDau: 0,
            giaTriHienTai: 0,
            giaTriMucTieu: 10,
          },
        ],
      );

      await service.remove('kqc-1', 'user-1');

      expect(permissionMock.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith(
        'user-1',
        QUYEN.KET_QUA_CHINH_XOA,
        'bp-1',
      );
      expect(prismaMock.ketQuaChinh.delete).toHaveBeenCalledWith({ where: { id: 'kqc-1' } });
      expect(prismaMock.getRows()).toHaveLength(0);
    });

    it('ném BadRequestException khi kết quả chính đang liên kết với nhiệm vụ', async () => {
      await buildModule(
        [{ id: 'mt-1', boPhanId: 'bp-1', deletedAt: null }],
        [
          {
            id: 'kqc-1',
            mucTieuId: 'mt-1',
            tieuDe: 'KR 1',
            giaTriBatDau: 0,
            giaTriHienTai: 0,
            giaTriMucTieu: 10,
          },
        ],
        [{ id: 'nvkqc-1', ketQuaChinhId: 'kqc-1' }],
      );

      await expect(service.remove('kqc-1', 'user-1')).rejects.toThrow(BadRequestException);
      expect(prismaMock.ketQuaChinh.delete).not.toHaveBeenCalled();
    });

    it('ném ForbiddenException và không xóa khi không có quyền xóa theo MucTieu cha', async () => {
      await buildModule(
        [{ id: 'mt-db', boPhanId: 'bp-db', deletedAt: null }],
        [
          {
            id: 'kqc-1',
            mucTieuId: 'mt-db',
            tieuDe: 'KR 1',
            giaTriBatDau: 0,
            giaTriHienTai: 0,
            giaTriMucTieu: 10,
          },
        ],
      );
      permissionMock.kiemTraQuyenTrongBoPhan.mockRejectedValue(new ForbiddenException());

      await expect(service.remove('kqc-1', 'user-1')).rejects.toThrow(ForbiddenException);
      expect(permissionMock.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith(
        'user-1',
        QUYEN.KET_QUA_CHINH_XOA,
        'bp-db',
      );
      expect(prismaMock.ketQuaChinh.delete).not.toHaveBeenCalled();
    });
  });

  describe('capNhatTienDo', () => {
    it('cập nhật tiến độ mục tiêu tăng (kể cả vượt 100%) và trả về đúng tienDo', async () => {
      await buildModule(
        [{ id: 'mt-1', boPhanId: 'bp-1', deletedAt: null }],
        [
          {
            id: 'kqc-1',
            mucTieuId: 'mt-1',
            tieuDe: 'Hoàn thành 10 bài báo',
            giaTriBatDau: 0,
            giaTriHienTai: 0,
            giaTriMucTieu: 10,
          },
        ],
      );

      const res = await service.capNhatTienDo('kqc-1', { giaTriHienTai: 12 }, 'user-1');

      expect(permissionMock.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith(
        'user-1',
        QUYEN.KET_QUA_CHINH_SUA,
        'bp-1',
      );
      expect(prismaMock.ketQuaChinh.update).toHaveBeenCalledWith({
        where: { id: 'kqc-1' },
        data: { giaTriHienTai: 12 },
      });
      expect(res.giaTriHienTai).toBe(12);
      expect(res.tienDo).toBe(120);
    });

    it('cập nhật tiến độ mục tiêu giảm và trả về đúng tienDo', async () => {
      await buildModule(
        [{ id: 'mt-1', boPhanId: 'bp-1', deletedAt: null }],
        [
          {
            id: 'kqc-1',
            mucTieuId: 'mt-1',
            tieuDe: 'Giảm thời gian xử lý',
            giaTriBatDau: 20,
            giaTriHienTai: 20,
            giaTriMucTieu: 10,
          },
        ],
      );

      const res = await service.capNhatTienDo('kqc-1', { giaTriHienTai: 14 }, 'user-1');

      expect(res.giaTriHienTai).toBe(14);
      expect(res.tienDo).toBe(60);
    });

    it('ném BadRequestException khi mục tiêu tăng nhưng giaTriHienTai nhỏ hơn giaTriBatDau', async () => {
      await buildModule(
        [{ id: 'mt-1', boPhanId: 'bp-1', deletedAt: null }],
        [
          {
            id: 'kqc-1',
            mucTieuId: 'mt-1',
            tieuDe: 'KR tăng',
            giaTriBatDau: 5,
            giaTriHienTai: 5,
            giaTriMucTieu: 10,
          },
        ],
      );

      await expect(
        service.capNhatTienDo('kqc-1', { giaTriHienTai: 4 }, 'user-1'),
      ).rejects.toThrow(BadRequestException);
      expect(prismaMock.ketQuaChinh.update).not.toHaveBeenCalled();
    });

    it('ném BadRequestException khi mục tiêu giảm nhưng giaTriHienTai lớn hơn giaTriBatDau', async () => {
      await buildModule(
        [{ id: 'mt-1', boPhanId: 'bp-1', deletedAt: null }],
        [
          {
            id: 'kqc-1',
            mucTieuId: 'mt-1',
            tieuDe: 'KR giảm',
            giaTriBatDau: 20,
            giaTriHienTai: 20,
            giaTriMucTieu: 10,
          },
        ],
      );

      await expect(
        service.capNhatTienDo('kqc-1', { giaTriHienTai: 25 }, 'user-1'),
      ).rejects.toThrow(BadRequestException);
      expect(prismaMock.ketQuaChinh.update).not.toHaveBeenCalled();
    });

    it('ném ForbiddenException khi không có quyền sửa kết quả chính', async () => {
      await buildModule(
        [{ id: 'mt-1', boPhanId: 'bp-1', deletedAt: null }],
        [
          {
            id: 'kqc-1',
            mucTieuId: 'mt-1',
            tieuDe: 'KR 1',
            giaTriBatDau: 0,
            giaTriHienTai: 0,
            giaTriMucTieu: 10,
          },
        ],
      );
      permissionMock.kiemTraQuyenTrongBoPhan.mockRejectedValue(new ForbiddenException());

      await expect(
        service.capNhatTienDo('kqc-1', { giaTriHienTai: 5 }, 'user-1'),
      ).rejects.toThrow(ForbiddenException);
      expect(prismaMock.ketQuaChinh.update).not.toHaveBeenCalled();
    });

    it('ném NotFoundException khi mục tiêu cha đã bị xóa mềm', async () => {
      await buildModule(
        [{ id: 'mt-1', boPhanId: 'bp-1', deletedAt: new Date('2026-01-01') }],
        [
          {
            id: 'kqc-1',
            mucTieuId: 'mt-1',
            tieuDe: 'KR 1',
            giaTriBatDau: 0,
            giaTriHienTai: 0,
            giaTriMucTieu: 10,
          },
        ],
      );

      await expect(
        service.capNhatTienDo('kqc-1', { giaTriHienTai: 5 }, 'user-1'),
      ).rejects.toThrow(NotFoundException);
      expect(prismaMock.ketQuaChinh.update).not.toHaveBeenCalled();
    });
  });
});
