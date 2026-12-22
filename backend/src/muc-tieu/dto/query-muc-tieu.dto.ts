import { IsOptional, IsString } from "class-validator";

export class QueryMucTieuDto{
    @IsOptional()
    @IsString()
    boPhanId?: string

    @IsOptional()
    @IsString()
    tuKhoa?: string
}