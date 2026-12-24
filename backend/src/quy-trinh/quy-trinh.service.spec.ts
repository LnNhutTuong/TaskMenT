import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { QuyTrinhService } from './quy-trinh.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PermissionService } from '../permission/permission.service.js';
import { QUYEN } from '../permission/constants/quyen-han.constants.js';

describe('QuyTrinhService', () => {
  let service: QuyTrinhService;

  const txMock = {
    buocQuyTrinh: {
      updateMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    quyTrinh: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    chuyenBuoc: {
      createMany: vi.fn(),
    },
  };

  const mockPrisma = {
    $transaction: vi.fn(async (cb: (tx: typeof txMock) => Promise<unknown>) =>
      cb(txMock),
    ),
    boPhan: {
      findUnique: vi.fn(),
    },
    quyTrinh: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    buocQuyTrinh: {
      findFirst: vi.fn(),
      delete: vi.fn(),
    },
    chuyenBuoc: {
      findUnique: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
    },
    nhiemVu: {
      findFirst: vi.fn(),
    },
    nhiemVuNguoiThucHien: {
      findFirst: vi.fn(),
    },
  };

  const mockPermission = {
    laAdmin: vi.fn(),
    kiemTraQuyenTrongBoPhan: vi.fn(),
    coQuyenToanHeThong: vi.fn(),
  };

  const quyTrinhBoPhan = {
    id: 'qt-1',
    ten: 'Quy trình Khoa CNTT',
    moTa: null,
    boPhanId: 'bp-1',
  };

  const quyTrinhMau = {
    id: 'qt-mau',
    ten: 'Quy trình mẫu',
    moTa: null,
    boPhanId: null,
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuyTrinhService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: PermissionService, useValue: mockPermission },
      ],
    }).compile();

    service = module.get<QuyTrinhService>(QuyTrinhService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('phân quyền quy trình mẫu', () => {
    it('chặn người không phải ADMIN sửa quy trình mẫu', async () => {
      mockPrisma.quyTrinh.findUnique.mockResolvedValue(quyTrinhMau);
      mockPermission.laAdmin.mockResolvedValue(false);

      await expect(
        service.update('qt-mau', { ten: 'Tên mới' }, 'user-1'),
      ).rejects.toThrow(ForbiddenException);
      expect(mockPrisma.quyTrinh.update).not.toHaveBeenCalled();
    });

    it('cho phép ADMIN sửa quy trình mẫu', async () => {
      mockPrisma.quyTrinh.findUnique.mockResolvedValue(quyTrinhMau);
      mockPermission.laAdmin.mockResolvedValue(true);
      mockPrisma.quyTrinh.update.mockResolvedValue({
        ...quyTrinhMau,
        ten: 'Tên mới',
      });

      await service.update('qt-mau', { ten: 'Tên mới' }, 'admin-1');

      expect(mockPrisma.quyTrinh.update).toHaveBeenCalledWith({
        where: { id: 'qt-mau' },
        data: { ten: 'Tên mới' },
      });
    });
  });

  describe('themBuoc & suaBuoc', () => {
    it('bỏ cờ laBuocDau ở bước cũ khi thêm bước đầu mới', async () => {
      mockPrisma.quyTrinh.findUnique.mockResolvedValue(quyTrinhBoPhan);
      mockPermission.laAdmin.mockResolvedValue(false);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      txMock.buocQuyTrinh.create.mockResolvedValue({
        id: 'b-new',
        ten: 'MOI',
        laBuocDau: true,
      });

      await service.themBuoc(
        'qt-1',
        { ten: 'MOI', nhan: 'Mới', laBuocDau: true },
        'user-1',
      );

      expect(mockPermission.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith(
        'user-1',
        QUYEN.QUY_TRINH_TAO,
        'bp-1',
      );
      expect(txMock.buocQuyTrinh.updateMany).toHaveBeenCalledWith({
        where: { quyTrinhId: 'qt-1', laBuocDau: true },
        data: { laBuocDau: false },
      });
      expect(txMock.buocQuyTrinh.create).toHaveBeenCalled();
    });

    it('ném ConflictException khi trùng tên bước (P2002)', async () => {
      mockPrisma.quyTrinh.findUnique.mockResolvedValue(quyTrinhBoPhan);
      mockPermission.laAdmin.mockResolvedValue(false);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      txMock.buocQuyTrinh.create.mockRejectedValue({ code: 'P2002' });

      await expect(
        service.themBuoc('qt-1', { ten: 'CHUA_LAM', nhan: 'Chưa làm' }, 'user-1'),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('xoaBuoc', () => {
    it('chặn xóa bước đang được dùng trong nhiệm vụ', async () => {
      mockPrisma.quyTrinh.findUnique.mockResolvedValue(quyTrinhBoPhan);
      mockPermission.laAdmin.mockResolvedValue(false);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.buocQuyTrinh.findFirst.mockResolvedValue({
        id: 'b-1',
        quyTrinhId: 'qt-1',
        laBuocDau: false,
      });
      mockPrisma.nhiemVu.findFirst.mockResolvedValue({ id: 'nv-1' });
      mockPrisma.nhiemVuNguoiThucHien.findFirst.mockResolvedValue(null);

      await expect(service.xoaBuoc('qt-1', 'b-1', 'user-1')).rejects.toThrow(
        BadRequestException,
      );
      expect(mockPrisma.buocQuyTrinh.delete).not.toHaveBeenCalled();
    });

    it('chặn xóa bước đầu', async () => {
      mockPrisma.quyTrinh.findUnique.mockResolvedValue(quyTrinhBoPhan);
      mockPermission.laAdmin.mockResolvedValue(false);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.buocQuyTrinh.findFirst.mockResolvedValue({
        id: 'b-1',
        quyTrinhId: 'qt-1',
        laBuocDau: true,
      });
      mockPrisma.nhiemVu.findFirst.mockResolvedValue(null);
      mockPrisma.nhiemVuNguoiThucHien.findFirst.mockResolvedValue(null);

      await expect(service.xoaBuoc('qt-1', 'b-1', 'user-1')).rejects.toThrow(
        BadRequestException,
      );
      expect(mockPrisma.buocQuyTrinh.delete).not.toHaveBeenCalled();
    });
  });

  describe('themChuyenbuoc', () => {
    it('chặn bước nguồn trùng bước đích', async () => {
      mockPrisma.quyTrinh.findUnique.mockResolvedValue(quyTrinhBoPhan);
      mockPermission.laAdmin.mockResolvedValue(false);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);

      await expect(
        service.themChuyenbuoc(
          'qt-1',
          { tuBuocId: 'b-1', denBuocId: 'b-1' },
          'user-1',
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('chặn nối bước không thuộc quy trình', async () => {
      mockPrisma.quyTrinh.findUnique.mockResolvedValue(quyTrinhBoPhan);
      mockPermission.laAdmin.mockResolvedValue(false);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.buocQuyTrinh.findFirst
        .mockResolvedValueOnce({ id: 'b-1', quyTrinhId: 'qt-1' })
        .mockResolvedValueOnce(null);

      await expect(
        service.themChuyenbuoc(
          'qt-1',
          { tuBuocId: 'b-1', denBuocId: 'b-quy-trinh-khac' },
          'user-1',
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('tạo chuyển bước thành công khi cả 2 bước thuộc cùng quy trình', async () => {
      mockPrisma.quyTrinh.findUnique.mockResolvedValue(quyTrinhBoPhan);
      mockPermission.laAdmin.mockResolvedValue(false);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.buocQuyTrinh.findFirst
        .mockResolvedValueOnce({ id: 'b-1', quyTrinhId: 'qt-1' })
        .mockResolvedValueOnce({ id: 'b-2', quyTrinhId: 'qt-1' });
      mockPrisma.chuyenBuoc.create.mockResolvedValue({
        id: 'cb-1',
        quyTrinhId: 'qt-1',
        tuBuocId: 'b-1',
        denBuocId: 'b-2',
        nhan: 'Bắt đầu',
      });

      const ketQua = await service.themChuyenbuoc(
        'qt-1',
        { tuBuocId: 'b-1', denBuocId: 'b-2', nhan: 'Bắt đầu' },
        'user-1',
      );

      expect(ketQua.id).toBe('cb-1');
    });
  });
});
