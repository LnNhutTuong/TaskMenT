import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';
import { TrangThaiVanBan } from '../../generated/prisma/enums.js';

export class QueryVanBanDto {
    @IsOptional()
    @IsString() 
    @MaxLength(100)
    tuKhoa?: string;

    @IsOptional() 
    @IsUUID()
    loaiVanBanId?: string;

    @IsOptional() 
    @IsUUID()
    boPhanQuanLyId?: string;

    @IsOptional() 
    @IsEnum(TrangThaiVanBan)
    trangThai?: TrangThaiVanBan;

    @IsOptional() 
    @IsDateString()
    tuNgay?: string;

    @IsOptional() 
    @IsDateString()
    denNgay?: string;

    @IsOptional() 
    @Type(() => Number) 
    @IsInt() 
    @Min(1)
    page: number = 1;

    @IsOptional() 
    @Type(() => Number) 
    @IsInt() 
    @Min(1) 
    @Max(100)
    limit: number = 10;
}