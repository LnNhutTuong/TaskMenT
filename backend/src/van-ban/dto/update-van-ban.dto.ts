import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateVanBanDto } from './create-van-ban.dto.js';
import { TrangThaiVanBan } from '../../generated/prisma/enums.js';
import { IsEnum, IsOptional } from 'class-validator';

export class UpdateVanBanDto extends PartialType(OmitType(CreateVanBanDto, ['tepTinId'])) {
    @IsEnum(TrangThaiVanBan,
        {
            message: 'Trạng thái không hợp lệ',
        }
    )
    @IsOptional()
    trangThai?: TrangThaiVanBan
}
