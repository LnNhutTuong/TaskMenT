import {IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";

export class CreateKetQuaChinhDto {

    @IsString()
    @IsNotEmpty()
    mucTieuId: string

    @IsString()
    @IsNotEmpty()
    tieuDe: string 

    @IsString()
    @IsOptional()
    moTa?: string

    @IsNumber()
    @IsOptional()
    giaTriBatDau?: number

    @IsNumber()
    @IsNotEmpty()
    giaTriMucTieu: number 

    @IsString()
    @IsOptional()
    donViDo?: string  
}
