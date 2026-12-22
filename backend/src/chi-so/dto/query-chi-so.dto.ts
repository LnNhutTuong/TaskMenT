import { NhomChiSo } from "../../generated/prisma/enums.js"
import { IsEnum, IsOptional, IsString } from "class-validator"

export class QueryChiSoDto{
    @IsOptional() 
    @IsString()
    boPhanId?: string

    @IsOptional()
    @IsEnum(NhomChiSo)
    nhom?: NhomChiSo

    @IsOptional()
    @IsString()
    tuKhoa?: string
}