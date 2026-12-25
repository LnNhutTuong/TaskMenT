import { describe, it, expect, beforeEach } from 'vitest';
import { BadRequestException } from '@nestjs/common';
import { BoTinhCongThucService } from './bo-tinh-cong-thuc.service.js';

describe('BoTinhCongThucService', () => {
  let service: BoTinhCongThucService;

  beforeEach(() => {
    service = new BoTinhCongThucService();
  });

  describe('tinhGiaTri', () => {
    it('tính đúng công thức diem_chuan * min(thuc_te / muc_tieu, 1)', () => {
      const bieuThuc = 'diem_chuan * min(thuc_te / muc_tieu, 1)';

      expect(
        service.tinhGiaTri(bieuThuc, {
          diem_chuan: 10,
          thuc_te: 8,
          muc_tieu: 10,
        }),
      ).toBe(8);

      expect(
        service.tinhGiaTri(bieuThuc, {
          diem_chuan: 10,
          thuc_te: 12,
          muc_tieu: 10,
        }),
      ).toBe(10);
    });

    it('tính đúng hàm max(...)', () => {
      expect(
        service.tinhGiaTri('max(a, b) * 2', { a: 3, b: 7 }),
      ).toBe(14);
    });

    it('tính đúng biểu thức điều kiện ? :', () => {
      const bieuThuc =
        'muc_tieu > 0 ? diem_chuan * min(thuc_te / muc_tieu, 1) : 0';

      expect(
        service.tinhGiaTri(bieuThuc, {
          diem_chuan: 10,
          thuc_te: 5,
          muc_tieu: 0,
        }),
      ).toBe(0);

      expect(
        service.tinhGiaTri(bieuThuc, {
          diem_chuan: 10,
          thuc_te: 5,
          muc_tieu: 10,
        }),
      ).toBe(5);
    });

    it('ném BadRequestException khi chia cho 0', () => {
      expect(() =>
        service.tinhGiaTri('thuc_te / muc_tieu', {
          thuc_te: 10,
          muc_tieu: 0,
        }),
      ).toThrow(BadRequestException);
    });
  });

  describe('trichXuatBien', () => {
    it('trả về danh sách biến không trùng lặp', () => {
      const dsBien = service.trichXuatBien(
        'muc_tieu > 0 ? diem_chuan * min(thuc_te / muc_tieu, 1) : 0',
      );

      expect(dsBien).toHaveLength(3);
      expect(dsBien).toEqual(
        expect.arrayContaining(['muc_tieu', 'diem_chuan', 'thuc_te']),
      );
    });

    it('không chặn tên biến hợp lệ chứa từ khóa con như global_score', () => {
      const dsBien = service.trichXuatBien('global_score + import_count');
      expect(dsBien).toEqual(
        expect.arrayContaining(['global_score', 'import_count']),
      );
    });
  });

  describe('kiemTraBieuThuc', () => {
    it('chấp nhận biểu thức hợp lệ có min, max và điều kiện', () => {
      expect(() =>
        service.kiemTraBieuThuc(
          'muc_tieu > 0 ? max(diem_chuan * min(thuc_te / muc_tieu, 1), 0) : 0',
        ),
      ).not.toThrow();
    });

    it('chặn hàm ngoài HAM_CHO_PHEP', () => {
      expect(() => service.kiemTraBieuThuc('eval(1 + 1)')).toThrow(
        BadRequestException,
      );
      expect(() => service.kiemTraBieuThuc('sin(x)')).toThrow(
        BadRequestException,
      );
    });

    it('chặn từ khóa nguy hiểm', () => {
      expect(() => service.kiemTraBieuThuc('import + 1')).toThrow(
        BadRequestException,
      );
      expect(() => service.kiemTraBieuThuc('process + 1')).toThrow(
        BadRequestException,
      );
      expect(() => service.kiemTraBieuThuc('__proto__ + 1')).toThrow(
        BadRequestException,
      );
    });

    it('chặn biểu thức rỗng, sai cú pháp hoặc chia cho 0', () => {
      expect(() => service.kiemTraBieuThuc('')).toThrow(BadRequestException);
      expect(() => service.kiemTraBieuThuc('diem_chuan *')).toThrow(
        BadRequestException,
      );
      expect(() => service.kiemTraBieuThuc('10 / 0')).toThrow(
        BadRequestException,
      );
    });

    it('chặn phép gán, truy cập thuộc tính và phép so sánh trả về boolean', () => {
      expect(() => service.kiemTraBieuThuc('a = 5')).toThrow(
        BadRequestException,
      );
      expect(() => service.kiemTraBieuThuc('a.b')).toThrow(
        BadRequestException,
      );
      expect(() => service.kiemTraBieuThuc('a > 0')).toThrow(
        BadRequestException,
      );
    });

    it('ném BadRequestException với a / (b - 1) vì hàm kiểm tra gán mọi biến bằng 1 dẫn đến chia cho 0', () => {
      expect(() => service.kiemTraBieuThuc('a / (b - 1)')).toThrow(
        BadRequestException,
      );
    });
  });
});
