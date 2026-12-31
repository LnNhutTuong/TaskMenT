import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { TepTinService } from './tep-tin.service.js';
import { StorageService } from '../storage/storage.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

const MAX_BYTES = 15 * 1024 * 1024;

type FakeTepTin = {
  id: string;
  khoaLuuTru: string;
  taiLenLuc: Date;
  vanBan: unknown[];
  minhChung: unknown[];
};

function createFakeTepTinPrisma(initialRows: FakeTepTin[]) {
  let rows = [...initialRows];

  const matchesWhere = (row: FakeTepTin, where: any): boolean => {
    if (!where) return true;
    if (where.id !== undefined && row.id !== where.id) return false;
    if (where.vanBan?.none && row.vanBan.length > 0) return false;
    if (where.minhChung?.none && row.minhChung.length > 0) return false;
    if (where.taiLenLuc?.lt && !(row.taiLenLuc < where.taiLenLuc.lt)) return false;
    return true;
  };

  return {
    getRows: () => rows,
    tepTin: {
      findMany: vi.fn(async ({ where }: any) => rows.filter((r) => matchesWhere(r, where))),
      deleteMany: vi.fn(async ({ where }: any) => {
        const before = rows.length;
        rows = rows.filter((r) => !matchesWhere(r, where));
        return { count: before - rows.length };
      }),
    },
  };
}

describe('TepTinService', () => {
  let service: TepTinService;
  let storageMock: { xoa: ReturnType<typeof vi.fn> };
  let prismaMock: ReturnType<typeof createFakeTepTinPrisma>;

  beforeEach(async () => {
    vi.clearAllMocks();
    storageMock = { xoa: vi.fn().mockResolvedValue(undefined) };
    prismaMock = createFakeTepTinPrisma([]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TepTinService,
        {
          provide: ConfigService,
          useValue: { getOrThrow: () => MAX_BYTES },
        },
        { provide: StorageService, useValue: storageMock },
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<TepTinService>(TepTinService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('kiemTraFile', () => {
    const taoFile = (overrides: Partial<Express.Multer.File> = {}): Express.Multer.File =>
      ({
        fieldname: 'file',
        originalname: 'tai-lieu.pdf',
        encoding: '7bit',
        mimetype: 'application/pdf',
        size: 1024,
        buffer: Buffer.from('%PDF-1.4'),
        ...overrides,
      }) as Express.Multer.File;

    it('ném BadRequestException khi không có file', () => {
      expect(() => service.kiemTraFile(undefined as unknown as Express.Multer.File)).toThrow(
        BadRequestException,
      );
    });

    it('ném PayloadTooLargeException khi file quá dung lượng', () => {
      const file = taoFile({ size: MAX_BYTES + 1 });
      expect(() => service.kiemTraFile(file)).toThrow(PayloadTooLargeException);
    });

    it('ném BadRequestException khi file sai loại MIME', () => {
      const file = taoFile({ mimetype: 'application/x-msdownload', originalname: 'virus.exe' });
      expect(() => service.kiemTraFile(file)).toThrow(BadRequestException);
    });

    it('trả về chính file khi hợp lệ', () => {
      const file = taoFile({ size: MAX_BYTES, mimetype: 'application/pdf' });
      expect(service.kiemTraFile(file)).toBe(file);
    });
  });

  describe('donTepMoCoi', () => {
    it('xóa file mồ côi quá hạn, giữ lại file chưa quá hạn và file có liên kết', async () => {
      const now = Date.now();
      const quaHan = new Date(now - 25 * 60 * 60 * 1000);
      const chuaQuaHan = new Date(now - 2 * 60 * 60 * 1000);

      prismaMock = createFakeTepTinPrisma([
        {
          id: 'tep-qua-han',
          khoaLuuTru: 'van-ban/qua-han.pdf',
          taiLenLuc: quaHan,
          vanBan: [],
          minhChung: [],
        },
        {
          id: 'tep-chua-qua-han',
          khoaLuuTru: 'van-ban/chua-qua-han.pdf',
          taiLenLuc: chuaQuaHan,
          vanBan: [],
          minhChung: [],
        },
        {
          id: 'tep-co-lien-ket',
          khoaLuuTru: 'van-ban/co-lien-ket.pdf',
          taiLenLuc: quaHan,
          vanBan: [{ id: 'vb-1' }],
          minhChung: [],
        },
      ]);

      const module: TestingModule = await Test.createTestingModule({
        providers: [
          TepTinService,
          { provide: ConfigService, useValue: { getOrThrow: () => MAX_BYTES } },
          { provide: StorageService, useValue: storageMock },
          { provide: PrismaService, useValue: prismaMock },
        ],
      }).compile();
      service = module.get<TepTinService>(TepTinService);

      const res = await service.donTepMoCoi();

      expect(res).toEqual({ don: 1 });
      expect(storageMock.xoa).toHaveBeenCalledTimes(1);
      expect(storageMock.xoa).toHaveBeenCalledWith('van-ban/qua-han.pdf');
      expect(prismaMock.getRows().map((r) => r.id)).toEqual([
        'tep-chua-qua-han',
        'tep-co-lien-ket',
      ]);
    });
  });
});
