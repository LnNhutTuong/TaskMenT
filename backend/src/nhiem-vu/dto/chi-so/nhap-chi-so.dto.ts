import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

export class GiaTriChiSoItemDto {
  @IsString()
  @IsNotEmpty()
  chiSoId: string;

  @IsNumber()
  @IsNotEmpty()
  @Min(0, { message: 'Giá trị phải lớn hơn hoặc bằng 0' })
  giaTri: number;
}

export class NhapChiSoDto {
  @IsArray()
  @ArrayNotEmpty({ message: 'Danh sách không được rỗng' })
  @ValidateNested({ each: true })
  @Type(() => GiaTriChiSoItemDto)
  danhSach: GiaTriChiSoItemDto[];
}