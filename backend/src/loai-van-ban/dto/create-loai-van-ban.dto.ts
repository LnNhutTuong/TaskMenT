import { IsInt, IsNotEmpty, IsOptional, IsString, Matches } from "class-validator";

export class CreateLoaiVanBanDto {

    @IsString()
    @IsNotEmpty()
    @Matches(/^[A-Z0-9_]+$/, {
        message: 'Mã phải là chuỗi chữ hoa, số và dấu gạch dưới'
    })
    ma: string;

    @IsString()
    @IsNotEmpty()
    ten: string;

    @IsOptional()
    @IsString()
    moTa?: string;

    @IsOptional()
    @IsInt()
    thuTu?: number;
}
