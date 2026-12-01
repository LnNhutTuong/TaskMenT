import { Type } from "class-transformer";
import { IsDateString, IsNotEmpty, IsOptional, IsString } from "class-validator";

export class CreateVanBanDto {
    @IsString()
    @IsNotEmpty()
    tepTinId: string;

    @IsString()
    @IsNotEmpty()
    loaiVanBanId: string;

    @IsString()
    @IsNotEmpty()
    boPhanQuanLyId: string;

    @IsString()
    @IsOptional()
    soHieu?: string;

    @IsString()
    @IsNotEmpty()
    trichYeu: string;

    @IsOptional()
    @IsString()
    coQuanBanHanh?: string;

    @IsOptional()
    @IsDateString()
    ngayBanHanh?: string
}
