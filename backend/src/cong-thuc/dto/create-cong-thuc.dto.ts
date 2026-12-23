import { CapApDungCongThuc } from "../../generated/prisma/enums.js"
import { IsEnum, IsNotEmpty, IsOptional, IsString } from "class-validator"
export class CreateCongThucDto {
    @IsString()
    @IsNotEmpty()
    boPhanId: string 

    @IsString()
    @IsNotEmpty()
    ten: string 
    
    @IsString()
    @IsNotEmpty()
    bieuThuc: string 

    @IsOptional()
    @IsString()
    bieuThucToiDa?: string

    @IsOptional()
    @IsString()
    moTa?: string 

    @IsOptional()
    @IsEnum(CapApDungCongThuc)
    capApDung?:  CapApDungCongThuc
}
