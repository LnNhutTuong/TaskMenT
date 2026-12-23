import {IsEnum, IsOptional, IsString } from "class-validator";
import { CapApDungCongThuc } from "../../generated/prisma/enums.js";

export class QueryCongThucDto {
    @IsString()
    @IsOptional()
    boPhanId?: string

    @IsString()
    @IsOptional()
    @IsEnum(CapApDungCongThuc)
    capApDung?: CapApDungCongThuc

    @IsString()
    @IsOptional()
    tuKhoa?: string

}