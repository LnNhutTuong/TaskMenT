import { NhomChiSo } from "../../generated/prisma/enums.js"
import { IsEnum, IsNotEmpty, IsOptional, IsString, Matches } from "class-validator";

export class CreateChiSoDto {
    @IsString()
    @IsNotEmpty()
    boPhanId: string

    //khóa
    @IsString()
    @IsNotEmpty()
    @Matches(/^[a-z][a-z0-9_]*$/, 
        {message:"không nên có dấu, khoảng trắng, ký tự đặc biệt hoặc bắt đầu bằng số."}
    )
    khoa: string

    @IsString()
    @IsNotEmpty()
    ten: string

    @IsOptional()
    @IsString()
    moTa?: string

    @IsOptional()
    @IsString()
    donViDo?: string

    @IsEnum(NhomChiSo)
    nhom: NhomChiSo
}

