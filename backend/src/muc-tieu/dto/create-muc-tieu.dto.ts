import { IsNotEmpty, IsString, IsOptional, IsDateString } from "class-validator";

export class CreateMucTieuDto {
    @IsString()
    @IsNotEmpty()
    boPhanId: string

    @IsString()
    @IsNotEmpty()
    tieuDe: string

    @IsString()
    @IsOptional()
    moTa?: string

    @IsDateString()
    @IsOptional()
    ngayBatDau?: Date

    @IsDateString()
    @IsOptional()
    ngayKetThuc?:  Date
  

}
