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
import { CapApDungCongThuc, TrangThaiVanBan } from '../generated/prisma/enums.js';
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
    ketQuaChinh: { findUnique: vi.fn() },
    vanBan: { findUnique: vi.fn() },
    nhiemVuKetQuaChinh: { create: vi.fn(), delete: vi.fn() },
    vanBanNhiemVu: { create: vi.fn(), delete: vi.fn() },
    $transaction: vi.fn(),
  };

  const mockPermission = {
    laAdmin: vi.fn(),
    coQuyenTrongBoPhan: vi.fn(),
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

  describe('Liên kết nhiệm vụ với KR và văn bản', () => {
    const nhiemVuId = nhiemVuMau.id;
    const userId = 'user-1';
    const ketQuaChinhId = 'kr-1';
    const vanBanId = 'vb-1';
    const nhiemVu = {
      ...nhiemVuMau,
      coHieuLuc: true,
      buocQuyTrinh: { laBuocCuoi: false },
    };
    const kr = { id: ketQuaChinhId, mucTieu: { boPhanId: boPhanMau.id } };
    const vanBan = { id: vanBanId, boPhanQuanLyId: 'bp-2', trangThai: TrangThaiVanBan.CON_HIEU_LUC };
    const ganKR = () => service.lienKetKetQuaChinh(nhiemVuId, { ketQuaChinhId }, userId);
    const ganVanBan = () => service.lienKetVanBan(nhiemVuId, { vanBanId }, userId);
    const loiPrisma = (code: string) =>
      new Prisma.PrismaClientKnownRequestError('Lỗi Prisma', { code, clientVersion: '7.10.0' });

    beforeEach(() => {
      vi.resetAllMocks();
      mockPrisma.nhiemVu.findUnique.mockResolvedValue(nhiemVu);
      mockPrisma.ketQuaChinh.findUnique.mockResolvedValue(kr);
      mockPrisma.vanBan.findUnique.mockResolvedValue(vanBan);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPermission.coQuyenTrongBoPhan.mockResolvedValue(true);
    });

    describe.each([
      {
        ten: 'KR',
        quyen: QUYEN.NHIEM_VU_LIEN_KET_OKR,
        bangNoi: mockPrisma.nhiemVuKetQuaChinh,
        lienKet: { nhiemVuId, ketQuaChinhId },
        khoa: 'nhiemVuId_ketQuaChinhId',
        gan: ganKR,
        go: () => service.goKetQuaChinh(nhiemVuId, ketQuaChinhId, userId),
      },
      {
        ten: 'văn bản',
        quyen: QUYEN.NHIEM_VU_SUA,
        bangNoi: mockPrisma.vanBanNhiemVu,
        lienKet: { nhiemVuId, vanBanId },
        khoa: 'vanBanId_nhiemVuId',
        gan: ganVanBan,
        go: () => service.goVanBan(nhiemVuId, vanBanId, userId),
      },
    ])('$ten', ({ quyen, bangNoi, lienKet, khoa, gan, go }) => {
      beforeEach(() => {
        bangNoi.create.mockResolvedValue(lienKet);
        bangNoi.delete.mockResolvedValue(lienKet);
      });

      it('gắn đúng cặp ID vào bảng nối', async () => {
        await expect(gan()).resolves.toEqual(lienKet);
        expect(bangNoi.create).toHaveBeenCalledWith({ data: lienKet });
      });

      it('gỡ đúng một liên kết theo khóa ghép', async () => {
        await expect(go()).resolves.toEqual(lienKet);
        expect(bangNoi.delete).toHaveBeenCalledWith({
          where: expect.objectContaining({ [khoa]: lienKet }),
        });
      });

      it('báo xung đột khi gắn trùng', async () => {
        bangNoi.create.mockRejectedValueOnce(loiPrisma('P2002'));
        await expect(gan()).rejects.toThrow(ConflictException);
      });

      it('trả 404 khi liên kết đã bị gỡ trước lúc xóa', async () => {
        bangNoi.delete.mockRejectedValueOnce(loiPrisma('P2025'));
        await expect(go()).rejects.toThrow(NotFoundException);
      });

      it('không nuốt lỗi ghi dữ liệu ngoài dự kiến', async () => {
        const loi = new Error('Mất kết nối');
        bangNoi.create.mockRejectedValueOnce(loi);
        await expect(gan()).rejects.toBe(loi);
      });

      describe.each([
        { ten: 'gắn', thucHien: gan, ghi: bangNoi.create },
        { ten: 'gỡ', thucHien: go, ghi: bangNoi.delete },
      ])('$ten', ({ thucHien, ghi }) => {
        it('chỉ tìm nhiệm vụ chưa xóa thuộc bộ phận đang hoạt động', async () => {
          mockPrisma.nhiemVu.findUnique.mockResolvedValueOnce(null);
          await expect(thucHien()).rejects.toThrow(NotFoundException);
          expect(mockPrisma.nhiemVu.findUnique.mock.calls[0][0].where).toMatchObject({
            id: nhiemVuId, deletedAt: null, boPhanQuanLy: { ngungHoatDong: false },
          });
          expect(ghi).not.toHaveBeenCalled();
        });

        it('chặn khi thiếu quyền tại bộ phận quản lý nhiệm vụ', async () => {
          mockPermission.coQuyenTrongBoPhan.mockResolvedValue(false);
          mockPermission.kiemTraQuyenTrongBoPhan.mockRejectedValue(new ForbiddenException());
          await expect(thucHien()).rejects.toThrow(ForbiddenException);
          expect(mockPermission.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith(userId, quyen, boPhanMau.id);
          expect(ghi).not.toHaveBeenCalled();
        });

        it.each([
          { lyDo: 'chưa có hiệu lực', thayDoi: { coHieuLuc: false } },
          { lyDo: 'đã hoàn thành', thayDoi: { buocQuyTrinh: { laBuocCuoi: true } } },
        ])('chặn khi nhiệm vụ $lyDo', async ({ thayDoi }) => {
          mockPrisma.nhiemVu.findUnique.mockResolvedValueOnce({ ...nhiemVu, ...thayDoi });
          await expect(thucHien()).rejects.toThrow(BadRequestException);
          expect(ghi).not.toHaveBeenCalled();
        });
      });
    });

    it('cần thêm quyền xem KR dù đã có quyền liên kết OKR', async () => {
      mockPermission.kiemTraQuyenTrongBoPhan
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new ForbiddenException());
      await expect(ganKR()).rejects.toThrow(ForbiddenException);
      expect(mockPermission.kiemTraQuyenTrongBoPhan).toHaveBeenNthCalledWith(
        2, userId, QUYEN.KET_QUA_CHINH_XEM, boPhanMau.id,
      );
      expect(mockPrisma.nhiemVuKetQuaChinh.create).not.toHaveBeenCalled();
    });

    it('loại KR không tồn tại hoặc có mục tiêu đã xóa mềm', async () => {
      mockPrisma.ketQuaChinh.findUnique.mockResolvedValueOnce(null);
      await expect(ganKR()).rejects.toThrow(NotFoundException);
      expect(mockPrisma.ketQuaChinh.findUnique.mock.calls[0][0].where).toMatchObject({
        id: ketQuaChinhId, mucTieu: { deletedAt: null },
      });
      expect(mockPrisma.nhiemVuKetQuaChinh.create).not.toHaveBeenCalled();
    });

    it('không cho gắn KR của bộ phận khác', async () => {
      mockPrisma.ketQuaChinh.findUnique.mockResolvedValueOnce({
        ...kr, mucTieu: { boPhanId: 'bp-2' },
      });
      await expect(ganKR()).rejects.toThrow(BadRequestException);
      expect(mockPrisma.nhiemVuKetQuaChinh.create).not.toHaveBeenCalled();
    });

    it('cho chọn văn bản còn hiệu lực của bộ phận khác', async () => {
      mockPrisma.vanBanNhiemVu.create.mockResolvedValueOnce({ nhiemVuId, vanBanId });
      await ganVanBan();
      const [{ where }] = mockPrisma.vanBan.findUnique.mock.calls[0];
      expect(where.id).toBe(vanBanId);
      expect(where).not.toHaveProperty('boPhanQuanLyId');
      expect(mockPrisma.vanBanNhiemVu.create).toHaveBeenCalledOnce();
    });

    it.each([
      { ten: 'không tồn tại', banGhi: null, loi: NotFoundException },
      { ten: 'đã ẩn', banGhi: { ...vanBan, trangThai: TrangThaiVanBan.DA_AN }, loi: NotFoundException },
      { ten: 'hết hiệu lực', banGhi: { ...vanBan, trangThai: TrangThaiVanBan.HET_HIEU_LUC }, loi: BadRequestException },
    ])('không cho gắn văn bản $ten', async ({ banGhi, loi }) => {
      mockPrisma.vanBan.findUnique.mockImplementationOnce(async ({ where }) =>
        where.trangThai === TrangThaiVanBan.CON_HIEU_LUC ? null : banGhi,
      );
      await expect(ganVanBan()).rejects.toThrow(loi);
      expect(mockPrisma.vanBanNhiemVu.create).not.toHaveBeenCalled();
    });

    it('gỡ được văn bản hết hiệu lực nhưng vẫn loại văn bản đã ẩn', async () => {
      mockPrisma.vanBanNhiemVu.delete.mockResolvedValue({ nhiemVuId, vanBanId });
      await expect(service.goVanBan(nhiemVuId, vanBanId, userId)).resolves.toEqual({
        nhiemVuId, vanBanId,
      });
      expect(mockPrisma.vanBanNhiemVu.delete.mock.calls[0][0].where.vanBan).toEqual({
        trangThai: { not: TrangThaiVanBan.DA_AN },
      });
    });
  });

  describe('findOne - hiển thị các liên kết', () => {
    const chiTiet = { ...nhiemVuMau, nguoiThucHien: [], ketQuaChinh: [], vanBan: [] };
    const xem = () => service.findOne(nhiemVuMau.id, 'user-1');

    beforeEach(() => {
      mockPermission.laAdmin.mockResolvedValue(false);
      mockPermission.layBoPhanCoQuyen.mockResolvedValue([]);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
      mockPrisma.boPhan.findUnique.mockResolvedValue(boPhanMau);
      mockPrisma.nhiemVu.findUnique.mockResolvedValue(chiTiet);
    });

    it('trả hai mảng rỗng khi chưa có liên kết', async () => {
      await expect(xem()).resolves.toMatchObject({ ketQuaChinh: [], vanBan: [] });
      expect(mockPermission.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith(
        'user-1', QUYEN.NHIEM_VU_XEM, boPhanMau.id,
      );
    });

    it('trả danh sách phẳng, giữ văn bản hết hiệu lực và lọc đúng quyền từng bộ phận', async () => {
      const kr = { id: 'kr-1', tieuDe: 'Tổ chức hội thảo' };
      const vanBan = { id: 'vb-1', trangThai: TrangThaiVanBan.HET_HIEU_LUC };
      mockPermission.layBoPhanCoQuyen.mockImplementation(async (_, quyen) =>
        quyen === QUYEN.KET_QUA_CHINH_XEM ? ['bp-1'] : ['bp-2'],
      );
      mockPrisma.nhiemVu.findUnique.mockResolvedValueOnce({
        ...chiTiet, ketQuaChinh: [{ ketQuaChinh: kr }], vanBan: [{ vanBan }],
      });

      await expect(xem()).resolves.toMatchObject({ ketQuaChinh: [kr], vanBan: [vanBan] });
      const [{ include }] = mockPrisma.nhiemVu.findUnique.mock.calls[0];
      expect(include.ketQuaChinh.where).toEqual({
        ketQuaChinh: { mucTieu: { deletedAt: null, boPhanId: { in: ['bp-1'] } } },
      });
      expect(include.vanBan.where).toEqual({
        vanBan: {
          OR: [
            { trangThai: { not: TrangThaiVanBan.DA_AN } },
            { boPhanQuanLyId: { in: ['bp-2'] } },
          ],
        },
      });
    });

    it('người được giao xem được nhiệm vụ nhưng vẫn chịu giới hạn xem KR và văn bản ẩn', async () => {
      mockPrisma.nhiemVu.findUnique.mockResolvedValueOnce({
        ...chiTiet, nguoiThucHien: [{ nguoiDung: { id: 'user-1' }, boPhan: { id: 'bp-1' } }],
      });
      await xem();
      expect(mockPermission.kiemTraQuyenTrongBoPhan).not.toHaveBeenCalled();
      const [{ include }] = mockPrisma.nhiemVu.findUnique.mock.calls[0];
      expect(include.ketQuaChinh.where.ketQuaChinh.mucTieu.boPhanId).toEqual({ in: [] });
      expect(include.vanBan.where.vanBan.OR).toContainEqual({ boPhanQuanLyId: { in: [] } });
    });

    it('ADMIN xem mọi bộ phận nhưng vẫn loại mục tiêu đã xóa mềm', async () => {
      mockPermission.laAdmin.mockResolvedValueOnce(true);
      await xem();
      expect(mockPermission.layBoPhanCoQuyen).not.toHaveBeenCalled();
      const [{ include }] = mockPrisma.nhiemVu.findUnique.mock.calls[0];
      expect(include.ketQuaChinh.where).toEqual({ ketQuaChinh: { mucTieu: { deletedAt: null } } });
      expect(include.vanBan.where).toEqual({});
    });

    it('từ chối người ngoài không có quyền xem nhiệm vụ', async () => {
      mockPermission.kiemTraQuyenTrongBoPhan.mockRejectedValueOnce(new ForbiddenException());
      await expect(xem()).rejects.toThrow(ForbiddenException);
    });
  });

  describe('Nhập chỉ số theo thứ bậc', () => {
    // bp-1 có bộ phận cha bp-cha; bp-goc là bộ phận gốc
    const capBac: Record<string, string> = {
      'gv:bp-1': 'THANH_VIEN',
      'pho:bp-1': 'PHO',
      'truong:bp-1': 'TRUONG',
      'truong-cha:bp-cha': 'TRUONG',
      'hieu-truong:bp-goc': 'TRUONG',
    };

    const kiemTra = (nguoiNhap: string, nguoiDuocNhap: string, boPhanId = 'bp-1') =>
      service['kiemTraCapNhapChiSo'](nguoiNhap, nguoiDuocNhap, boPhanId);

    beforeEach(() => {
      mockPrisma.thanhVienBoPhan.findFirst.mockImplementation(({ where }) => {
        const cap = capBac[`${where.nguoiDungId}:${where.boPhanId}`];
        const dung = cap && (!where.capBac || where.capBac === cap);
        return Promise.resolve(dung ? { capBac: cap } : null);
      });
      mockPrisma.boPhan.findUnique.mockImplementation(({ where }) =>
        Promise.resolve({ boPhanChaId: where.id === 'bp-goc' ? null : 'bp-cha' }),
      );
      mockPermission.laAdmin.mockResolvedValue(false);
      mockPermission.kiemTraQuyenTrongBoPhan.mockResolvedValue(undefined);
    });

    it.each(['gv', 'pho', 'truong'])('%s không được tự nhập cho mình', async (nguoi) => {
      await expect(kiemTra(nguoi, nguoi)).rejects.toThrow(ForbiddenException);
    });

    it('xét cấp bậc theo bộ phận của người thực hiện, không theo bộ phận quản lý', async () => {
      mockPrisma.nhiemVuNguoiThucHien.findUnique.mockResolvedValueOnce({ nguoiDungId: 'gv', boPhanId: 'bo-mon' });
      mockPrisma.nhiemVu.findUnique.mockResolvedValueOnce({ id: 'nv-1', boPhanQuanLyId: 'khoa' });
      const spy = vi
        .spyOn(service as unknown as { kiemTraCapNhapChiSo: () => Promise<void> }, 'kiemTraCapNhapChiSo')
        .mockRejectedValueOnce(new ForbiddenException());

      await expect(service.nhapKetQua('nv-1', 'gv', { danhSach: [] }, 'truong')).rejects.toThrow(ForbiddenException);
      expect(spy).toHaveBeenCalledWith('truong', 'gv', 'bo-mon');
      spy.mockRestore();
    });

    it('Trưởng gốc được tự nhập', async () => {
      await expect(kiemTra('hieu-truong', 'hieu-truong', 'bp-goc')).resolves.toBeUndefined();
    });

    it('ADMIN cũng không được tự nhập', async () => {
      mockPermission.laAdmin.mockResolvedValue(true);
      await expect(kiemTra('gv', 'gv')).rejects.toThrow(ForbiddenException);
    });

    it('Trưởng chỉ do Trưởng bộ phận cha nhập', async () => {
      await expect(kiemTra('truong-cha', 'truong')).resolves.toBeUndefined();
      await expect(kiemTra('pho', 'truong')).rejects.toThrow(ForbiddenException);
    });

    it('Phó chỉ do Trưởng bộ phận quản lý nhập', async () => {
      await expect(kiemTra('truong', 'pho')).resolves.toBeUndefined();
      await expect(kiemTra('truong-cha', 'pho')).rejects.toThrow(ForbiddenException);
    });

    it('Thành viên và người ngoài bộ phận: xét quyền ở bộ phận quản lý', async () => {
      mockPermission.kiemTraQuyenTrongBoPhan.mockClear();
      await kiemTra('pho', 'gv');
      await kiemTra('pho', 'nguoi-ngoai');
      expect(mockPermission.kiemTraQuyenTrongBoPhan).toHaveBeenCalledTimes(2);
      expect(mockPermission.kiemTraQuyenTrongBoPhan).toHaveBeenCalledWith('pho', QUYEN.NHIEM_VU_NHAP_CHI_SO, 'bp-1');
    });
  });
});
