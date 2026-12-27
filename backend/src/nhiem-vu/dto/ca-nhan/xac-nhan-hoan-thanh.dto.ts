import { IsOptional, IsString } from "class-validator";

export class XacNhanHoanThanhDto {
    @IsOptional()
    @IsString()
    buocQuyTrinhId: string
}