import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';
import { MucUuTien } from '../../../generated/prisma/enums.js';


export class QueryNhiemVuDto {

    @IsOptional()
    @IsString()
    boPhanQuanLyId?: string

    @IsOptional()
    @IsString()
    nhiemVuChaId?: string

    @IsOptional()
    @IsEnum(MucUuTien)
    mucUuTien?: MucUuTien

    @IsOptional()
    @IsString() 
    @MaxLength(100)
    tuKhoa?: string;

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