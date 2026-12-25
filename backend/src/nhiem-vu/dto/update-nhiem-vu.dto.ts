import { OmitType, PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateNhiemVuDto } from './create-nhiem-vu.dto.js';

export class UpdateNhiemVuDto extends PartialType(OmitType(CreateNhiemVuDto, ['boPhanQuanLyId', 'nhiemVuChaId'])) {
  @IsOptional()
  @IsBoolean()
  coHieuLuc?: boolean;
}
