import { IsNotEmpty, IsObject, IsOptional, IsString } from "class-validator";

export class KiemTraCongThucDto {
    @IsString()
    @IsNotEmpty()
    bieuThuc: string

    @IsObject()
    @IsOptional()
    giaTriMau?: object

}