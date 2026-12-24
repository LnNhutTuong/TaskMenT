import { IsNotEmpty, IsOptional, IsString } from "class-validator"

export class ChuyenBuocDto {
    @IsNotEmpty()
    @IsString()
    tuBuocId: string

    @IsNotEmpty()
    @IsString()
    denBuocId: string

    @IsOptional()
    @IsString()
    nhan?: string
}