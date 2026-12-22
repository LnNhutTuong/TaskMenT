import { describe, it, expect } from 'vitest';
import { tinhTienDoKetQuaChinh, tinhTienDoMucTieu } from './tinh-tien-do.util.js';

describe('tinhTienDoKetQuaChinh', () => {
  it('tính đúng phần trăm cho mục tiêu tăng', () => {
    expect(tinhTienDoKetQuaChinh(0, 50, 100)).toBe(50);
    expect(tinhTienDoKetQuaChinh(10, 20, 50)).toBe(25);
  });

  it('làm tròn tối đa 2 chữ số thập phân', () => {
    expect(tinhTienDoKetQuaChinh(0, 1, 3)).toBe(33.33);
    expect(tinhTienDoKetQuaChinh(0, 2, 3)).toBe(66.67);
  });

  it('cho phép vượt 100% khi đạt quá mục tiêu', () => {
    expect(tinhTienDoKetQuaChinh(0, 12, 10)).toBe(120);
  });

  it('tính đúng cho mục tiêu giảm', () => {
    expect(tinhTienDoKetQuaChinh(20, 14, 10)).toBe(60);
    expect(tinhTienDoKetQuaChinh(20, 5, 10)).toBe(150);
  });

  it('trả về 0 khi giaTriMucTieu bằng giaTriBatDau hoặc giá trị đi ngược chiều', () => {
    expect(tinhTienDoKetQuaChinh(10, 10, 10)).toBe(0);
    expect(tinhTienDoKetQuaChinh(10, 5, 20)).toBe(0);
  });

  it.each([
    [0, 100, 25, 25], // U1: mục tiêu tăng bắt đầu từ 0
    [20, 80, 50, 50], // U2: mục tiêu tăng bắt đầu khác 0
    [10, 2, 6, 50], // U3: chỉ tiêu giảm
    [0, 100, 120, 120], // U4: vượt 100% (không chặn trên)
    [20, 80, 10, 0], // U5: ngược chiều (chặn dưới về 0%)
    [50, 50, 50, 0], // U6: mẫu số bằng 0 (không NaN / Infinity)
  ])(
    'tính đúng tiến độ với batDau=%i, mucTieu=%i, hienTai=%i => %i%%',
    (batDau, mucTieu, hienTai, mongDoi) => {
      const ketQua = tinhTienDoKetQuaChinh(batDau, hienTai, mucTieu);
      expect(Number.isFinite(ketQua)).toBe(true);
      expect(ketQua).toBe(mongDoi);
    },
  );
});

describe('tinhTienDoMucTieu', () => {
  it('trả về 0 khi không có kết quả chính', () => {
    expect(tinhTienDoMucTieu([])).toBe(0);
  });

  it('tính trung bình cộng phần trăm các kết quả chính', () => {
    expect(
      tinhTienDoMucTieu([
        { giaTriBatDau: 0, giaTriHienTai: 5, giaTriMucTieu: 10 },
        { giaTriBatDau: 0, giaTriHienTai: 10, giaTriMucTieu: 10 },
      ]),
    ).toBe(75);
  });

  it('tính trung bình gồm cả kết quả chính vượt 100% và làm tròn 2 chữ số thập phân', () => {
    expect(
      tinhTienDoMucTieu([
        { giaTriBatDau: 0, giaTriHienTai: 12, giaTriMucTieu: 10 }, // 120
        { giaTriBatDau: 20, giaTriHienTai: 14, giaTriMucTieu: 10 }, // 60
      ]),
    ).toBe(90);

    expect(
      tinhTienDoMucTieu([
        { giaTriBatDau: 0, giaTriHienTai: 1, giaTriMucTieu: 3 }, // 33.33
        { giaTriBatDau: 0, giaTriHienTai: 1, giaTriMucTieu: 2 }, // 50
        { giaTriBatDau: 0, giaTriHienTai: 1, giaTriMucTieu: 1 }, // 100
      ]),
    ).toBe(61.11);
  });
});
