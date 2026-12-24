import { IsOptional, IsString } from "class-validator";

export class CreateQuyTrinhDto {
    @IsOptional()
    @IsString()
    boPhanId?: string

    @IsString()
    @IsOptional()
    ten: string

    @IsString()
    @IsOptional()
    moTa?: string
}
