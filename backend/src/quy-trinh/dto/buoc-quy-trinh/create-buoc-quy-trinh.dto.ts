import { IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString, Matches } from "class-validator";

export class CreateBuocQuyTrinhDto {
    @IsString()
    @IsNotEmpty()
    @Matches(/^[A-Z][A-Z0-9_]*$/)
    ten: string

    @IsString()
    @IsNotEmpty()
    nhan: string 
    
    @IsBoolean()
    @IsOptional()
    laBuocDau?: boolean 

    @IsBoolean()
    @IsOptional()
    laBuocCuoi?: boolean 

    @IsString()
    @IsOptional()
    mau?: string 

    @IsNumber()
    @IsOptional()
    thuTu?: number
}
