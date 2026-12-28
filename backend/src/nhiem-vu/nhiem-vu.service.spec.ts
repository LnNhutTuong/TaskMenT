import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { NhiemVuService } from './nhiem-vu.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PermissionService } from '../permission/permission.service.js';
import { BoTinhCongThucService } from '../cong-thuc/bo-tinh-cong-thuc.service.js';
import { CapApDungCongThuc } from '../generated/prisma/enums.js';
import { Prisma } from '../generated/prisma/client.js';
import { QUYEN } from '../permission/constants/quyen-han.constants.js';

describe('NhiemVuService', () => {
  let service: NhiemVuService;

  const mockPrisma = {
    boPhan: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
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
    chuyenBuoc: {
      findFirst: vi.fn(),
    },
    thanhVienBoPhan: {
      findFirst: vi.fn(),
    },
    nhiemVuNguoiThucHien: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    giaTriChiSo: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      createMany: vi.fn(),
    },
    kpiChot: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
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
    mockPrisma.giaTriChiSo.findMany.mockResolvedValue([]);
    mockPrisma.$transaction = vi.fn((cb: (tx: typeof mockPrisma) => unknown) =>
      cb(mockPrisma),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NhiemVuService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: PermissionService, useValue: mockPermission },
        { provide: BoTinhCongThucService, useValue: { trichXuatBien: vi.fn() } },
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

    it('chặn thêm nhiệm vụ con khi nhiệm vụ cha đã hoàn thành', async () => {
      mockPrisma.boPhan.findUnique.mockResolvedValue(boPhanMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.nhiemVu.findUnique.mockResolvedValue({
        id: 'nv-cha',
        buocQuyTrinh: { laBuocCuoi: true },
      });

      await expect(
        service.create(
          { tieuDe: 'Nhiệm vụ con', boPhanQuanLyId: 'bp-1', nhiemVuChaId: 'nv-cha' },
          'user-1',
        ),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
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

  describe('khóa nhiệm vụ đã hoàn thành', () => {
    const daXong = { laBuocCuoi: true };

    it('chặn sửa', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue({ ...nhiemVuMau, buocQuyTrinh: daXong });
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);

      await expect(
        service.update('nv-1', { tieuDe: 'Tên mới' }, 'user-1'),
      ).rejects.toThrow('không thể sửa hoặc ẩn');

      expect(mockPrisma.nhiemVu.update).not.toHaveBeenCalled();
    });

    it('chặn ẩn', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue({ ...nhiemVuMau, buocQuyTrinh: daXong });
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);

      await expect(
        service.update('nv-1', { coHieuLuc: false }, 'user-1'),
      ).rejects.toThrow('không thể sửa hoặc ẩn');

      expect(mockPrisma.nhiemVu.update).not.toHaveBeenCalled();
    });

    it('chặn xóa nhiệm vụ con khi cha đã hoàn thành', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue({ ...nhiemVuMau, nhiemVuCha: { buocQuyTrinh: daXong } });
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);

      await expect(service.remove('nv-1', 'user-1')).rejects.toThrow(
        'Nhiệm vụ cha đã hoàn thành',
      );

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

  describe('giaoNhiemVu', () => {
    const nhiemVuHoatDong = {
      ...nhiemVuMau,
      coHieuLuc: true,
      boPhanQuanLy: {
        id: 'bp-1',
        ngungHoatDong: false,
      },
    };

    const cayBoPhanMau = [
      { id: 'bp-bgh', boPhanChaId: null },
      { id: 'bp-khoa', boPhanChaId: 'bp-bgh' },
      { id: 'bp-phong', boPhanChaId: 'bp-bgh' },
      { id: 'bp-bo-mon', boPhanChaId: 'bp-khoa' },
    ];

    const setupHopLeSauHuongGiao = () => {
      mockPrisma.thanhVienBoPhan.findFirst.mockResolvedValue({
        nguoiDungId: 'user-nhan',
        boPhanId: expect.any(String),
      });
      mockPrisma.buocQuyTrinh.findFirst.mockResolvedValue({
        id: 'buoc-dau',
        laBuocDau: true,
      });
      mockPrisma.nhiemVuNguoiThucHien.create.mockResolvedValue({
        nhiemVuId: 'nv-1',
        nguoiDungId: 'user-nhan',
        boPhanId: 'bp-1',
        buocQuyTrinhId: 'buoc-dau',
        nguoiGiaoId: 'user-giao',
      });
    };

    it('ném NotFoundException khi nhiệm vụ không tồn tại', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue(null);

      await expect(
        service.giaoNhiemVu(
          'nv-khong-co',
          { nguoiDungId: 'user-nhan', boPhanId: 'bp-1' },
          'user-giao',
        ),
      ).rejects.toThrow(NotFoundException);

      expect(mockPermission.kiemTraQuyenTrongBoPhan).not.toHaveBeenCalled();
    });

    it('ném BadRequestException khi nhiệm vụ chưa có hiệu lực (coHieuLuc = false)', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue({
        ...nhiemVuHoatDong,
        coHieuLuc: false,
      });

      await expect(
        service.giaoNhiemVu(
          'nv-1',
          { nguoiDungId: 'user-nhan', boPhanId: 'bp-1' },
          'user-giao',
        ),
      ).rejects.toThrow(BadRequestException);

      expect(mockPermission.kiemTraQuyenTrongBoPhan).not.toHaveBeenCalled();
    });

    it('ném BadRequestException khi bộ phận quản lý nhiệm vụ đã ngưng hoạt động', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue({
        ...nhiemVuHoatDong,
        boPhanQuanLy: { id: 'bp-1', ngungHoatDong: true },
      });

      await expect(
        service.giaoNhiemVu(
          'nv-1',
          { nguoiDungId: 'user-nhan', boPhanId: 'bp-1' },
          'user-giao',
        ),
      ).rejects.toThrow(BadRequestException);

      expect(mockPermission.kiemTraQuyenTrongBoPhan).not.toHaveBeenCalled();
    });

    it('ném ForbiddenException khi không có quyền NHIEM_VU_GIAO tại bộ phận quản lý', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue(nhiemVuHoatDong);
      mockPermission.kiemTraQuyenTrongBoPhan.mockRejectedValue(
        new ForbiddenException('Bạn không có đủ thẩm quyền để thực hiện hành động này'),
      );

      await expect(
        service.giaoNhiemVu(
          'nv-1',
          { nguoiDungId: 'user-nhan', boPhanId: 'bp-1' },
          'user-giao',
        ),
      ).rejects.toThrow(ForbiddenException);

      expect(mockPermission.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith(
        'user-giao',
        QUYEN.NHIEM_VU_GIAO,
        'bp-1',
      );
      expect(mockPrisma.nhiemVuNguoiThucHien.create).not.toHaveBeenCalled();
    });

    it('ném NotFoundException khi bộ phận nhận không tồn tại hoặc đã ngưng hoạt động', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue(nhiemVuHoatDong);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.boPhan.findUnique.mockResolvedValue(null);

      await expect(
        service.giaoNhiemVu(
          'nv-1',
          { nguoiDungId: 'user-nhan', boPhanId: 'bp-ngung' },
          'user-giao',
        ),
      ).rejects.toThrow(NotFoundException);

      expect(mockPrisma.boPhan.findUnique).toHaveBeenCalledWith({
        where: { id: 'bp-ngung', ngungHoatDong: false },
      });
      expect(mockPrisma.nhiemVuNguoiThucHien.create).not.toHaveBeenCalled();
    });

    it('chặn giao thêm người khi nhiệm vụ đã hoàn thành', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue({
        ...nhiemVuHoatDong,
        buocQuyTrinh: { laBuocCuoi: true },
      });
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);

      await expect(
        service.giaoNhiemVu('nv-1', { nguoiDungId: 'user-nhan', boPhanId: 'bp-1' }, 'user-giao'),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.nhiemVuNguoiThucHien.create).not.toHaveBeenCalled();
    });

    it('giao nội bộ (cùng bộ phận quản lý) thành công', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue(nhiemVuHoatDong);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.boPhan.findUnique.mockResolvedValue({ id: 'bp-1', ngungHoatDong: false });
      setupHopLeSauHuongGiao();

      const result = await service.giaoNhiemVu(
        'nv-1',
        { nguoiDungId: 'user-nhan', boPhanId: 'bp-1' },
        'user-giao',
      );

      expect(mockPrisma.boPhan.findMany).not.toHaveBeenCalled();
      expect(mockPrisma.buocQuyTrinh.findFirst).toHaveBeenCalledWith({
        where: {
          quyTrinh: { boPhanId: 'bp-1' },
          laBuocDau: true,
        },
      });
      expect(mockPrisma.nhiemVuNguoiThucHien.create).toHaveBeenCalledWith({
        data: {
          nhiemVuId: 'nv-1',
          nguoiDungId: 'user-nhan',
          boPhanId: 'bp-1',
          buocQuyTrinhId: 'buoc-dau',
          nguoiGiaoId: 'user-giao',
        },
      });
      expect(result.nguoiDungId).toBe('user-nhan');
    });

    it('giao xuống 1 cấp (Ban Giám hiệu -> Khoa) thành công', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue({
        ...nhiemVuHoatDong,
        boPhanQuanLyId: 'bp-bgh',
        boPhanQuanLy: { id: 'bp-bgh', ngungHoatDong: false },
      });
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.boPhan.findUnique.mockResolvedValue({ id: 'bp-khoa', ngungHoatDong: false });
      mockPrisma.boPhan.findMany.mockResolvedValue(cayBoPhanMau);
      setupHopLeSauHuongGiao();

      await service.giaoNhiemVu(
        'nv-1',
        { nguoiDungId: 'user-nhan', boPhanId: 'bp-khoa' },
        'user-giao',
      );

      expect(mockPrisma.nhiemVuNguoiThucHien.create).toHaveBeenCalledWith({
        data: {
          nhiemVuId: 'nv-1',
          nguoiDungId: 'user-nhan',
          boPhanId: 'bp-khoa',
          buocQuyTrinhId: 'buoc-dau',
          nguoiGiaoId: 'user-giao',
        },
      });
    });

    it('giao xuống nhiều cấp (Ban Giám hiệu -> Khoa -> Bộ môn) thành công', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue({
        ...nhiemVuHoatDong,
        boPhanQuanLyId: 'bp-bgh',
        boPhanQuanLy: { id: 'bp-bgh', ngungHoatDong: false },
      });
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.boPhan.findUnique.mockResolvedValue({ id: 'bp-bo-mon', ngungHoatDong: false });
      mockPrisma.boPhan.findMany.mockResolvedValue(cayBoPhanMau);
      setupHopLeSauHuongGiao();

      await service.giaoNhiemVu(
        'nv-1',
        { nguoiDungId: 'user-nhan', boPhanId: 'bp-bo-mon' },
        'user-giao',
      );

      expect(mockPrisma.nhiemVuNguoiThucHien.create).toHaveBeenCalledWith({
        data: {
          nhiemVuId: 'nv-1',
          nguoiDungId: 'user-nhan',
          boPhanId: 'bp-bo-mon',
          buocQuyTrinhId: 'buoc-dau',
          nguoiGiaoId: 'user-giao',
        },
      });
    });

    it('từ chối giao sai hướng: giao lên bộ phận cha (Bộ môn -> Khoa)', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue({
        ...nhiemVuHoatDong,
        boPhanQuanLyId: 'bp-bo-mon',
        boPhanQuanLy: { id: 'bp-bo-mon', ngungHoatDong: false },
      });
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.boPhan.findUnique.mockResolvedValue({ id: 'bp-khoa', ngungHoatDong: false });
      mockPrisma.boPhan.findMany.mockResolvedValue(cayBoPhanMau);

      await expect(
        service.giaoNhiemVu(
          'nv-1',
          { nguoiDungId: 'user-nhan', boPhanId: 'bp-khoa' },
          'user-giao',
        ),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.thanhVienBoPhan.findFirst).not.toHaveBeenCalled();
      expect(mockPrisma.nhiemVuNguoiThucHien.create).not.toHaveBeenCalled();
    });

    it('từ chối giao sai hướng: giao ngang sang nhánh khác (Phòng -> Khoa)', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue({
        ...nhiemVuHoatDong,
        boPhanQuanLyId: 'bp-phong',
        boPhanQuanLy: { id: 'bp-phong', ngungHoatDong: false },
      });
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.boPhan.findUnique.mockResolvedValue({ id: 'bp-khoa', ngungHoatDong: false });
      mockPrisma.boPhan.findMany.mockResolvedValue(cayBoPhanMau);

      await expect(
        service.giaoNhiemVu(
          'nv-1',
          { nguoiDungId: 'user-nhan', boPhanId: 'bp-khoa' },
          'user-giao',
        ),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.thanhVienBoPhan.findFirst).not.toHaveBeenCalled();
      expect(mockPrisma.nhiemVuNguoiThucHien.create).not.toHaveBeenCalled();
    });

    it('từ chối khi người nhận không phải thành viên còn hiệu lực của bộ phận', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue(nhiemVuHoatDong);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.boPhan.findUnique.mockResolvedValue({ id: 'bp-1', ngungHoatDong: false });
      mockPrisma.thanhVienBoPhan.findFirst.mockResolvedValue(null);

      await expect(
        service.giaoNhiemVu(
          'nv-1',
          { nguoiDungId: 'user-ngoai', boPhanId: 'bp-1' },
          'user-giao',
        ),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.thanhVienBoPhan.findFirst).toHaveBeenCalledWith({
        where: {
          nguoiDungId: 'user-ngoai',
          boPhanId: 'bp-1',
          nguoiDung: { deletedAt: null },
          OR: [{ ngayKetThuc: null }, { ngayKetThuc: { gte: expect.any(Date) } }],
        },
      });
      expect(mockPrisma.nhiemVuNguoiThucHien.create).not.toHaveBeenCalled();
    });

    it('ném NotFoundException khi không tìm thấy bước đầu trong quy trình', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue(nhiemVuHoatDong);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.boPhan.findUnique.mockResolvedValue({ id: 'bp-1', ngungHoatDong: false });
      mockPrisma.thanhVienBoPhan.findFirst.mockResolvedValue({ nguoiDungId: 'user-nhan' });
      mockPrisma.buocQuyTrinh.findFirst.mockResolvedValue(null);

      await expect(
        service.giaoNhiemVu(
          'nv-1',
          { nguoiDungId: 'user-nhan', boPhanId: 'bp-1' },
          'user-giao',
        ),
      ).rejects.toThrow(NotFoundException);

      expect(mockPrisma.nhiemVuNguoiThucHien.create).not.toHaveBeenCalled();
    });
  });

  describe('goNguoiThucHien', () => {
    it('ném NotFoundException khi nhiệm vụ không tồn tại', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue(null);

      await expect(
        service.goNguoiThucHien('nv-khong-co', 'user-nhan', 'user-giao'),
      ).rejects.toThrow(NotFoundException);

      expect(mockPermission.kiemTraQuyenTrongBoPhan).not.toHaveBeenCalled();
    });

    it('ném ForbiddenException khi không có quyền NHIEM_VU_GIAO', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue(nhiemVuMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockRejectedValue(
        new ForbiddenException('Bạn không có đủ thẩm quyền để thực hiện hành động này'),
      );

      await expect(
        service.goNguoiThucHien('nv-1', 'user-nhan', 'user-giao'),
      ).rejects.toThrow(ForbiddenException);

      expect(mockPrisma.nhiemVuNguoiThucHien.delete).not.toHaveBeenCalled();
    });

    it('ném NotFoundException khi người dùng chưa được giao nhiệm vụ', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue(nhiemVuMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.nhiemVuNguoiThucHien.findUnique.mockResolvedValue(null);

      await expect(
        service.goNguoiThucHien('nv-1', 'user-nhan', 'user-giao'),
      ).rejects.toThrow(NotFoundException);

      expect(mockPrisma.nhiemVuNguoiThucHien.delete).not.toHaveBeenCalled();
    });

    it('chặn gỡ khi người thực hiện đã chốt KPI', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue(nhiemVuMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.nhiemVuNguoiThucHien.findUnique.mockResolvedValue({
        nhiemVuId: 'nv-1',
        nguoiDungId: 'user-nhan',
      });
      mockPrisma.kpiChot.findUnique.mockResolvedValue({ id: 'kpi-1' });

      await expect(
        service.goNguoiThucHien('nv-1', 'user-nhan', 'user-giao'),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.nhiemVuNguoiThucHien.delete).not.toHaveBeenCalled();
    });

    it('chặn gỡ khi nhiệm vụ đã hoàn thành', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue({
        ...nhiemVuMau,
        buocQuyTrinh: { laBuocCuoi: true },
      });
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);

      await expect(
        service.goNguoiThucHien('nv-1', 'user-nhan', 'user-giao'),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.nhiemVuNguoiThucHien.delete).not.toHaveBeenCalled();
    });

    it('gỡ người thực hiện thành công khi hợp lệ', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue(nhiemVuMau);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.nhiemVuNguoiThucHien.findUnique.mockResolvedValue({
        nhiemVuId: 'nv-1',
        nguoiDungId: 'user-nhan',
      });
      mockPrisma.kpiChot.findUnique.mockResolvedValue(null);
      mockPrisma.nhiemVuNguoiThucHien.delete.mockResolvedValue({
        nhiemVuId: 'nv-1',
        nguoiDungId: 'user-nhan',
      });

      const result = await service.goNguoiThucHien('nv-1', 'user-nhan', 'user-giao');

      expect(mockPrisma.nhiemVuNguoiThucHien.delete).toHaveBeenCalledWith({
        where: {
          nhiemVuId_nguoiDungId: { nhiemVuId: 'nv-1', nguoiDungId: 'user-nhan' },
        },
      });
      expect(result).toEqual({ nhiemVuId: 'nv-1', nguoiDungId: 'user-nhan' });
    });
  });

  describe('doiTrangThaiCaNhan', () => {
    const cacBuoc = [
      { id: 'buoc-todo', quyTrinhId: 'qt-1', laBuocCuoi: false, thuTu: 0 },
      { id: 'buoc-dang-lam', quyTrinhId: 'qt-1', laBuocCuoi: false, thuTu: 1 },
      { id: 'buoc-xong', quyTrinhId: 'qt-1', laBuocCuoi: true, thuTu: 2 },
    ];

    // Không có cạnh todo -> xong: không được nhảy cóc
    const cacCanh = [
      { tuBuocId: 'buoc-todo', denBuocId: 'buoc-dang-lam' },
      { tuBuocId: 'buoc-dang-lam', denBuocId: 'buoc-xong' },
      { tuBuocId: 'buoc-xong', denBuocId: 'buoc-dang-lam' },
    ];

    const timBuoc = (id: string) => cacBuoc.find((b) => b.id === id) ?? null;

    const setup = (buocCaNhanId: string, buocTongId = 'buoc-todo') => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue({
        ...nhiemVuMau,
        coHieuLuc: true,
        buocQuyTrinhId: buocTongId,
        buocQuyTrinh: timBuoc(buocTongId),
      });
      mockPrisma.nhiemVuNguoiThucHien.findUnique.mockResolvedValue({
        nhiemVuId: 'nv-1',
        nguoiDungId: 'user-1',
        buocQuyTrinhId: buocCaNhanId,
      });
      mockPrisma.quyTrinh.findUnique.mockResolvedValue({
        id: 'qt-1',
        boPhanId: 'bp-1',
      });
      mockPrisma.kpiChot.findUnique.mockResolvedValue(null);
      mockPrisma.buocQuyTrinh.findFirst.mockImplementation(({ where }) =>
        Promise.resolve(timBuoc(where.id)),
      );
      mockPrisma.chuyenBuoc.findFirst.mockImplementation(({ where }) =>
        Promise.resolve(
          cacCanh.find(
            (c) =>
              c.tuBuocId === where.tuBuocId && c.denBuocId === where.denBuocId,
          ) ?? null,
        ),
      );
      mockPrisma.nhiemVuNguoiThucHien.update.mockImplementation(({ data }) =>
        Promise.resolve({ nhiemVuId: 'nv-1', nguoiDungId: 'user-1', ...data }),
      );
    };

    it('đổi trạng thái hợp lệ theo ChuyenBuoc, chưa tới bước cuối thì ngayHoanThanh là null', async () => {
      setup('buoc-todo');

      const result = await service.doiTrangThaiCaNhan(
        'nv-1',
        { buocQuyTrinhId: 'buoc-dang-lam' },
        'user-1',
      );

      expect(mockPrisma.chuyenBuoc.findFirst).toHaveBeenCalledWith({
        where: {
          quyTrinhId: 'qt-1',
          tuBuocId: 'buoc-todo',
          denBuocId: 'buoc-dang-lam',
        },
      });
      expect(mockPrisma.nhiemVuNguoiThucHien.update).toHaveBeenCalledWith({
        where: {
          nhiemVuId_nguoiDungId: { nhiemVuId: 'nv-1', nguoiDungId: 'user-1' },
        },
        data: { buocQuyTrinhId: 'buoc-dang-lam', ngayHoanThanh: null },
      });
      expect(mockPrisma.nhiemVu.update).not.toHaveBeenCalled();
      expect(result.buocQuyTrinhId).toBe('buoc-dang-lam');
    });

    it('set ngayHoanThanh khi vào bước cuối và không tự đổi trạng thái tổng', async () => {
      setup('buoc-dang-lam');

      await service.doiTrangThaiCaNhan(
        'nv-1',
        { buocQuyTrinhId: 'buoc-xong' },
        'user-1',
      );

      expect(mockPrisma.nhiemVuNguoiThucHien.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            buocQuyTrinhId: 'buoc-xong',
            ngayHoanThanh: expect.any(Date),
          },
        }),
      );
      expect(mockPrisma.nhiemVu.update).not.toHaveBeenCalled();
    });

    it('reset ngayHoanThanh về null khi lùi khỏi bước cuối', async () => {
      setup('buoc-xong');

      await service.doiTrangThaiCaNhan(
        'nv-1',
        { buocQuyTrinhId: 'buoc-dang-lam' },
        'user-1',
      );

      expect(mockPrisma.nhiemVuNguoiThucHien.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { buocQuyTrinhId: 'buoc-dang-lam', ngayHoanThanh: null },
        }),
      );
      expect(mockPrisma.nhiemVu.update).not.toHaveBeenCalled();
    });

    it('chặn đổi trạng thái khi nhiệm vụ đã được xác nhận hoàn thành', async () => {
      setup('buoc-xong', 'buoc-xong');

      await expect(
        service.doiTrangThaiCaNhan('nv-1', { buocQuyTrinhId: 'buoc-dang-lam' }, 'user-1'),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.nhiemVuNguoiThucHien.update).not.toHaveBeenCalled();
      expect(mockPrisma.nhiemVu.update).not.toHaveBeenCalled();
    });

    it('ném ForbiddenException khi không phải người thực hiện', async () => {
      setup('buoc-todo');
      mockPrisma.nhiemVuNguoiThucHien.findUnique.mockResolvedValue(null);

      await expect(
        service.doiTrangThaiCaNhan(
          'nv-1',
          { buocQuyTrinhId: 'buoc-dang-lam' },
          'user-ngoai',
        ),
      ).rejects.toThrow(ForbiddenException);

      expect(mockPrisma.nhiemVuNguoiThucHien.findUnique).toHaveBeenCalledWith({
        where: {
          nhiemVuId_nguoiDungId: {
            nhiemVuId: 'nv-1',
            nguoiDungId: 'user-ngoai',
          },
        },
      });
      expect(mockPrisma.nhiemVuNguoiThucHien.update).not.toHaveBeenCalled();
    });

    it('ném BadRequestException khi chuyển bước không có cạnh trong ChuyenBuoc', async () => {
      setup('buoc-todo');

      await expect(
        service.doiTrangThaiCaNhan(
          'nv-1',
          { buocQuyTrinhId: 'buoc-xong' },
          'user-1',
        ),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.chuyenBuoc.findFirst).toHaveBeenCalledWith({
        where: {
          quyTrinhId: 'qt-1',
          tuBuocId: 'buoc-todo',
          denBuocId: 'buoc-xong',
        },
      });
      expect(mockPrisma.nhiemVuNguoiThucHien.update).not.toHaveBeenCalled();
    });
  });

  describe('xacNhanHoanThanh', () => {
    const nguoiThucHien = (nguoiDungId: string, laBuocCuoi: boolean) => ({
      nhiemVuId: 'nv-1',
      nguoiDungId,
      buocQuyTrinh: {
        id: laBuocCuoi ? 'buoc-xong' : 'buoc-dang-lam',
        laBuocCuoi,
      },
    });

    const setup = (
      danhSach: ReturnType<typeof nguoiThucHien>[],
      nhiemVuCon: { buocQuyTrinh: { laBuocCuoi: boolean } }[] = [],
    ) => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValue({
        ...nhiemVuMau,
        coHieuLuc: true,
        nguoiThucHien: danhSach,
        nhiemVuCon,
      });
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.buocQuyTrinh.findFirst.mockResolvedValue({
        id: 'buoc-xong',
        laBuocCuoi: true,
      });
      mockPrisma.nhiemVu.update.mockResolvedValue({
        ...nhiemVuMau,
        buocQuyTrinhId: 'buoc-xong',
      });
    };

    it('ném BadRequestException khi còn 1 người chưa đạt bước cuối', async () => {
      setup([nguoiThucHien('user-1', true), nguoiThucHien('user-2', false)]);

      await expect(
        service.xacNhanHoanThanh('nv-1', 'user-quan-ly'),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.nhiemVu.update).not.toHaveBeenCalled();
    });

    it('ném ForbiddenException khi thiếu quyền NHIEM_VU_SUA dù mọi người đã xong', async () => {
      setup([nguoiThucHien('user-1', true), nguoiThucHien('user-2', true)]);
      mockPermission.kiemTraQuyenTrongBoPhan.mockRejectedValue(
        new ForbiddenException('Bạn không có đủ thẩm quyền để thực hiện hành động này'),
      );

      await expect(
        service.xacNhanHoanThanh('nv-1', 'user-1'),
      ).rejects.toThrow(ForbiddenException);

      expect(mockPermission.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith(
        'user-1',
        QUYEN.NHIEM_VU_SUA,
        'bp-1',
      );
      expect(mockPrisma.nhiemVu.update).not.toHaveBeenCalled();
    });

    it('tính cả nhiệm vụ con đang ẩn khi kiểm tra', async () => {
      setup([nguoiThucHien('user-1', true)], [{ buocQuyTrinh: { laBuocCuoi: false } }]);

      await expect(
        service.xacNhanHoanThanh('nv-1', 'user-quan-ly'),
      ).rejects.toThrow(BadRequestException);

      const [{ include }] = mockPrisma.nhiemVu.findUnique.mock.calls[0];
      expect(include.nhiemVuCon.where).toEqual({ deletedAt: null });
    });

    it('chặn xác nhận khi còn nhiệm vụ con chưa hoàn thành', async () => {
      setup([nguoiThucHien('user-1', true)], [{ buocQuyTrinh: { laBuocCuoi: false } }]);

      await expect(
        service.xacNhanHoanThanh('nv-1', 'user-quan-ly'),
      ).rejects.toThrow(BadRequestException);

      expect(mockPrisma.nhiemVu.update).not.toHaveBeenCalled();
    });

    it('chuyển nhiệm vụ sang bước cuối khi mọi người đều ở bước cuối', async () => {
      setup([nguoiThucHien('user-1', true), nguoiThucHien('user-2', true)]);

      const result = await service.xacNhanHoanThanh('nv-1', 'user-quan-ly');

      expect(mockPermission.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith(
        'user-quan-ly',
        QUYEN.NHIEM_VU_SUA,
        'bp-1',
      );
      expect(mockPrisma.buocQuyTrinh.findFirst).toHaveBeenCalledWith({
        where: { quyTrinh: { boPhanId: 'bp-1' }, laBuocCuoi: true },
      });
      expect(mockPrisma.nhiemVu.update).toHaveBeenCalledWith({
        where: { id: 'nv-1' },
        data: { buocQuyTrinhId: 'buoc-xong' },
      });
      expect(result.buocQuyTrinhId).toBe('buoc-xong');
    });
  });
});
