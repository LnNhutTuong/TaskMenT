import { BadRequestException, Injectable } from '@nestjs/common';
import {
  all,
  create,
  ConstantNode,
  SymbolNode,
  FunctionNode,
  OperatorNode,
  ParenthesisNode,
  ConditionalNode,
  MathNode,
} from 'mathjs';

@Injectable()
export class BoTinhCongThucService {

  math = create(all);
  HAM_CHO_PHEP = ['min', 'max', 'abs', 'round', 'floor', 'ceil', 'sqrt', 'pow']

  private kiemTraAnToan(bieuThuc: string) {
    if (!bieuThuc || bieuThuc === "") {
      throw new BadRequestException("Biểu thức phải là chuỗi không rỗng");
    }

    // regex
    const regex = /\b(import|require|process|global|__proto__|constructor|prototype)\b/;
    if(regex.test(bieuThuc)){
      throw new BadRequestException("Biểu thức chưa từ khóa không cho phép");
    }

    return bieuThuc;
  }

  duyetCay(nut: MathNode): void {
    switch (nut.type) {
      case 'ConstantNode':
        return;

      case 'SymbolNode':
        return;

      case 'FunctionNode': {
        const tenHam = (nut as FunctionNode).fn?.name;

        if (!tenHam || !this.HAM_CHO_PHEP.includes(tenHam)) {
          throw new BadRequestException(
            `Hàm không được phép: ${tenHam ?? 'không xác định'}`,
          );
        }

        (nut as FunctionNode).args.forEach((arg) => {
          this.duyetCay(arg);
        });

        return;
      }

      case 'OperatorNode':
        // mathjs tự hiểu viết liền (vd 0so_gio) là phép nhân
        if ((nut as OperatorNode).implicit) {
          throw new BadRequestException('Phép nhân phải viết dấu * rõ ràng');
        }
        (nut as OperatorNode).args.forEach((arg) => {
          this.duyetCay(arg);
        });
        return;

      case 'ParenthesisNode':
        this.duyetCay((nut as ParenthesisNode).content);
        return;

      case 'ConditionalNode': {
        const conditional = nut as ConditionalNode;

        this.duyetCay(conditional.condition);
        this.duyetCay(conditional.trueExpr);
        this.duyetCay(conditional.falseExpr);

        return;
      }

      default:
        throw new BadRequestException(
          `Cú pháp biểu thức không được hỗ trợ: ${nut.type}`,
        );
    }
  }

   thuThapBien(
    nut: MathNode,
    danhSachBien: Set<string>,
  ): void {
    switch (nut.type) {
      case 'ConstantNode':
        return;

      case 'SymbolNode':
        danhSachBien.add((nut as SymbolNode).name);
        return;

      case 'FunctionNode':
        (nut as FunctionNode).args.forEach((arg) => {
          this.thuThapBien(arg, danhSachBien);
        });
        return;

      case 'OperatorNode':
        (nut as OperatorNode).args.forEach((arg) => {
          this.thuThapBien(arg, danhSachBien);
        });
        return;

      case 'ParenthesisNode':
        this.thuThapBien(
          (nut as ParenthesisNode).content,
          danhSachBien,
        );
        return;

      case 'ConditionalNode': {
        const conditional = nut as ConditionalNode;

        this.thuThapBien(conditional.condition, danhSachBien);
        this.thuThapBien(conditional.trueExpr, danhSachBien);
        this.thuThapBien(conditional.falseExpr, danhSachBien);

        return;
      }

      default:
        throw new BadRequestException(
          `Cú pháp biểu thức không được hỗ trợ: ${nut.type}`,
        );
    }
  }

  trichXuatBien(bieuThuc: string): string[] {
    try {
      this.kiemTraAnToan(bieuThuc);

      const nut = this.math.parse(bieuThuc);

      this.duyetCay(nut);

      const danhSachBien = new Set<string>();

      this.thuThapBien(nut, danhSachBien);

      return [...new Set(danhSachBien)];
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new BadRequestException(
        'Không thể trích xuất biến từ biểu thức',
      );
    }
  }

  kiemTraBieuThuc(bieuThuc: string): void {
    try {
      this.kiemTraAnToan(bieuThuc);

      const nut = this.math.parse(bieuThuc);

      this.duyetCay(nut);

      const danhSachBien = new Set<string>();

      this.thuThapBien(nut, danhSachBien);

      const giaTriTam: Record<string, number> = {};

      danhSachBien.forEach((bien) => {
        giaTriTam[bien] = 1;
      });

      const ketQua = this.math.evaluate(bieuThuc, giaTriTam);

      if (
        typeof ketQua !== 'number' ||
        !Number.isFinite(ketQua)
      ) {
        throw new BadRequestException(
          'Biểu thức không trả về kết quả số hữu hạn',
        );
      }
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new BadRequestException(
        'Biểu thức không hợp lệ hoặc không thể tính toán',
      );
    }
  }

  tinhGiaTri(
    bieuThuc: string,
    giaTriBien: Record<string, number>,
  ): number {
    try {
      this.kiemTraAnToan(bieuThuc);

      const nut = this.math.parse(bieuThuc);

      this.duyetCay(nut);

      const ketQua = this.math.evaluate(bieuThuc, giaTriBien);

      if (
        typeof ketQua !== 'number' ||
        !Number.isFinite(ketQua)
      ) {
        throw new BadRequestException(
          'Kết quả tính toán không phải là số hữu hạn',
        );
      }

      return ketQua;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new BadRequestException(
        'Không thể tính toán biểu thức. Vui lòng kiểm tra công thức và giá trị các biến',
      );
    }
  }
}
