import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { NhiemVuService } from './nhiem-vu.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PermissionService } from '../permission/permission.service.js';
import { CapApDungCongThuc } from '../generated/prisma/enums.js';
import { Prisma } from '../generated/prisma/client.js';

describe('NhiemVuService', () => {
  let service: NhiemVuService;

  const mockPrisma = {
    boPhan: {
      findUnique: vi.fn(),
    },
    nhiemVu: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    congThuc: {
      findUnique: vi.fn(),
    },
    quyTrinh: {
      findUnique: vi.fn(),
    },
    buocQuyTrinh: {
      findFirst: vi.fn(),
    },
    giaTriChiSo: {
      findFirst: vi.fn(),
    },
    kpiChot: {
      findFirst: vi.fn(),
    },
    $transaction: vi.fn(),
  };

  const mockPermission = {
    laAdmin: vi.fn(),
    kiemTraQuyenTrongBoPhan: vi.fn(),
    layBoPhanCoQuyen: vi.fn(),
  };

  const boPhanMau = {
    id: 'bp-1',
    ngungHoatDong: false,
  };

  const nhiemVuMau = {
    id: 'nv-1',
    ma: 'NV-2026-001',
    tieuDe: 'Nhiệm vụ mẫu',
    boPhanQuanLyId: 'bp-1',
    congThucId: 'ct-cu',
    deTaiId: 'dt-1',
    nhiemVuChaId: null,
    deletedAt: null,
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    mockPrisma.$transaction = vi.fn((cb: (tx: typeof mockPrisma) => unknown) =>
      cb(mockPrisma),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NhiemVuService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: PermissionService, useValue: mockPermission },
      ],
    }).compile();

    service = module.get<NhiemVuService>(NhiemVuService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const setupTransactionMoi = () => {
      mockPrisma.quyTrinh.findUnique.mockResolvedValue({
        id: 'qt-1',
        boPhanId: 'bp-1',
      });
      mockPrisma.buocQuyTrinh.findFirst.mockResolvedValue({
        id: 'buoc-1',
        laBuocDau: true,
      });
      mockPrisma.nhiemVu.findMany.mockResolvedValue([]);
    };

    it('nhiệm vụ con nhận deTaiId của nhiệm vụ cha', async () => {
      mockPrisma.boPhan.findUnique.mockResolvedValue(boPhanMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.nhiemVu.findUnique.mockResolvedValue({
        id: 'nv-cha',
        deTaiId: 'dt-99',
        boPhanQuanLyId: 'bp-1',
        nhiemVuChaId: null,
        deletedAt: null,
      });
      setupTransactionMoi();
      mockPrisma.nhiemVu.create.mockResolvedValue({
        id: 'nv-con',
        deTaiId: 'dt-99',
      });

      await service.create(
        {
          tieuDe: 'Nhiệm vụ con',
          boPhanQuanLyId: 'bp-1',
          nhiemVuChaId: 'nv-cha',
        },
        'user-1',
      );

      expect(mockPrisma.nhiemVu.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            deTaiId: 'dt-99',
            nhiemVuChaId: 'nv-cha',
            ma: expect.stringMatching(/^NV-\d{4}-001$/),
          }),
        }),
      );
    });

    it('ném BadRequestException (400) khi nhiệm vụ cha không hợp lệ', async () => {
      mockPrisma.boPhan.findUnique.mockResolvedValue(boPhanMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.nhiemVu.findUnique.mockResolvedValue(null);

      await expect(
        service.create(
          {
            tieuDe: 'Nhiệm vụ con',
            boPhanQuanLyId: 'bp-1',
            nhiemVuChaId: 'nv-khong-hop-le',
          },
          'user-1',
        ),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('ném NotFoundException (404) khi công thức sai bộ phận hoặc sai cấp áp dụng', async () => {
      mockPrisma.boPhan.findUnique.mockResolvedValue(boPhanMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.congThuc.findUnique.mockResolvedValue(null);

      await expect(
        service.create(
          {
            tieuDe: 'Nhiệm vụ có công thức',
            boPhanQuanLyId: 'bp-1',
            congThucId: 'ct-sai',
          },
          'user-1',
        ),
      ).rejects.toThrow(NotFoundException);

      expect(mockPrisma.congThuc.findUnique).toHaveBeenCalledWith({
        where: {
          id: 'ct-sai',
          boPhanId: 'bp-1',
          capApDung: CapApDungCongThuc.NHIEM_VU,
        },
      });
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('thử lại khi trùng mã nhiệm vụ (P2002) và thành công ở lần sau', async () => {
      mockPrisma.boPhan.findUnique.mockResolvedValue(boPhanMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      setupTransactionMoi();

      const loiTrungMa = new Prisma.PrismaClientKnownRequestError(
        'Unique constraint failed',
        {
          code: 'P2002',
          clientVersion: '7.10.0',
          meta: { target: ['ma'] },
        },
      );

      mockPrisma.nhiemVu.create
        .mockRejectedValueOnce(loiTrungMa)
        .mockResolvedValueOnce({ id: 'nv-moi', ma: 'NV-2026-001' });

      const result = await service.create(
        { tieuDe: 'Nhiệm vụ mới', boPhanQuanLyId: 'bp-1' },
        'user-1',
      );

      expect(mockPrisma.nhiemVu.create).toHaveBeenCalledTimes(2);
      expect(result).toEqual({ id: 'nv-moi', ma: 'NV-2026-001' });
    });

    it('ném ConflictException khi trùng mã quá 3 lần thử', async () => {
      mockPrisma.boPhan.findUnique.mockResolvedValue(boPhanMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      setupTransactionMoi();

      const loiTrungMa = new Prisma.PrismaClientKnownRequestError(
        'Unique constraint failed',
        {
          code: 'P2002',
          clientVersion: '7.10.0',
          meta: { target: ['ma'] },
        },
      );

      mockPrisma.nhiemVu.create.mockRejectedValue(loiTrungMa);

      await expect(
        service.create(
          { tieuDe: 'Nhiệm vụ trùng', boPhanQuanLyId: 'bp-1' },
          'user-1',
        ),
      ).rejects.toThrow(ConflictException);

      expect(mockPrisma.nhiemVu.create).toHaveBeenCalledTimes(3);
    });
  });

  describe('update', () => {
    it('không cho đổi công thức khi đã có giá trị chỉ số', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue(nhiemVuMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.giaTriChiSo.findFirst.mockResolvedValue({ id: 'gt-1' });
      mockPrisma.kpiChot.findFirst.mockResolvedValue(null);

      await expect(
        service.update('nv-1', { congThucId: 'ct-moi' }, 'user-1'),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.nhiemVu.update).not.toHaveBeenCalled();
    });

    it('không cho đổi công thức khi đã có KPI chốt', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue(nhiemVuMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.giaTriChiSo.findFirst.mockResolvedValue(null);
      mockPrisma.kpiChot.findFirst.mockResolvedValue({ id: 'kpi-1' });

      await expect(
        service.update('nv-1', { congThucId: 'ct-moi' }, 'user-1'),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.nhiemVu.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('chặn xóa khi nhiệm vụ đã chốt KPI', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue(nhiemVuMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.kpiChot.findFirst.mockResolvedValue({ id: 'kpi-1' });

      await expect(service.remove('nv-1', 'user-1')).rejects.toThrow(
        BadRequestException,
      );

      expect(mockPrisma.nhiemVu.update).not.toHaveBeenCalled();
      expect(mockPrisma.nhiemVu.delete).not.toHaveBeenCalled();
    });

    it('chặn xóa khi nhiệm vụ còn nhiệm vụ con', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue(nhiemVuMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.kpiChot.findFirst.mockResolvedValue(null);
      mockPrisma.nhiemVu.findFirst.mockResolvedValue({ id: 'nv-con' });

      await expect(service.remove('nv-1', 'user-1')).rejects.toThrow(
        BadRequestException,
      );

      expect(mockPrisma.nhiemVu.update).not.toHaveBeenCalled();
      expect(mockPrisma.nhiemVu.delete).not.toHaveBeenCalled();
    });

    it('xóa mềm bằng update với deletedAt và không gọi delete khi hợp lệ', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue(nhiemVuMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.kpiChot.findFirst.mockResolvedValue(null);
      mockPrisma.nhiemVu.findFirst.mockResolvedValue(null);
      mockPrisma.nhiemVu.update.mockResolvedValue({
        ...nhiemVuMau,
        deletedAt: new Date(),
      });

      await service.remove('nv-1', 'user-1');

      expect(mockPrisma.nhiemVu.update).toHaveBeenCalledWith({
        where: { id: 'nv-1' },
        data: { deletedAt: expect.any(Date) },
      });
      expect(mockPrisma.nhiemVu.delete).not.toHaveBeenCalled();
    });
  });
});
