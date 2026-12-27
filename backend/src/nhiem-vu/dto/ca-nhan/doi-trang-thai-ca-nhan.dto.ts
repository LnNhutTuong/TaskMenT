import { IsNotEmpty, IsString } from "class-validator"

export class DoiTrangThaiCaNhanDto{
    @IsNotEmpty()
    @IsString()
    buocQuyTrinhId: string
}