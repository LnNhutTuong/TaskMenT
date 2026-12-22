import { IsNotEmpty, IsNumber } from "class-validator";

export class CapNhatTienDoDto {
    @IsNumber()
    @IsNotEmpty()
    giaTriHienTai: number;
}