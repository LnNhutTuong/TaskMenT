import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { CongThucService } from './cong-thuc.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PermissionService } from '../permission/permission.service.js';
import { BoTinhCongThucService } from './bo-tinh-cong-thuc.service.js';
import { CapApDungCongThuc } from '../generated/prisma/enums.js';
import { QUYEN } from '../permission/constants/quyen-han.constants.js';

describe('CongThucService', () => {
  let service: CongThucService;

  const mockPrisma = {
    boPhan: {
      findUnique: vi.fn(),
    },
    congThuc: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    nhiemVu: {
      findFirst: vi.fn(),
    },
    cauHinhKyBoPhan: {
      findFirst: vi.fn(),
    },
  };

  const mockPermission = {
    laAdmin: vi.fn(),
    kiemTraQuyenTrongBoPhan: vi.fn(),
    layBoPhanCoQuyen: vi.fn(),
  };

  const mockBoTinh = {
    kiemTraBieuThuc: vi.fn(),
    trichXuatBien: vi.fn(),
    tinhGiaTri: vi.fn(),
  };

  const congThucMau = {
    id: 'ct-1',
    boPhanId: 'bp-1',
    ten: 'Công thức chuẩn',
    bieuThuc: 'diem_chuan * min(thuc_te / muc_tieu, 1)',
    bieuThucToiDa: null,
    moTa: null,
    phienBan: 1,
    capApDung: CapApDungCongThuc.NHIEM_VU,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    mockBoTinh.trichXuatBien.mockReturnValue([]);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CongThucService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: PermissionService, useValue: mockPermission },
        { provide: BoTinhCongThucService, useValue: mockBoTinh },
      ],
    }).compile();

    service = module.get<CongThucService>(CongThucService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('không gọi congThuc.create khi biểu thức không hợp lệ', async () => {
      mockPrisma.boPhan.findUnique.mockResolvedValue({
        id: 'bp-1',
        ngungHoatDong: false,
      });
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockBoTinh.kiemTraBieuThuc.mockImplementationOnce(() => {
        throw new BadRequestException('Biểu thức không hợp lệ');
      });

      await expect(
        service.create(
          {
            boPhanId: 'bp-1',
            ten: 'Công thức lỗi',
            bieuThuc: 'eval(1)',
          },
          'user-1',
        ),
      ).rejects.toThrow(BadRequestException);

      expect(mockBoTinh.kiemTraBieuThuc).toHaveBeenCalledWith('eval(1)');
      expect(mockPrisma.congThuc.create).not.toHaveBeenCalled();
    });
  });

  describe('update - phienBan', () => {
    it('tăng phienBan khi sửa bieuThuc', async () => {
      mockPrisma.congThuc.findUnique.mockResolvedValue(congThucMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.congThuc.update.mockResolvedValue({
        ...congThucMau,
        bieuThuc: 'diem_chuan * max(thuc_te / muc_tieu, 0)',
        phienBan: 2,
      });

      const bieuThucMoi = 'diem_chuan * max(thuc_te / muc_tieu, 0)';
      await service.update('ct-1', { bieuThuc: bieuThucMoi }, 'user-1');

      expect(mockPermission.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith(
        'user-1',
        QUYEN.CONG_THUC_SUA,
        'bp-1',
      );
      expect(mockBoTinh.kiemTraBieuThuc).toHaveBeenCalledWith(bieuThucMoi);
      expect(mockPrisma.congThuc.update).toHaveBeenCalledWith({
        where: { id: 'ct-1' },
        data: {
          bieuThuc: bieuThucMoi,
          phienBan: { increment: 1 },
        },
      });
    });

    it('giữ nguyên phienBan khi chỉ sửa ten', async () => {
      mockPrisma.congThuc.findUnique.mockResolvedValue(congThucMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.congThuc.update.mockResolvedValue({
        ...congThucMau,
        ten: 'Tên mới',
      });

      await service.update('ct-1', { ten: 'Tên mới' }, 'user-1');

      expect(mockBoTinh.kiemTraBieuThuc).not.toHaveBeenCalled();
      expect(mockPrisma.congThuc.update).toHaveBeenCalledWith({
        where: { id: 'ct-1' },
        data: {
          ten: 'Tên mới',
          phienBan: undefined,
        },
      });
    });
  });

  describe('remove', () => {
    it('chặn xóa khi công thức đang được dùng trong nhiemVu', async () => {
      mockPrisma.congThuc.findUnique.mockResolvedValue(congThucMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.nhiemVu.findFirst.mockResolvedValue({ id: 'nv-1' });
      mockPrisma.cauHinhKyBoPhan.findFirst.mockResolvedValue(null);

      await expect(service.remove('ct-1', 'user-1')).rejects.toThrow(
        BadRequestException,
      );
      expect(mockPrisma.congThuc.delete).not.toHaveBeenCalled();
    });

    it('chặn xóa khi công thức đang được dùng trong cauHinhKyBoPhan', async () => {
      mockPrisma.congThuc.findUnique.mockResolvedValue(congThucMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.nhiemVu.findFirst.mockResolvedValue(null);
      mockPrisma.cauHinhKyBoPhan.findFirst.mockResolvedValue({
        congThucKyId: 'ct-1',
      });

      await expect(service.remove('ct-1', 'user-1')).rejects.toThrow(
        BadRequestException,
      );
      expect(mockPrisma.congThuc.delete).not.toHaveBeenCalled();
    });

    it('xóa thành công khi không còn nơi nào sử dụng', async () => {
      mockPrisma.congThuc.findUnique.mockResolvedValue(congThucMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.nhiemVu.findFirst.mockResolvedValue(null);
      mockPrisma.cauHinhKyBoPhan.findFirst.mockResolvedValue(null);
      mockPrisma.congThuc.delete.mockResolvedValue(congThucMau);

      await service.remove('ct-1', 'user-1');

      expect(mockPrisma.congThuc.delete).toHaveBeenCalledWith({
        where: { id: 'ct-1' },
      });
    });

    it('ném NotFoundException khi không tìm thấy công thức', async () => {
      mockPrisma.congThuc.findUnique.mockResolvedValue(null);

      await expect(service.remove('khong-ton-tai', 'user-1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
