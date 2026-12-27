import { OmitType, PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, ValidateIf } from 'class-validator';
import { CreateNhiemVuDto } from './create-nhiem-vu.dto.js';

export class UpdateNhiemVuDto extends PartialType(OmitType(CreateNhiemVuDto, ['boPhanQuanLyId', 'nhiemVuChaId'])) {
  @ValidateIf((o) => o.tieuDe !== undefined)
  @IsNotEmpty()
  @IsString()
  tieuDe?: string;

  @IsOptional()
  @IsBoolean()
  coHieuLuc?: boolean;
}
