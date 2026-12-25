import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ChiSoService } from './chi-so.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PermissionService } from '../permission/permission.service.js';
import { NhomChiSo } from '../generated/prisma/enums.js';
import { QUYEN } from '../permission/constants/quyen-han.constants.js';

describe('ChiSoService', () => {
  let service: ChiSoService;

  const mockPrisma = {
    boPhan: {
      findUnique: vi.fn(),
    },
    chiSo: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    giaTriChiSo: {
      findFirst: vi.fn(),
    },
    congThuc: {
      findMany: vi.fn(),
    },
  };

  const mockPermission = {
    laAdmin: vi.fn(),
    kiemTraQuyenTrongBoPhan: vi.fn(),
    layBoPhanCoQuyen: vi.fn(),
  };

  const chiSoMau = {
    id: 'cs-1',
    boPhanId: 'bp-1',
    khoa: 'doanh_thu',
    ten: 'Doanh thu',
    moTa: null,
    donViDo: 'VND',
    nhom: NhomChiSo.KET_QUA,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChiSoService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: PermissionService, useValue: mockPermission },
      ],
    }).compile();

    service = module.get<ChiSoService>(ChiSoService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const dto = {
      boPhanId: 'bp-1',
      khoa: 'doanh_thu',
      ten: 'Doanh thu',
      nhom: NhomChiSo.KET_QUA,
    };

    it('ném NotFoundException khi bộ phận không tồn tại hoặc đã ngưng hoạt động và không gọi chiSo.create', async () => {
      mockPrisma.boPhan.findUnique.mockResolvedValue(null);

      await expect(service.create(dto, 'user-1')).rejects.toThrow(
        NotFoundException,
      );
      expect(mockPrisma.chiSo.create).not.toHaveBeenCalled();
    });

    it('ném ForbiddenException khi không có quyền tạo chỉ số trong bộ phận', async () => {
      mockPrisma.boPhan.findUnique.mockResolvedValue({
        id: 'bp-1',
        ngungHoatDong: false,
      });
      mockPermission.kiemTraQuyenTrongBoPhan.mockRejectedValue(
        new ForbiddenException('Không có quyền'),
      );

      await expect(service.create(dto, 'user-1')).rejects.toThrow(
        ForbiddenException,
      );
      expect(mockPermission.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith(
        'user-1',
        QUYEN.CHI_SO_TAO,
        'bp-1',
      );
      expect(mockPrisma.chiSo.create).not.toHaveBeenCalled();
    });

    it('ném ConflictException khi trùng mã khóa (lỗi P2002)', async () => {
      mockPrisma.boPhan.findUnique.mockResolvedValue({
        id: 'bp-1',
        ngungHoatDong: false,
      });
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.chiSo.create.mockRejectedValue({ code: 'P2002' });

      await expect(service.create(dto, 'user-1')).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findAll', () => {
    it('chỉ lọc theo danh sách bộ phận có quyền khi không phải ADMIN và không gửi boPhanId', async () => {
      mockPermission.laAdmin.mockResolvedValue(false);
      mockPermission.layBoPhanCoQuyen.mockResolvedValue(['bp-1', 'bp-2']);
      mockPrisma.chiSo.findMany.mockResolvedValue([chiSoMau]);
      mockPrisma.chiSo.count.mockResolvedValue(1);

      const result = await service.findAll({}, 'user-1');

      expect(mockPermission.layBoPhanCoQuyen).toHaveBeenCalledWith(
        'user-1',
        QUYEN.CHI_SO_XEM,
      );
      expect(mockPrisma.chiSo.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            boPhanId: { in: ['bp-1', 'bp-2'] },
            boPhan: { ngungHoatDong: false },
          }),
        }),
      );
      expect(result).toEqual({ data: [chiSoMau], count: 1 });
    });
  });

  describe('remove', () => {
    it('chặn xóa khi chỉ số đã có giaTriChiSo', async () => {
      mockPrisma.chiSo.findUnique.mockResolvedValue(chiSoMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.giaTriChiSo.findFirst.mockResolvedValue({ id: 'gt-1' });
      mockPrisma.congThuc.findMany.mockResolvedValue([]);

      await expect(service.remove('cs-1', 'user-1')).rejects.toThrow(
        BadRequestException,
      );
      expect(mockPrisma.chiSo.delete).not.toHaveBeenCalled();
    });

    it('chặn xóa khi chỉ số đang được tham chiếu trong công thức', async () => {
      mockPrisma.chiSo.findUnique.mockResolvedValue(chiSoMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.giaTriChiSo.findFirst.mockResolvedValue(null);
      mockPrisma.congThuc.findMany.mockResolvedValue([
        { bieuThuc: 'doanh_thu * 2', bieuThucToiDa: null },
      ]);

      await expect(service.remove('cs-1', 'user-1')).rejects.toThrow(
        BadRequestException,
      );
      expect(mockPrisma.chiSo.delete).not.toHaveBeenCalled();
    });

    it('xóa thành công khi chỉ số chưa có giaTriChiSo', async () => {
      mockPrisma.chiSo.findUnique.mockResolvedValue(chiSoMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.giaTriChiSo.findFirst.mockResolvedValue(null);
      mockPrisma.congThuc.findMany.mockResolvedValue([]);
      mockPrisma.chiSo.delete.mockResolvedValue(chiSoMau);

      await service.remove('cs-1', 'user-1');

      expect(mockPrisma.chiSo.delete).toHaveBeenCalledWith({
        where: { id: 'cs-1' },
      });
    });
  });
});
