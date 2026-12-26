import { IsNotEmpty, IsString } from "class-validator"

export class GiaoNhiemVuDto {
    @IsString()
    @IsNotEmpty()
    nguoiDungId: string

    @IsString()
    @IsNotEmpty()
    boPhanId: string
}