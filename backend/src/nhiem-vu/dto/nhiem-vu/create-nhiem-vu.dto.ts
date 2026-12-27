import { IsDateString, IsEnum, IsNotEmpty, IsObject, IsOptional, IsString } from "class-validator"
import { MucUuTien } from "../../../generated/prisma/enums.js"

export class CreateNhiemVuDto {
    @IsNotEmpty()
    @IsString()
    tieuDe: string

    @IsString()
    @IsNotEmpty()
    boPhanQuanLyId: string

    @IsOptional()
    @IsString()
    moTa?: string

    @IsOptional()
    @IsString()
    moTaKpi?: string

    @IsOptional()
    @IsEnum(MucUuTien)
    mucUuTien?: MucUuTien

    @IsOptional()
    @IsDateString()
    hanHoanThanh?: Date

    @IsOptional()
    @IsObject()
    thongTinThem?: object

    @IsOptional()
    @IsString()
    nhiemVuChaId?: string

    @IsOptional()
    @IsString()
    congThucId?: string
}
