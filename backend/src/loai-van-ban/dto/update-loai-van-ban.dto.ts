import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateLoaiVanBanDto } from './create-loai-van-ban.dto.js';
import { IsBoolean, IsOptional } from 'class-validator';

export class UpdateLoaiVanBanDto extends PartialType(OmitType(CreateLoaiVanBanDto, ['ma'])) {
    @IsBoolean()
    @IsOptional()
    dangDung: boolean;
}
