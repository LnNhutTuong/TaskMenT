import { Type } from 'class-transformer';
import { IsBooleanString, IsDateString, IsEnum, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';
import { MucUuTien } from '../../../generated/prisma/enums.js';


export class QueryNhiemVuDto {

    @IsOptional()
    @IsString()
    boPhanQuanLyId?: string

    // 'true': chỉ lấy việc mình được giao, ở mọi bộ phận
    @IsOptional()
    @IsBooleanString()
    cuaToi?: string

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